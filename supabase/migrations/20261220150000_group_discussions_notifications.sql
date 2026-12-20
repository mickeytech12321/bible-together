-- Bible Together V1.5.0 enhanced group discussions and notifications.
-- Additive only: pinned reflections, per-user notification preferences,
-- mention notifications, and preference-aware notification delivery.
-- Idempotent: safe to re-run.
alter table public.reflections add column if not exists pinned_at timestamptz;
alter table public.reflections add column if not exists pinned_by uuid references public.profiles(id) on delete set null;
create index if not exists reflections_group_pinned on public.reflections(group_id,pinned_at desc nulls last,created_at desc);
alter table public.profiles add column if not exists notification_prefs jsonb not null default '{}'::jsonb;
grant update(notification_prefs) on public.profiles to authenticated;
-- Preference lookup: missing keys default to enabled.
create or replace function private.wants_notification(p_user uuid,p_kind text) returns boolean language sql stable security definer set search_path='' as $$
 select coalesce((select case
  when p_kind='comment' then (notification_prefs->>'comments')::boolean
  when p_kind='reaction' then (notification_prefs->>'reactions')::boolean
  when p_kind='mention' then (notification_prefs->>'mentions')::boolean
  when p_kind='reflection_new' then (notification_prefs->>'reflections')::boolean
  when p_kind like 'journey%' then (notification_prefs->>'journeys')::boolean
  else null end from public.profiles where id=p_user),true)
$$;
-- Pin/unpin a group reflection (group managers only).
create or replace function private.set_reflection_pinned(p_reflection uuid,p_pinned boolean) returns void language plpgsql security definer set search_path='' as $$ declare r public.reflections%rowtype; begin
 select * into r from public.reflections where id=p_reflection;
 if auth.uid() is null or not found or r.visibility<>'group' or not private.manages(r.group_id) then raise exception 'Not authorized';end if;
 update public.reflections set pinned_at=case when p_pinned then now() else null end,pinned_by=case when p_pinned then auth.uid() else null end where id=p_reflection;
end $$;
create or replace function public.set_reflection_pinned(p_reflection uuid,p_pinned boolean) returns void language sql security invoker set search_path='' as $$select private.set_reflection_pinned(p_reflection,p_pinned)$$;
revoke all on function private.set_reflection_pinned(uuid,boolean),private.wants_notification(uuid,text) from public,anon,authenticated;
grant execute on function private.set_reflection_pinned(uuid,boolean) to authenticated;
revoke all on function public.set_reflection_pinned(uuid,boolean) from public,anon,authenticated;
grant execute on function public.set_reflection_pinned(uuid,boolean) to authenticated;
-- Preference-aware social notifications, new-reflection notices and @mentions.
create or replace function private.social_event() returns trigger language plpgsql security definer set search_path='' as $$ declare r public.reflections%rowtype; actor uuid; event_kind text; mentioned text; target uuid; begin
 if TG_TABLE_NAME='reflections' then
  if new.visibility='group' then
   insert into public.activity_events(group_id,user_id,kind,reflection_id) values(new.group_id,new.author_id,'reflection_published',new.id);
   insert into public.notifications(user_id,kind,group_id,reflection_id)
    select m.user_id,'reflection_new',new.group_id,new.id from public.group_members m
    where m.group_id=new.group_id and m.user_id<>new.author_id and private.wants_notification(m.user_id,'reflection_new');
  end if;
 else
  select * into r from public.reflections where id=new.reflection_id;
  if TG_TABLE_NAME='reflection_comments' then actor:=new.author_id;event_kind:='comment';else actor:=new.user_id;event_kind:='reaction';end if;
  if r.visibility='group' and r.author_id<>actor and private.wants_notification(r.author_id,event_kind) then
   insert into public.notifications(user_id,kind,group_id,reflection_id) values(r.author_id,event_kind,r.group_id,r.id);
  end if;
  if TG_TABLE_NAME='reflection_comments' and r.visibility='group' then
   for mentioned in select distinct (regexp_matches(new.body,'@([a-z0-9_]{3,24})','g'))[1] loop
    select p.id into target from public.profiles p join public.group_members m on m.user_id=p.id and m.group_id=r.group_id where p.username=mentioned;
    if target is not null and target<>actor and target<>r.author_id and private.wants_notification(target,'mention') then
     insert into public.notifications(user_id,kind,group_id,reflection_id) values(target,'mention',r.group_id,r.id);
    end if;
   end loop;
  end if;
 end if;return new;end $$;
-- Journey notifications respect preferences.
create or replace function private.create_journey(p_group uuid,p_book text,p_title text,p_start date,p_daily int,p_members uuid[],p_custom jsonb default null,p_rest int[] default '{}') returns uuid language plpgsql security definer set search_path='' as $$
declare j uuid; d uuid; day_date date:=p_start; n int:=0; c record; day_item jsonb; item jsonb; expected int; begin
 if auth.uid() is null or not private.manages(p_group) or not exists(select 1 from public.reading_groups where id=p_group and not archived) then raise exception 'Not authorized';end if;
 if p_daily is null or p_daily not between 1 and 20 or p_start is null or cardinality(p_rest)>=7 or exists(select 1 from unnest(p_rest) r where r not between 0 and 6) then raise exception 'Invalid schedule';end if;
 select count(*) into expected from public.bible_chapters where book_id=p_book;
 if expected=0 or coalesce(cardinality(p_members),0)=0 then raise exception 'Book and participants required';end if;
 insert into public.group_journeys(group_id,book_id,title,start_date) values(p_group,p_book,trim(p_title),p_start) returning id into j;
 insert into public.journey_members(journey_id,user_id,group_id) select j,u,p_group from (select distinct unnest(p_members) u) members;
 if p_custom is null then
 for c in select id from public.bible_chapters where book_id=p_book order by number loop
 if n%p_daily=0 then
 while extract(dow from day_date)::int=any(p_rest) loop
 insert into public.journey_plan_days(journey_id,scheduled_date) values(j,day_date);day_date:=day_date+1;end loop;
 insert into public.journey_plan_days(journey_id,scheduled_date) values(j,day_date) returning id into d;day_date:=day_date+1;end if;
 insert into public.journey_plan_chapters values(d,j,c.id,p_book);n:=n+1;end loop;
 else
 if jsonb_typeof(p_custom)<>'array' or jsonb_array_length(p_custom)>500 then raise exception 'Invalid custom plan';end if;
 for day_item in select value from jsonb_array_elements(p_custom) loop
 day_date:=(day_item->>'date')::date;if day_date<p_start then raise exception 'Plan starts before journey';end if;
 insert into public.journey_plan_days(journey_id,scheduled_date) values(j,day_date) returning id into d;
 for item in select value from jsonb_array_elements(day_item->'chapters') loop
 insert into public.journey_plan_chapters values(d,j,item#>>'{}',p_book);n:=n+1;end loop;
 end loop;if n<>expected then raise exception 'Plan must contain every chapter exactly once';end if;
 end if;
 insert into public.activity_events(group_id,user_id,kind,journey_id) values(p_group,auth.uid(),'journey_started',j);
 insert into public.notifications(user_id,kind,group_id,journey_id) select user_id,'journey_started',p_group,j from public.journey_members where journey_id=j and user_id<>auth.uid() and private.wants_notification(user_id,'journey_started');
 return j;end $$;
create or replace function private.set_journey_status(p_journey uuid,p_status text) returns void language plpgsql security definer set search_path='' as $$ declare j public.group_journeys%rowtype; current_day date:=(now() at time zone 'UTC')::date; begin
 select * into j from public.group_journeys where id=p_journey for update;
 if auth.uid() is null or not found or not private.manages(j.group_id) or p_status not in ('active','paused','completed') or j.status='completed' then raise exception 'Not authorized or invalid state';end if;
 if p_status=j.status then return;end if;
 if p_status='active' and j.status='paused' then
 declare pd record; begin for pd in select id,scheduled_date from public.journey_plan_days where journey_id=j.id and scheduled_date>=j.paused_on order by scheduled_date desc loop update public.journey_plan_days set scheduled_date=pd.scheduled_date+(current_day-j.paused_on) where id=pd.id;end loop;end;
 end if;
 update public.group_journeys set status=p_status,paused_on=case when p_status='paused' then current_day else null end where id=j.id;
 insert into public.notifications(user_id,kind,group_id,journey_id) select user_id,'journey_'||p_status,j.group_id,j.id from public.journey_members where journey_id=j.id and user_id<>auth.uid() and private.wants_notification(user_id,'journey_'||p_status);
 end $$;
-- Keep advisors clean: pg_trgm belongs in the extensions schema.
alter extension pg_trgm set schema extensions;
notify pgrst, 'reload schema';

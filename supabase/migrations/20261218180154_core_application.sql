-- Bible Together: additive migration for the isolated development database.
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;
alter table public.profiles add column username text unique check (username ~ '^[a-z0-9_]{3,24}$'), add column theme text not null default 'system' check(theme in ('light','dark','system')), add column updated_at timestamptz not null default now();
grant update(username,theme) on public.profiles to authenticated;
create table public.reading_groups(
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references public.profiles(id) on delete restrict,
 name text not null check(char_length(trim(name)) between 1 and 100), description text not null default '' check(char_length(description)<=1000), avatar text, archived boolean not null default false, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.group_members(group_id uuid references public.reading_groups(id) on delete cascade,user_id uuid references public.profiles(id) on delete cascade, role text not null check(role in ('owner','admin','member')),created_at timestamptz default now(),primary key(group_id,user_id));
create unique index one_owner on public.group_members(group_id) where role='owner';
create index member_groups on public.group_members(user_id,group_id);
create table public.group_invitations(id uuid primary key default gen_random_uuid(),group_id uuid not null references public.reading_groups(id) on delete cascade,code text not null unique default replace(gen_random_uuid()::text,'-',''),expires_at timestamptz not null default now()+interval '7 days',max_uses integer not null check(max_uses between 1 and 1000),used_count integer not null default 0 check(used_count>=0 and used_count<=max_uses),active boolean not null default true,created_at timestamptz not null default now());
create index invitation_group on public.group_invitations(group_id);
create table public.bible_canons(id text primary key,name text not null,source_url text not null,notes text not null);
create table public.bible_books(id text primary key,testament text not null check(testament in ('OT','NT')),chapter_count int not null check(chapter_count>0),addition boolean not null default false);
create table public.canon_books(canon_id text references public.bible_canons(id),book_id text references public.bible_books(id),position int not null check(position>0),primary key(canon_id,book_id),unique(canon_id,position));
create table public.book_names(book_id text references public.bible_books(id),language text check(language in ('en','ar')),name text not null,primary key(book_id,language));
create table public.bible_chapters(id text primary key,book_id text not null references public.bible_books(id),number int not null check(number>0),unique(book_id,number),unique(id,book_id));
create table public.bible_translations(id text primary key,name text not null,language text not null check(language in ('en','ar')),publisher text not null,license text not null,license_url text not null,license_status text not null check(license_status in ('pending','verified','authorized')),source_url text not null);
create table public.bible_verses(id uuid primary key default gen_random_uuid(),translation_id text not null references public.bible_translations(id),chapter_id text not null references public.bible_chapters(id),verse_label text not null,verse_order int not null check(verse_order>0),body text not null check(length(trim(body))>0),unique(translation_id,chapter_id,verse_label),unique(translation_id,chapter_id,verse_order));
create table public.bible_verse_mappings(source_verse_id uuid references public.bible_verses(id) on delete cascade,target_verse_id uuid references public.bible_verses(id) on delete cascade,primary key(source_verse_id,target_verse_id),check(source_verse_id<>target_verse_id));
create table public.group_journeys(id uuid primary key default gen_random_uuid(),group_id uuid not null references public.reading_groups(id) on delete cascade,book_id text not null references public.bible_books(id),title text not null check(length(trim(title)) between 1 and 120),start_date date not null,status text not null default 'active' check(status in ('active','paused','completed')),paused_on date,created_at timestamptz not null default now(),updated_at timestamptz not null default now(),unique(id,group_id),unique(id,book_id));
create index group_journeys_group on public.group_journeys(group_id);
create table public.journey_members(journey_id uuid,user_id uuid,group_id uuid not null,created_at timestamptz default now(),primary key(journey_id,user_id),foreign key(journey_id,group_id) references public.group_journeys(id,group_id) on delete cascade,foreign key(group_id,user_id) references public.group_members(group_id,user_id) on delete cascade);
create index journey_members_user on public.journey_members(user_id,journey_id);
create table public.journey_plan_days(id uuid primary key default gen_random_uuid(),journey_id uuid not null references public.group_journeys(id) on delete cascade,scheduled_date date not null,unique(journey_id,scheduled_date),unique(id,journey_id));
create table public.journey_plan_chapters(day_id uuid not null,journey_id uuid not null,chapter_id text not null,book_id text not null,primary key(journey_id,chapter_id),foreign key(day_id,journey_id) references public.journey_plan_days(id,journey_id) on delete cascade,foreign key(journey_id,book_id) references public.group_journeys(id,book_id) on delete cascade,foreign key(chapter_id,book_id) references public.bible_chapters(id,book_id));
create index plan_by_day on public.journey_plan_chapters(day_id);
create table public.chapter_progress(journey_id uuid,user_id uuid,chapter_id text,client_operation_id uuid not null,completed_at timestamptz not null default now(),primary key(journey_id,user_id,chapter_id),unique(user_id,client_operation_id),foreign key(journey_id,user_id) references public.journey_members(journey_id,user_id) on delete cascade,foreign key(journey_id,chapter_id) references public.journey_plan_chapters(journey_id,chapter_id) on delete cascade);
create index progress_by_user on public.chapter_progress(user_id,journey_id);
create table public.reflections(id uuid primary key default gen_random_uuid(),group_id uuid not null references public.reading_groups(id) on delete cascade,author_id uuid not null references public.profiles(id) on delete cascade,journey_id uuid,chapter_id text references public.bible_chapters(id),verse_reference text,body text not null check(length(trim(body)) between 1 and 5000),kind text not null default 'insight' check(kind in ('insight','verse','question','application','prayer')),visibility text not null default 'group' check(visibility in ('group','private')),created_at timestamptz not null default now(),updated_at timestamptz not null default now(),foreign key(journey_id,group_id) references public.group_journeys(id,group_id) on delete cascade);
create index reflections_group_feed on public.reflections(group_id,created_at desc);
create table public.reflection_comments(id uuid primary key default gen_random_uuid(),reflection_id uuid not null references public.reflections(id) on delete cascade,author_id uuid not null references public.profiles(id) on delete cascade,body text not null check(length(trim(body)) between 1 and 2000),created_at timestamptz default now(),updated_at timestamptz default now());
create index comments_reflection on public.reflection_comments(reflection_id,created_at);
create table public.reflection_reactions(reflection_id uuid references public.reflections(id) on delete cascade,user_id uuid references public.profiles(id) on delete cascade,kind text not null check(kind in ('encourage','amen','heart')),created_at timestamptz default now(),primary key(reflection_id,user_id));
create table public.reflection_reports(id uuid primary key default gen_random_uuid(),reflection_id uuid not null references public.reflections(id) on delete cascade,reporter_id uuid not null references public.profiles(id) on delete cascade,reason text not null check(length(trim(reason)) between 1 and 500),created_at timestamptz default now(),unique(reflection_id,reporter_id));
create table public.activity_events(id uuid primary key default gen_random_uuid(),group_id uuid not null references public.reading_groups(id) on delete cascade,user_id uuid not null references public.profiles(id) on delete cascade,kind text not null,journey_id uuid references public.group_journeys(id) on delete cascade,chapter_id text references public.bible_chapters(id),reflection_id uuid references public.reflections(id) on delete cascade,created_at timestamptz default now());
create index activity_group_feed on public.activity_events(group_id,created_at desc);
create table public.notifications(id uuid primary key default gen_random_uuid(),user_id uuid not null references public.profiles(id) on delete cascade,kind text not null,group_id uuid references public.reading_groups(id) on delete cascade,reflection_id uuid references public.reflections(id) on delete cascade,journey_id uuid references public.group_journeys(id) on delete cascade,read_at timestamptz,created_at timestamptz not null default now());
create index notification_user on public.notifications(user_id,created_at desc);
create table public.push_subscriptions(id uuid primary key default gen_random_uuid(),user_id uuid not null references public.profiles(id) on delete cascade,endpoint text not null unique,p256dh text not null,auth_key text not null,created_at timestamptz default now());
create table public.achievements(id text primary key,name_en text not null,name_ar text not null,description_en text not null,description_ar text not null);
create table public.user_achievements(user_id uuid references public.profiles(id) on delete cascade,achievement_id text references public.achievements(id),created_at timestamptz default now(),primary key(user_id,achievement_id));
insert into public.achievements values ('first_chapter','First step','الخطوة الأولى','Marked your first chapter complete.','سجلت إكمال أول إصحاح.'),('first_book','A book completed','إكمال سفر','Marked all chapters in a journey complete.','سجلت إكمال جميع إصحاحات الرحلة.');
-- RLS helper functions are private, narrowly scoped and use auth.uid() only.
create function private.member_of(g uuid) returns boolean language sql stable security definer set search_path='' as $$ select auth.uid() is not null and exists(select 1 from public.group_members where group_id=g and user_id=auth.uid()) $$;
create function private.role_in(g uuid) returns text language sql stable security definer set search_path='' as $$ select role from public.group_members where group_id=g and user_id=auth.uid() $$;
create function private.manages(g uuid) returns boolean language sql stable security definer set search_path='' as $$ select coalesce(private.role_in(g) in ('owner','admin'),false) $$;
create function private.sees_profile(u uuid) returns boolean language sql stable security definer set search_path='' as $$ select auth.uid()=u or exists(select 1 from public.group_members a join public.group_members b on a.group_id=b.group_id where a.user_id=auth.uid() and b.user_id=u) $$;
create function private.journey_visible(j uuid) returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from public.group_journeys where id=j and private.member_of(group_id)) $$;
create function private.reflection_visible(r uuid) returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from public.reflections where id=r and private.member_of(group_id) and (visibility='group' or author_id=auth.uid())) $$;
create function private.reflection_moderates(r uuid) returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from public.reflections where id=r and visibility='group' and private.manages(group_id)) $$;
create function private.touch_updated() returns trigger language plpgsql set search_path='' as $$ begin new.updated_at=now();return new;end $$;
do $$ declare t text; begin
 foreach t in array array['reading_groups','group_members','group_invitations','bible_canons','bible_books','canon_books','book_names','bible_chapters','bible_translations','bible_verses','bible_verse_mappings','group_journeys','journey_members','journey_plan_days','journey_plan_chapters','chapter_progress','reflections','reflection_comments','reflection_reactions','reflection_reports','activity_events','notifications','push_subscriptions','achievements','user_achievements'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from anon,authenticated',t);
 end loop;
 foreach t in array array['profiles','reading_groups','group_journeys','reflections','reflection_comments'] loop
 execute format('create trigger touch_updated before update on public.%I for each row execute function private.touch_updated()',t);
 end loop;
 foreach t in array array['bible_canons','bible_books','canon_books','book_names','bible_chapters','achievements'] loop
 execute format('grant select on public.%I to anon,authenticated',t);
 execute format('create policy catalog_read on public.%I for select to anon,authenticated using (true)',t);
 end loop;
 foreach t in array array['reading_groups','group_members','group_invitations','group_journeys','journey_members','journey_plan_days','journey_plan_chapters','chapter_progress','reflections','reflection_comments','reflection_reactions','reflection_reports','activity_events','notifications','push_subscriptions','user_achievements'] loop
 execute format('grant select on public.%I to authenticated',t);
 end loop;
end $$;
create policy shared_profiles on public.profiles for select to authenticated using(private.sees_profile(id));
create policy member_groups on public.reading_groups for select to authenticated using(private.member_of(id));
create policy group_edit on public.reading_groups for update to authenticated using(private.manages(id)) with check(private.manages(id));
grant update(name,description,avatar,archived) on public.reading_groups to authenticated;
create policy group_delete on public.reading_groups for delete to authenticated using(owner_id=auth.uid() and private.role_in(id)='owner');
grant delete on public.reading_groups to authenticated;
create policy roster on public.group_members for select to authenticated using(private.member_of(group_id));
create policy invitations_manage_read on public.group_invitations for select to authenticated using(private.manages(group_id));
create policy invitations_manage_insert on public.group_invitations for insert to authenticated with check(private.manages(group_id) and used_count=0 and active and expires_at>now());
grant insert(group_id,expires_at,max_uses) on public.group_invitations to authenticated;
create policy invitations_manage_update on public.group_invitations for update to authenticated using(private.manages(group_id)) with check(private.manages(group_id));
grant update(active) on public.group_invitations to authenticated;
grant select on public.bible_translations,public.bible_verses,public.bible_verse_mappings to anon,authenticated;
create policy translations_read on public.bible_translations for select to anon,authenticated using(license_status in ('verified','authorized'));
create policy verses_read on public.bible_verses for select to anon,authenticated using(exists(select 1 from public.bible_translations t where t.id=translation_id and t.license_status in ('verified','authorized')));
create policy mappings_read on public.bible_verse_mappings for select to anon,authenticated using(exists(select 1 from public.bible_verses v where v.id=source_verse_id) and exists(select 1 from public.bible_verses v where v.id=target_verse_id));
create policy journeys_read on public.group_journeys for select to authenticated using(private.member_of(group_id));
create policy participants_read on public.journey_members for select to authenticated using(private.member_of(group_id));
create policy days_read on public.journey_plan_days for select to authenticated using(private.journey_visible(journey_id));
create policy plan_read on public.journey_plan_chapters for select to authenticated using(private.journey_visible(journey_id));
create policy progress_read on public.chapter_progress for select to authenticated using(private.journey_visible(journey_id));
create policy reflection_read on public.reflections for select to authenticated using(private.member_of(group_id) and (visibility='group' or author_id=auth.uid()));
create policy reflection_create on public.reflections for insert to authenticated with check(author_id=auth.uid() and private.member_of(group_id) and exists(select 1 from public.reading_groups g where g.id=group_id and not g.archived));
create policy reflection_edit on public.reflections for update to authenticated using(author_id=auth.uid() and private.member_of(group_id)) with check(author_id=auth.uid() and private.member_of(group_id));
create policy reflection_remove on public.reflections for delete to authenticated using(private.member_of(group_id) and (author_id=auth.uid() or (visibility='group' and private.manages(group_id))));
grant insert(group_id,author_id,journey_id,chapter_id,verse_reference,body,kind,visibility),update(body,kind,visibility,verse_reference),delete on public.reflections to authenticated;
create policy comments_read on public.reflection_comments for select to authenticated using(private.reflection_visible(reflection_id));
create policy comments_create on public.reflection_comments for insert to authenticated with check(author_id=auth.uid() and private.reflection_visible(reflection_id));
create policy comments_edit on public.reflection_comments for update to authenticated using(author_id=auth.uid() and private.reflection_visible(reflection_id)) with check(author_id=auth.uid() and private.reflection_visible(reflection_id));
create policy comments_remove on public.reflection_comments for delete to authenticated using(private.reflection_visible(reflection_id) and (author_id=auth.uid() or private.reflection_moderates(reflection_id)));
grant insert(reflection_id,author_id,body),update(body),delete on public.reflection_comments to authenticated;
create policy reactions_read on public.reflection_reactions for select to authenticated using(private.reflection_visible(reflection_id));
create policy reactions_create on public.reflection_reactions for insert to authenticated with check(user_id=auth.uid() and private.reflection_visible(reflection_id));
create policy reactions_edit on public.reflection_reactions for update to authenticated using(user_id=auth.uid() and private.reflection_visible(reflection_id)) with check(user_id=auth.uid() and private.reflection_visible(reflection_id));
create policy reactions_remove on public.reflection_reactions for delete to authenticated using(user_id=auth.uid() and private.reflection_visible(reflection_id));
grant insert(reflection_id,user_id,kind),update(kind),delete on public.reflection_reactions to authenticated;
create policy reports_read on public.reflection_reports for select to authenticated using(reporter_id=auth.uid() or private.reflection_moderates(reflection_id));
create policy reports_create on public.reflection_reports for insert to authenticated with check(reporter_id=auth.uid() and private.reflection_visible(reflection_id));
grant insert(reflection_id,reporter_id,reason) on public.reflection_reports to authenticated;
create policy activity_read on public.activity_events for select to authenticated using(private.member_of(group_id) and (reflection_id is null or private.reflection_visible(reflection_id)));
create policy notification_read on public.notifications for select to authenticated using(user_id=auth.uid() and (group_id is null or private.member_of(group_id)) and (reflection_id is null or private.reflection_visible(reflection_id)));
create policy notification_edit on public.notifications for update to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
grant update(read_at) on public.notifications to authenticated;
create policy push_own on public.push_subscriptions for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
grant insert,update,delete on public.push_subscriptions to authenticated;
create policy achievements_own on public.user_achievements for select to authenticated using(user_id=auth.uid());
-- All mutations requiring multiple writes are performed in checked private functions.
create function private.create_group(p_name text,p_description text) returns uuid language plpgsql security definer set search_path='' as $$ declare g uuid; u uuid:=auth.uid(); begin
 if u is null then raise exception 'Authentication required';end if;
 insert into public.reading_groups(owner_id,name,description) values(u,trim(p_name),coalesce(p_description,'')) returning id into g;
 insert into public.group_members values(g,u,'owner',now());return g;end $$;
create function public.create_group(p_name text,p_description text default '') returns uuid language sql security invoker set search_path='' as $$select private.create_group(p_name,p_description)$$;
create function private.join_group(p_code text) returns uuid language plpgsql security definer set search_path='' as $$ declare i public.group_invitations%rowtype; u uuid:=auth.uid(); begin
 if u is null then raise exception 'Authentication required';end if;
 select * into i from public.group_invitations where code=lower(trim(p_code)) for update;
 if not found or not i.active or i.expires_at<=now() or not exists(select 1 from public.reading_groups where id=i.group_id and not archived) then raise exception 'Invitation unavailable';end if;
 if exists(select 1 from public.group_members where group_id=i.group_id and user_id=u) then return i.group_id;end if;
 if i.used_count>=i.max_uses then raise exception 'Invitation usage limit reached';end if;
 insert into public.group_members(group_id,user_id,role) values(i.group_id,u,'member') on conflict do nothing;
 if found then update public.group_invitations set used_count=used_count+1 where id=i.id;end if;return i.group_id;end $$;
create function public.join_group(p_code text) returns uuid language sql security invoker set search_path='' as $$select private.join_group(p_code)$$;
create function private.manage_member(p_group uuid,p_user uuid,p_action text) returns void language plpgsql security definer set search_path='' as $$ declare me uuid:=auth.uid(); mine text; theirs text; begin
 if me is null then raise exception 'Authentication required';end if;
 perform 1 from public.reading_groups where id=p_group for update;
 mine:=private.role_in(p_group);select role into theirs from public.group_members where group_id=p_group and user_id=p_user;
 if mine is null or theirs is null then raise exception 'Membership required';end if;
 if p_action='leave' and p_user=me and mine<>'owner' then delete from public.group_members where group_id=p_group and user_id=me;
 elsif p_action='remove' and p_user<>me and (mine='owner' and theirs<>'owner' or mine='admin' and theirs='member') then delete from public.group_members where group_id=p_group and user_id=p_user;
 elsif p_action in ('admin','member') and mine='owner' and theirs<>'owner' then update public.group_members set role=p_action where group_id=p_group and user_id=p_user;
 elsif p_action='transfer' and mine='owner' and p_user<>me then
 update public.group_members set role='admin' where group_id=p_group and user_id=me;
 update public.group_members set role='owner' where group_id=p_group and user_id=p_user;
 update public.reading_groups set owner_id=p_user where id=p_group;
 else raise exception 'Not authorized';end if;end $$;
create function public.manage_member(p_group uuid,p_user uuid,p_action text) returns void language sql security invoker set search_path='' as $$select private.manage_member(p_group,p_user,p_action)$$;
create function private.create_journey(p_group uuid,p_book text,p_title text,p_start date,p_daily int,p_members uuid[],p_custom jsonb default null,p_rest int[] default '{}') returns uuid language plpgsql security definer set search_path='' as $$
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
 insert into public.notifications(user_id,kind,group_id,journey_id) select user_id,'journey_started',p_group,j from public.journey_members where journey_id=j and user_id<>auth.uid();
 return j;end $$;
create function public.create_journey(p_group uuid,p_book text,p_title text,p_start date,p_daily int,p_members uuid[],p_custom jsonb default null,p_rest int[] default '{}') returns uuid language sql security invoker set search_path='' as $$select private.create_journey(p_group,p_book,p_title,p_start,p_daily,p_members,p_custom,p_rest)$$;
create function private.set_journey_status(p_journey uuid,p_status text) returns void language plpgsql security definer set search_path='' as $$ declare j public.group_journeys%rowtype; current_day date:=(now() at time zone 'UTC')::date; begin
 select * into j from public.group_journeys where id=p_journey for update;
 if auth.uid() is null or not found or not private.manages(j.group_id) or p_status not in ('active','paused','completed') or j.status='completed' then raise exception 'Not authorized or invalid state';end if;
 if p_status=j.status then return;end if;
 if p_status='active' and j.status='paused' then
 -- shift future days in reverse order so uniqueness is preserved
 declare pd record; begin for pd in select id,scheduled_date from public.journey_plan_days where journey_id=j.id and scheduled_date>=j.paused_on order by scheduled_date desc loop update public.journey_plan_days set scheduled_date=pd.scheduled_date+(current_day-j.paused_on) where id=pd.id;end loop;end;
 end if;
 update public.group_journeys set status=p_status,paused_on=case when p_status='paused' then current_day else null end where id=j.id;
 insert into public.notifications(user_id,kind,group_id,journey_id) select user_id,'journey_'||p_status,j.group_id,j.id from public.journey_members where journey_id=j.id and user_id<>auth.uid();
 end $$;
create function public.set_journey_status(p_journey uuid,p_status text) returns void language sql security invoker set search_path='' as $$select private.set_journey_status(p_journey,p_status)$$;
create function private.complete_chapter(p_journey uuid,p_chapter text,p_operation uuid) returns boolean language plpgsql security definer set search_path='' as $$ declare u uuid:=auth.uid(); g uuid; total int; done int; existing public.chapter_progress%rowtype;begin
 if u is null or p_operation is null then raise exception 'Authentication required';end if;
 select j.group_id into g from public.group_journeys j join public.journey_members m on m.journey_id=j.id where j.id=p_journey and m.user_id=u;
 if g is null or not private.member_of(g) then raise exception 'Journey participation required';end if;
 perform pg_advisory_xact_lock(hashtextextended(u::text,0));
 select * into existing from public.chapter_progress where user_id=u and client_operation_id=p_operation;
 if found then if existing.journey_id<>p_journey or existing.chapter_id<>p_chapter then raise exception 'Operation ID already used';end if;return true;end if;
 insert into public.chapter_progress(journey_id,user_id,chapter_id,client_operation_id) values(p_journey,u,p_chapter,p_operation) on conflict(journey_id,user_id,chapter_id) do nothing;
 if found then
 insert into public.activity_events(group_id,user_id,kind,journey_id,chapter_id) values(g,u,'chapter_completed',p_journey,p_chapter);
 insert into public.user_achievements(user_id,achievement_id) values(u,'first_chapter') on conflict do nothing;
 select count(*) into total from public.journey_plan_chapters where journey_id=p_journey;select count(*) into done from public.chapter_progress where journey_id=p_journey and user_id=u;
 if done=total and total>0 then insert into public.user_achievements values(u,'first_book',now()) on conflict do nothing;insert into public.activity_events(group_id,user_id,kind,journey_id) values(g,u,'book_completed',p_journey);end if;
 end if;return true;end $$;
create function public.complete_chapter(p_journey uuid,p_chapter text,p_operation uuid) returns boolean language sql security invoker set search_path='' as $$select private.complete_chapter(p_journey,p_chapter,p_operation)$$;
create function private.social_event() returns trigger language plpgsql security definer set search_path='' as $$ declare r public.reflections%rowtype; actor uuid; event_kind text; begin
 if TG_TABLE_NAME='reflections' then
 if new.visibility='group' then insert into public.activity_events(group_id,user_id,kind,reflection_id) values(new.group_id,new.author_id,'reflection_published',new.id);end if;
 else
 select * into r from public.reflections where id=new.reflection_id;
 if TG_TABLE_NAME='reflection_comments' then actor:=new.author_id;event_kind:='comment';else actor:=new.user_id;event_kind:='reaction';end if;
 if r.visibility='group' and r.author_id<>actor then insert into public.notifications(user_id,kind,group_id,reflection_id) values(r.author_id,event_kind,r.group_id,r.id);end if;
 end if;return new;end $$;
create trigger reflection_event after insert on public.reflections for each row execute function private.social_event();
create trigger comment_event after insert on public.reflection_comments for each row execute function private.social_event();
create trigger reaction_event after insert on public.reflection_reactions for each row execute function private.social_event();
-- Restrict callable functions, including default PUBLIC grants.
revoke all on all functions in schema private from public,anon,authenticated;
grant execute on function private.member_of(uuid),private.role_in(uuid),private.manages(uuid),private.sees_profile(uuid),private.journey_visible(uuid),private.reflection_visible(uuid),private.reflection_moderates(uuid),private.create_group(text,text),private.join_group(text),private.manage_member(uuid,uuid,text),private.create_journey(uuid,text,text,date,int,uuid[],jsonb,int[]),private.set_journey_status(uuid,text),private.complete_chapter(uuid,text,uuid) to authenticated;
revoke all on function public.create_group(text,text),public.join_group(text),public.manage_member(uuid,uuid,text),public.create_journey(uuid,text,text,date,int,uuid[],jsonb,int[]),public.set_journey_status(uuid,text),public.complete_chapter(uuid,text,uuid) from public,anon,authenticated;
grant execute on function public.create_group(text,text),public.join_group(text),public.manage_member(uuid,uuid,text),public.create_journey(uuid,text,text,date,int,uuid[],jsonb,int[]),public.set_journey_status(uuid,text),public.complete_chapter(uuid,text,uuid) to authenticated;
-- Realtime postgres_changes filters each event through table SELECT RLS.
alter publication supabase_realtime add table public.activity_events,public.chapter_progress,public.reflection_comments,public.reflection_reactions,public.reflections,public.notifications;

-- Bible Together: journey member progress, encouragement and notifications.
-- Additive and idempotent: safe to re-run. The only tightening is
-- chapter_progress SELECT, which moves from "any group member" to
-- "journey participants only" (see progress_read at the bottom).
--
-- Vision guardrail: member progress is shared for encouragement, never as a
-- ranking. Notifications celebrate a finished day / milestone / finished
-- journey; nothing here sorts or scores members against each other.
--
-- Contracts for the app:
--   notification kinds: journey_progress, journey_milestone,
--     journey_member_finished, journey_encouragement (all gated by the
--     'journeyProgress' notification pref), daily_calendar ('dailyCalendar').
--   notifications.actor_id / chapter_id / metadata / dedupe_key: see below.
--   metadata keys: actorName, scheduled_date, pct, done, total,
--     encouragementKind, createdOn.
--   dedupe_key formats:
--     journey_progress:<journey>:<actor>:<scheduled_date>
--     journey_milestone:<journey>:<actor>:<25|50|75>
--     journey_member_finished:<journey>:<actor>
--     journey_encouragement:<journey>:<from>:<to>:<created_on>

-- ---------------------------------------------------------------------------
-- notifications: actor, chapter, structured metadata and dedupe support.
-- chapter_id is plain text (no FK) so a notification can outlive content
-- edits; actor_id nulls out if the actor's profile is deleted.
-- ---------------------------------------------------------------------------
alter table public.notifications add column if not exists actor_id uuid references public.profiles(id) on delete set null;
alter table public.notifications add column if not exists chapter_id text;
alter table public.notifications add column if not exists metadata jsonb not null default '{}'::jsonb;
alter table public.notifications add column if not exists dedupe_key text;
create unique index if not exists notifications_user_dedupe_key
  on public.notifications(user_id,dedupe_key) where dedupe_key is not null;

-- ---------------------------------------------------------------------------
-- Preference lookup. Existing lowercase keys keep their meaning; the new
-- journey-progress kinds use the camelCase 'journeyProgress' key and
-- daily_calendar uses 'dailyCalendar'. Missing keys default to enabled.
-- The specific journey kinds must be matched before the 'journey%' prefix,
-- which still covers journey_started / journey_paused / journey_completed.
-- ---------------------------------------------------------------------------
create or replace function private.wants_notification(p_user uuid,p_kind text) returns boolean language sql stable security definer set search_path='' as $$
 select coalesce((select case
  when p_kind='comment' then (notification_prefs->>'comments')::boolean
  when p_kind='reaction' then (notification_prefs->>'reactions')::boolean
  when p_kind='mention' then (notification_prefs->>'mentions')::boolean
  when p_kind='reflection_new' then (notification_prefs->>'reflections')::boolean
  when p_kind in ('journey_progress','journey_milestone','journey_member_finished','journey_encouragement')
    then (notification_prefs->>'journeyProgress')::boolean
  when p_kind='daily_calendar' then (notification_prefs->>'dailyCalendar')::boolean
  when p_kind like 'journey%' then (notification_prefs->>'journeys')::boolean
  else null end from public.profiles where id=p_user),true)
$$;
revoke all on function private.wants_notification(uuid,text) from public,anon,authenticated;

-- ---------------------------------------------------------------------------
-- Participant check used by RLS below. Security definer so policies can ask
-- "is the caller in this journey?" without recursive RLS on journey_members.
-- ---------------------------------------------------------------------------
create or replace function private.is_journey_member(j uuid) returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and exists(
   select 1 from public.journey_members where journey_id=j and user_id=auth.uid())
$$;
revoke all on function private.is_journey_member(uuid) from public,anon,authenticated;
grant execute on function private.is_journey_member(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Notify fellow participants when someone finishes a scheduled day, crosses
-- a 25/50/75% milestone, or finishes the whole journey. Runs after insert on
-- chapter_progress, so it also fires for offline-queue syncs
-- (private.complete_chapter inserts the row; its chapter_completed
-- activity_events row is left untouched and never duplicated here).
-- Every insert is deduped, so replays and late syncs cannot double-notify
-- or break complete_chapter.
-- ---------------------------------------------------------------------------
create or replace function private.notify_journey_progress() returns trigger language plpgsql security definer set search_path='' as $$
declare
  g uuid;
  actor_name text;
  total int;
  done_count int;
  sched date;
  day_total int;
  day_done int;
  milestone int;
begin
  select group_id into g from public.journey_members
   where journey_id=new.journey_id and user_id=new.user_id;
  if g is null then
    select group_id into g from public.group_journeys where id=new.journey_id;
  end if;
  if g is null then return new; end if;
  select display_name into actor_name from public.profiles where id=new.user_id;
  select count(*) into total from public.journey_plan_chapters where journey_id=new.journey_id;
  select count(*) into done_count from public.chapter_progress
   where journey_id=new.journey_id and user_id=new.user_id;

  -- Finished every chapter scheduled for a day that is due (today or past).
  -- Future days read early stay quiet until their date arrives in the plan.
  select d.scheduled_date into sched
    from public.journey_plan_chapters pc
    join public.journey_plan_days d on d.id=pc.day_id
   where pc.journey_id=new.journey_id and pc.chapter_id=new.chapter_id;
  if sched is not null and sched<=current_date then
    select count(*) into day_total
      from public.journey_plan_chapters pc
      join public.journey_plan_days d on d.id=pc.day_id
     where pc.journey_id=new.journey_id and d.scheduled_date=sched;
    select count(*) into day_done
      from public.chapter_progress cp
      join public.journey_plan_chapters pc
        on pc.journey_id=cp.journey_id and pc.chapter_id=cp.chapter_id
      join public.journey_plan_days d on d.id=pc.day_id
     where cp.journey_id=new.journey_id and cp.user_id=new.user_id
       and d.scheduled_date=sched;
    if day_total>0 and day_done>=day_total then
      insert into public.notifications(user_id,kind,group_id,journey_id,actor_id,chapter_id,metadata,dedupe_key)
      select m.user_id,'journey_progress',g,new.journey_id,new.user_id,new.chapter_id,
             jsonb_build_object('actorName',actor_name,'scheduled_date',sched,
                                'done',done_count,'total',total,
                                'pct',case when total>0 then round(100.0*done_count/total)::int else 0 end),
             'journey_progress:'||new.journey_id||':'||new.user_id||':'||sched
        from public.journey_members m
       where m.journey_id=new.journey_id and m.user_id<>new.user_id
         and private.wants_notification(m.user_id,'journey_progress')
      on conflict (user_id,dedupe_key) where dedupe_key is not null do nothing;
    end if;
  end if;

  if total>0 and done_count>=total then
    -- Finished the whole journey; this replaces any milestone crossed by
    -- the same insert so a short journey does not send a burst.
    insert into public.notifications(user_id,kind,group_id,journey_id,actor_id,chapter_id,metadata,dedupe_key)
    select m.user_id,'journey_member_finished',g,new.journey_id,new.user_id,new.chapter_id,
           jsonb_build_object('actorName',actor_name,'scheduled_date',sched,
                              'done',done_count,'total',total,'pct',100),
           'journey_member_finished:'||new.journey_id||':'||new.user_id
      from public.journey_members m
     where m.journey_id=new.journey_id and m.user_id<>new.user_id
       and private.wants_notification(m.user_id,'journey_member_finished')
    on conflict (user_id,dedupe_key) where dedupe_key is not null do nothing;
  elsif total>0 then
    -- Milestones crossed by this single insert: before it the actor was
    -- below the mark, after it they are at or past it.
    foreach milestone in array array[25,50,75] loop
      if (done_count-1)*100 < milestone*total and done_count*100 >= milestone*total then
        insert into public.notifications(user_id,kind,group_id,journey_id,actor_id,chapter_id,metadata,dedupe_key)
        select m.user_id,'journey_milestone',g,new.journey_id,new.user_id,new.chapter_id,
               jsonb_build_object('actorName',actor_name,'scheduled_date',sched,
                                  'done',done_count,'total',total,'pct',milestone),
               'journey_milestone:'||new.journey_id||':'||new.user_id||':'||milestone
          from public.journey_members m
         where m.journey_id=new.journey_id and m.user_id<>new.user_id
           and private.wants_notification(m.user_id,'journey_milestone')
        on conflict (user_id,dedupe_key) where dedupe_key is not null do nothing;
      end if;
    end loop;
  end if;
  return new;
end $$;
revoke all on function private.notify_journey_progress() from public,anon,authenticated;
drop trigger if exists chapter_progress_journey_notify on public.chapter_progress;
create trigger chapter_progress_journey_notify
  after insert on public.chapter_progress
  for each row execute function private.notify_journey_progress();

-- ---------------------------------------------------------------------------
-- One-tap encouragement between journey participants, at most one per
-- sender -> recipient per day. Composite FKs to journey_members(journey_id,
-- user_id) (its primary key) guarantee both sides actually participate, and
-- the (journey_id,group_id) FK guarantees the group matches the journey.
-- ---------------------------------------------------------------------------
create table if not exists public.journey_encouragements(
  id uuid primary key default gen_random_uuid(),
  journey_id uuid not null,
  group_id uuid not null,
  from_user uuid not null,
  to_user uuid not null,
  kind text not null default 'encourage' check(kind in ('encourage','amen','heart')),
  created_on date not null default current_date,
  created_at timestamptz not null default now(),
  check(from_user<>to_user),
  unique(journey_id,from_user,to_user,created_on),
  foreign key(journey_id,from_user) references public.journey_members(journey_id,user_id) on delete cascade,
  foreign key(journey_id,to_user) references public.journey_members(journey_id,user_id) on delete cascade,
  foreign key(journey_id,group_id) references public.group_journeys(id,group_id) on delete cascade
);
create index if not exists journey_encouragements_journey_day
  on public.journey_encouragements(journey_id,created_on);
create index if not exists journey_encouragements_recipient
  on public.journey_encouragements(to_user,created_at desc);
alter table public.journey_encouragements enable row level security;
revoke all on public.journey_encouragements from anon,authenticated;
grant select on public.journey_encouragements to authenticated;
-- Column-level insert grant: clients may not set id/created_on/created_at,
-- so the one-per-day limit cannot be dodged with a forged date.
grant insert(journey_id,group_id,from_user,to_user,kind) on public.journey_encouragements to authenticated;
drop policy if exists encouragements_read on public.journey_encouragements;
create policy encouragements_read on public.journey_encouragements
  for select to authenticated using(private.is_journey_member(journey_id));
drop policy if exists encouragements_create on public.journey_encouragements;
create policy encouragements_create on public.journey_encouragements
  for insert to authenticated
  with check(from_user=auth.uid() and to_user<>auth.uid()
             and private.is_journey_member(journey_id));

create or replace function private.notify_journey_encouragement() returns trigger language plpgsql security definer set search_path='' as $$
declare actor_name text;
begin
  if private.wants_notification(new.to_user,'journey_encouragement') then
    select display_name into actor_name from public.profiles where id=new.from_user;
    insert into public.notifications(user_id,kind,group_id,journey_id,actor_id,metadata,dedupe_key)
    values(new.to_user,'journey_encouragement',new.group_id,new.journey_id,new.from_user,
           jsonb_build_object('actorName',actor_name,'encouragementKind',new.kind,
                              'createdOn',new.created_on),
           'journey_encouragement:'||new.journey_id||':'||new.from_user||':'||new.to_user||':'||new.created_on)
    on conflict (user_id,dedupe_key) where dedupe_key is not null do nothing;
  end if;
  return new;
end $$;
revoke all on function private.notify_journey_encouragement() from public,anon,authenticated;
drop trigger if exists journey_encouragement_notify on public.journey_encouragements;
create trigger journey_encouragement_notify
  after insert on public.journey_encouragements
  for each row execute function private.notify_journey_encouragement();

-- ---------------------------------------------------------------------------
-- Tighten progress visibility: only journey participants may read each
-- other's chapter progress. journey_members (participants_read) deliberately
-- keeps group visibility, so group members can still see who is taking part
-- and view the plan; only the progress itself becomes participant-only.
-- ---------------------------------------------------------------------------
drop policy if exists progress_read on public.chapter_progress;
create policy progress_read on public.chapter_progress
  for select to authenticated using(private.is_journey_member(journey_id));

notify pgrst, 'reload schema';

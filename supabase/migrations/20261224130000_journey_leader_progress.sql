-- V2.6.0: journey leaders (group owner/admin) may read member progress
-- for journeys in their group, even when they are not participants.
-- Participants keep exactly the access they had; nobody else gains any.
-- Presentation stays non-competitive (join order, no ranking) in the app.

create or replace function private.manages_journey(j uuid)
returns boolean language sql stable security definer set search_path='' as $$
  select auth.uid() is not null and exists(
    select 1 from public.group_journeys gj
    where gj.id=j and private.manages(gj.group_id))
$$;
revoke all on function private.manages_journey(uuid) from public,anon,authenticated;
grant execute on function private.manages_journey(uuid) to authenticated;

drop policy if exists progress_read on public.chapter_progress;
create policy progress_read on public.chapter_progress
  for select to authenticated
  using(private.is_journey_member(journey_id) or private.manages_journey(journey_id));

notify pgrst, 'reload schema';

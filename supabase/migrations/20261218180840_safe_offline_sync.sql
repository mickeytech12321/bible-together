-- Account-bound replay: a local operation cannot be applied to another signed-in account.
create function public.sync_chapter(p_journey uuid,p_chapter text,p_operation uuid,p_expected_user uuid)
returns boolean language plpgsql security invoker set search_path='' as $$
begin
 if auth.uid() is null or auth.uid() is distinct from p_expected_user then
  raise exception 'Operation belongs to a different account' using errcode='42501';
 end if;
 return private.complete_chapter(p_journey,p_chapter,p_operation);
end $$;
revoke all on function public.sync_chapter(uuid,text,uuid,uuid) from public,anon,authenticated;
grant execute on function public.sync_chapter(uuid,text,uuid,uuid) to authenticated;

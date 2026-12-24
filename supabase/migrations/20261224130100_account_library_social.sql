-- V2.6.0: private reflections without a group, notification delete,
-- profile avatar storage, mention notifications from reflection bodies.

alter table public.reflections alter column group_id drop not null;
alter table public.reflections drop constraint if exists reflections_group_visibility_check;
alter table public.reflections add constraint reflections_group_visibility_check
  check (visibility='private' or group_id is not null);
alter table public.reflections drop constraint if exists reflections_journey_group_check;
alter table public.reflections add constraint reflections_journey_group_check
  check (journey_id is null or group_id is not null);

create or replace function private.reflection_visible(r uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.reflections
  where id=r and (author_id=auth.uid()
    or (visibility='group' and group_id is not null and private.member_of(group_id))))
$$;

drop policy if exists reflection_read on public.reflections;
create policy reflection_read on public.reflections for select to authenticated
 using (author_id=auth.uid()
   or (visibility='group' and group_id is not null and private.member_of(group_id)));
drop policy if exists reflection_create on public.reflections;
create policy reflection_create on public.reflections for insert to authenticated
 with check (author_id=auth.uid() and (
   (group_id is null and visibility='private' and journey_id is null)
   or (group_id is not null and private.member_of(group_id)
       and exists(select 1 from public.reading_groups g where g.id=group_id and not g.archived))));
drop policy if exists reflection_edit on public.reflections;
create policy reflection_edit on public.reflections for update to authenticated
 using (author_id=auth.uid() and (group_id is null or private.member_of(group_id)))
 with check (author_id=auth.uid() and (group_id is null or private.member_of(group_id)));
drop policy if exists reflection_remove on public.reflections;
create policy reflection_remove on public.reflections for delete to authenticated
 using (author_id=auth.uid()
   or (visibility='group' and group_id is not null and private.manages(group_id)));

drop policy if exists notification_remove on public.notifications;
create policy notification_remove on public.notifications for delete to authenticated
 using (user_id=auth.uid());
grant delete on public.notifications to authenticated;

alter table public.profiles add column if not exists avatar_url text;
grant update(avatar_url) on public.profiles to authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('avatars','avatars',true,2097152,array['image/jpeg','image/png','image/webp','image/gif'])
 on conflict (id) do nothing;
drop policy if exists avatars_public_read on storage.objects;
create policy avatars_public_read on storage.objects for select to public
 using (bucket_id='avatars');
drop policy if exists avatars_own_insert on storage.objects;
create policy avatars_own_insert on storage.objects for insert to authenticated
 with check (bucket_id='avatars' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists avatars_own_update on storage.objects;
create policy avatars_own_update on storage.objects for update to authenticated
 using (bucket_id='avatars' and (storage.foldername(name))[1]=auth.uid()::text)
 with check (bucket_id='avatars' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists avatars_own_delete on storage.objects;
create policy avatars_own_delete on storage.objects for delete to authenticated
 using (bucket_id='avatars' and (storage.foldername(name))[1]=auth.uid()::text);

create or replace function private.social_event() returns trigger language plpgsql security definer set search_path='' as $$ declare r public.reflections%rowtype; actor uuid; event_kind text; mentioned text; target uuid; begin
 if TG_TABLE_NAME='reflections' then
  if new.visibility='group' and new.group_id is not null then
   insert into public.activity_events(group_id,user_id,kind,reflection_id) values(new.group_id,new.author_id,'reflection_published',new.id);
   insert into public.notifications(user_id,kind,group_id,reflection_id)
    select m.user_id,'reflection_new',new.group_id,new.id from public.group_members m
    where m.group_id=new.group_id and m.user_id<>new.author_id and private.wants_notification(m.user_id,'reflection_new');
   for mentioned in select distinct (regexp_matches(new.body,'@([a-z0-9_]{3,24})','g'))[1] loop
    select p.id into target from public.profiles p join public.group_members m on m.user_id=p.id and m.group_id=new.group_id where p.username=mentioned;
    if target is not null and target<>new.author_id and private.wants_notification(target,'mention') then
     insert into public.notifications(user_id,kind,group_id,reflection_id) values(target,'mention',new.group_id,new.id);
    end if;
   end loop;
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

notify pgrst, 'reload schema';

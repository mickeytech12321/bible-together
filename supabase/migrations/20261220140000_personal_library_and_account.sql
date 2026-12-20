-- Bible Together V1.2.0 personal library (bookmarks, highlights, private notes)
-- plus account deletion for V1.1.0. Additive only; owner-only row security.
-- Idempotent: safe to re-run; ends with a PostgREST schema-cache reload.
create table if not exists public.verse_bookmarks(
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(id) on delete cascade,
 chapter_id text not null references public.bible_chapters(id) on delete cascade,
 verse_label text not null check(char_length(trim(verse_label)) between 1 and 20),
 verse_order int not null check(verse_order>0),
 created_at timestamptz not null default now(),
 unique(user_id,chapter_id,verse_label)
);
create index if not exists verse_bookmarks_user on public.verse_bookmarks(user_id,created_at desc);
create table if not exists public.verse_highlights(
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(id) on delete cascade,
 chapter_id text not null references public.bible_chapters(id) on delete cascade,
 verse_label text not null check(char_length(trim(verse_label)) between 1 and 20),
 verse_order int not null check(verse_order>0),
 color text not null default 'yellow' check(color in ('yellow','green','blue','pink','purple')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(user_id,chapter_id,verse_label)
);
create index if not exists verse_highlights_user on public.verse_highlights(user_id,created_at desc);
create table if not exists public.verse_notes(
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(id) on delete cascade,
 chapter_id text not null references public.bible_chapters(id) on delete cascade,
 verse_label text not null check(char_length(trim(verse_label)) between 1 and 20),
 verse_order int not null check(verse_order>0),
 body text not null check(char_length(trim(body)) between 1 and 5000),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists verse_notes_user on public.verse_notes(user_id,created_at desc);
create index if not exists verse_notes_chapter on public.verse_notes(user_id,chapter_id);
do $$ declare t text; begin
 foreach t in array array['verse_bookmarks','verse_highlights','verse_notes'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from anon,authenticated',t);
  execute format('grant select on public.%I to authenticated',t);
  execute format('drop policy if exists own_read on public.%I',t);
  execute format('create policy own_read on public.%I for select to authenticated using((select auth.uid())=user_id)',t);
  execute format('drop policy if exists own_insert on public.%I',t);
  execute format('create policy own_insert on public.%I for insert to authenticated with check((select auth.uid())=user_id)',t);
  execute format('drop policy if exists own_update on public.%I',t);
  execute format('create policy own_update on public.%I for update to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id)',t);
  execute format('drop policy if exists own_delete on public.%I',t);
  execute format('create policy own_delete on public.%I for delete to authenticated using((select auth.uid())=user_id)',t);
 end loop;
end $$;
grant insert(user_id,chapter_id,verse_label,verse_order),delete on public.verse_bookmarks to authenticated;
grant insert(user_id,chapter_id,verse_label,verse_order,color),update(user_id,chapter_id,verse_label,verse_order,color),delete on public.verse_highlights to authenticated;
grant insert(user_id,chapter_id,verse_label,verse_order,body),update(body),delete on public.verse_notes to authenticated;
drop trigger if exists touch_updated on public.verse_highlights;
create trigger touch_updated before update on public.verse_highlights for each row execute function private.touch_updated();
drop trigger if exists touch_updated on public.verse_notes;
create trigger touch_updated before update on public.verse_notes for each row execute function private.touch_updated();
-- Fast keyword search over verse text (ILIKE) for the advanced search page.
create extension if not exists pg_trgm;
create index if not exists bible_verses_body_trgm on public.bible_verses using gin (body gin_trgm_ops);
-- Account deletion: removes the auth user; profiles and owned personal data
-- cascade. Group owners must transfer ownership or delete their groups first.
create or replace function private.delete_my_account() returns void language plpgsql security definer set search_path='' as $$ declare u uuid:=auth.uid(); begin
 if u is null then raise exception 'Authentication required';end if;
 if exists(select 1 from public.reading_groups where owner_id=u) then raise exception 'Transfer or delete your groups before deleting your account';end if;
 delete from auth.users where id=u;
end $$;
create or replace function public.delete_my_account() returns void language sql security invoker set search_path='' as $$select private.delete_my_account()$$;
revoke all on function private.delete_my_account() from public,anon,authenticated;
grant execute on function private.delete_my_account() to authenticated;
revoke all on function public.delete_my_account() from public,anon,authenticated;
grant execute on function public.delete_my_account() to authenticated;
-- Make PostgREST pick up the new tables immediately.
notify pgrst, 'reload schema';

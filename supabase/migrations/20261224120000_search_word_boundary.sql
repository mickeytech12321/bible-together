-- V2.5.0: whole-word verse search. Replaces substring LIKE in
-- search_verses so "love" no longer matches "cloven".

create or replace function public.search_verses(
  p_query text,
  p_translation text,
  p_book text default null,
  p_limit integer default 50
)
returns table (
  id uuid,
  chapter_id text,
  verse_label text,
  verse_order integer,
  body text,
  translation_id text
)
language sql
stable
security invoker
as $$
  select v.id, v.chapter_id, v.verse_label, v.verse_order, v.body, v.translation_id
  from public.bible_verses v
  join public.bible_chapters bc on bc.id = v.chapter_id
  join public.canon_books cb on cb.book_id = bc.book_id and cb.canon_id = 'coptic-orthodox'
  where v.translation_id = p_translation
    and (p_book is null or bc.book_id = p_book)
    and v.body_norm ~ ('[[:<:]]'
      || regexp_replace(public.normalize_arabic(p_query), '([.^$*+?()\[\]{}|\\])', '\\\1', 'g')
      || '[[:>:]]')
  order by cb.position, bc.number, v.verse_order
  limit greatest(1, least(coalesce(p_limit, 50), 200))
$$;

revoke all on function public.search_verses(text, text, text, integer) from public;
grant execute on function public.search_verses(text, text, text, integer) to anon, authenticated;

notify pgrst, 'reload schema';

-- Read-only public content checks. No user data is changed.
begin;
set local role anon;
do $$ begin
  if (select count(*) from public.bible_verses where translation_id='arb-vd')<>31104 then raise exception 'Arabic public access incomplete';end if;
  if (select count(*) from public.bible_verses where translation_id='eng-webbe')<>35363 then raise exception 'English public access incomplete';end if;
  if (select count(*) from public.bible_verses where translation_id='arb-jesuit-1877')<>4655 then raise exception 'Arabic additions public access incomplete';end if;
  if (select count(*) from public.bible_verses where translation_id='eng-dra-esther')<>108 then raise exception 'English Esther public access incomplete';end if;
  if (select count(*) from public.bible_verses where translation_id='arb-sttakla-ps151')<>8 then raise exception 'Arabic Psalm 151 public access incomplete';end if;
  if exists(select 1 from public.bible_translations where license_status not in ('verified','authorized')) then raise exception 'Unlicensed translation exposed';end if;
end $$;
reset role;
select 'PASS: public scripture visibility and rights gate' as test_result;
rollback;

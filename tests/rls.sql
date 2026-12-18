-- Run ONLY in the isolated development database. All fixtures roll back.
begin;
insert into auth.users(id,email,aud,role) values ('b1000000-0000-4000-8000-000000000001','bt-test-a@example.invalid','authenticated','authenticated'),('b1000000-0000-4000-8000-000000000002','bt-test-b@example.invalid','authenticated','authenticated'),('b1000000-0000-4000-8000-000000000003','bt-test-c@example.invalid','authenticated','authenticated');
insert into public.profiles(id,display_name,username) values ('b1000000-0000-4000-8000-000000000001','Synthetic A','bt_test_a'),('b1000000-0000-4000-8000-000000000002','Synthetic B','bt_test_b'),('b1000000-0000-4000-8000-000000000003','Synthetic C','bt_test_c');
set local role authenticated;
do $$
declare a uuid:='b1000000-0000-4000-8000-000000000001'; b uuid:='b1000000-0000-4000-8000-000000000002'; c uuid:='b1000000-0000-4000-8000-000000000003'; g uuid; j uuid; inv text; r uuid; op uuid:=gen_random_uuid(); n int;
begin
 perform set_config('request.jwt.claim.sub',a::text,true);
 g:=public.create_group('RLS fixture','rollback only');
 insert into public.group_invitations(group_id,expires_at,max_uses) values(g,now()+interval '1 day',1) returning code into inv;
 perform set_config('request.jwt.claim.sub',b::text,true);
 if exists(select 1 from public.reading_groups where id=g) then raise exception 'FAIL: cross-group read';end if;
 perform public.join_group(inv); perform public.join_group(inv);
 begin perform public.manage_member(g,b,'admin');raise exception 'FAIL: self promotion';exception when others then if sqlerrm like 'FAIL:%' then raise;end if;end;
 perform set_config('request.jwt.claim.sub',c::text,true);
 begin perform public.join_group(inv);raise exception 'FAIL: invite cap';exception when others then if sqlerrm like 'FAIL:%' then raise;end if;end;
 perform set_config('request.jwt.claim.sub',a::text,true);
 if (select used_count from public.group_invitations where code=inv)<>1 then raise exception 'FAIL: duplicate invitation usage';end if;
 j:=public.create_journey(g,'JUD','Jude fixture',current_date,1,array[a]);
 perform set_config('request.jwt.claim.sub',b::text,true);
 begin perform public.complete_chapter(j,'JUD-1',gen_random_uuid());raise exception 'FAIL: nonparticipant progress';exception when others then if sqlerrm like 'FAIL:%' then raise;end if;end;
 perform set_config('request.jwt.claim.sub',a::text,true);
 begin perform public.complete_chapter(j,'GEN-1',gen_random_uuid());raise exception 'FAIL: wrong book';exception when others then if sqlerrm like 'FAIL:%' then raise;end if;end;
 begin perform public.sync_chapter(j,'JUD-1',op,b);raise exception 'FAIL: account mismatch';exception when insufficient_privilege then null;end;
 perform public.sync_chapter(j,'JUD-1',op,a);perform public.sync_chapter(j,'JUD-1',op,a);perform public.complete_chapter(j,'JUD-1',gen_random_uuid());
 select count(*) into n from public.chapter_progress where journey_id=j;if n<>1 then raise exception 'FAIL: duplicate progress';end if;
 insert into public.reflections(group_id,author_id,body,visibility) values(g,a,'Synthetic private fixture','private') returning id into r;
 perform set_config('request.jwt.claim.sub',b::text,true);
 if exists(select 1 from public.reflections where id=r) then raise exception 'FAIL: private reflection visibility';end if;
 begin insert into public.reflection_comments(reflection_id,author_id,body) values(r,b,'Forbidden');raise exception 'FAIL: private comment';exception when others then if sqlerrm like 'FAIL:%' then raise;end if;end;
 perform set_config('request.jwt.claim.sub',c::text,true);
 if exists(select 1 from public.group_journeys where id=j) or exists(select 1 from public.chapter_progress where journey_id=j) or exists(select 1 from public.group_members where group_id=g) then raise exception 'FAIL: cross-group access';end if;
 raise notice 'PASS: group isolation, invitation cap/retry, role escalation, participation, book integrity, offline retry and reflection privacy';
end $$;
reset role;
select 'PASS: 10 security/integrity assertions' as test_result;
rollback;

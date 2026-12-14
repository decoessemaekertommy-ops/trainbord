-- The recovery flag from the last review: the person sees tired or not and why, never the coach's notes; others see nothing.
\set ON_ERROR_STOP on
\set QUIET on
create or replace function pg_temp.act(u uuid) returns void language plpgsql as $$
begin perform set_config('role', 'authenticated', false); perform set_config('request.jwt.claim.sub', u::text, false); end $$;
create or replace function pg_temp.ok(cond boolean, label text) returns void language plpgsql as $$
begin if cond is not true then raise exception 'FAIL: %', label; end if; raise notice 'ok  %', label; end $$;

reset role;
insert into auth.users (id, email, raw_user_meta_data) values
 ('7ef00000-0000-0000-0000-0000000000a1', 'rfa1@trainbord.test', '{"first_name":"Ann","role":"coach"}'),
 ('7ef00000-0000-0000-0000-0000000000c1', 'rfc1@trainbord.test', '{"first_name":"Cas","role":"athlete"}'),
 ('7ef00000-0000-0000-0000-0000000000d1', 'rfd1@trainbord.test', '{"first_name":"Dirk","role":"athlete"}');
select private.ensure_coach_company('7ef00000-0000-0000-0000-0000000000a1') as co \gset
select coach_code as code from company_members where company_id = :'co' \gset
select pg_temp.act('7ef00000-0000-0000-0000-0000000000c1');
select redeem_code(:'code') \gset
select id as me from athletes where user_id = auth.uid() \gset
select pg_temp.ok((select count(*) from my_recovery_flag()) = 0, 'no review yet: no flag');

select pg_temp.act('7ef00000-0000-0000-0000-0000000000a1');
insert into coach_assessments (athlete_id, kind, held_on, answers) values
 (:'me', 'review', current_date - 70, '{"recovery":1}'),
 (:'me', 'review', current_date - 3, '{"recovery":2,"energy":4,"sleep":"1","pain":"knie, private note"}');

select pg_temp.act('7ef00000-0000-0000-0000-0000000000c1');
select pg_temp.ok((select tired from my_recovery_flag()), 'the last review says tired');
select pg_temp.ok((select reasons from my_recovery_flag()) = array['slow recovery', 'bad sleep'], 'with the reasons, nothing else');
select pg_temp.ok((select count(*) from coach_assessments) = 0, 'the review itself stays closed to the person');

select pg_temp.act('7ef00000-0000-0000-0000-0000000000a1');
update coach_assessments set answers = '{"recovery":4,"energy":3}' where held_on = current_date - 3;
select pg_temp.act('7ef00000-0000-0000-0000-0000000000c1');
select pg_temp.ok((select not tired from my_recovery_flag()), 'recovered at the last review: not tired');

select pg_temp.act('7ef00000-0000-0000-0000-0000000000d1');
select pg_temp.ok((select count(*) from my_recovery_flag()) = 0, 'someone else gets nothing');
reset role;

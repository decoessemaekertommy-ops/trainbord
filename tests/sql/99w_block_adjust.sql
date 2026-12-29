-- Adapted programs: the coach approves an adjustment on a client's assignment; the client cannot change it, but
-- someone training without a coach can set and undo automatic ones on their own program.
\set ON_ERROR_STOP on
\set QUIET on
create or replace function pg_temp.act(u uuid) returns void language plpgsql as $$
begin perform set_config('role', 'authenticated', false); perform set_config('request.jwt.claim.sub', u::text, false); end $$;
create or replace function pg_temp.ok(cond boolean, label text) returns void language plpgsql as $$
begin if cond is not true then raise exception 'FAIL: %', label; end if; raise notice 'ok  %', label; end $$;
create or replace function pg_temp.fails(q text, label text) returns void language plpgsql as $$
begin begin execute q; exception when others then raise notice 'ok  %', label; return; end; raise exception 'FAIL: % (it worked)', label; end $$;

reset role;
insert into auth.users (id, email, raw_user_meta_data) values
 ('7f000000-0000-0000-0000-0000000000a1', 'baa1@trainbord.test', '{"first_name":"Ada","role":"coach"}'),
 ('7f000000-0000-0000-0000-0000000000c1', 'bac1@trainbord.test', '{"first_name":"Cor","role":"athlete"}'),
 ('7f000000-0000-0000-0000-0000000000d1', 'bad1@trainbord.test', '{"first_name":"Dee","role":"athlete"}');
select private.ensure_coach_company('7f000000-0000-0000-0000-0000000000a1') as co \gset
select coach_code as code from company_members where company_id = :'co' \gset
select pg_temp.act('7f000000-0000-0000-0000-0000000000c1');
select redeem_code(:'code') \gset
select id as cor from athletes where user_id = auth.uid() \gset

select pg_temp.act('7f000000-0000-0000-0000-0000000000a1');
insert into plans (owner_id, title, kind) values (auth.uid(), 'Ada kracht', 'strength') returning id as plan \gset
insert into plan_assignments (plan_id, athlete_id, start_date, assigned_by) values (:'plan', :'cor', current_date, auth.uid()) returning id as pa \gset
update plan_assignments set block_adjust = '{"source":"coach","from":"2026-12-14","until":"2027-01-25","weeks":["deload","same"],"conditioning":"less","swaps":[],"note":""}' where id = :'pa';
select pg_temp.ok((select block_adjust->>'source' from plan_assignments where id = :'pa') = 'coach', 'the coach approves an adjustment on the client''s program');
select pg_temp.fails($q$update plan_assignments set block_adjust = '{"source":"robot"}' where true$q$, 'an unknown source is refused');

select pg_temp.act('7f000000-0000-0000-0000-0000000000c1');
select pg_temp.ok((select block_adjust->'weeks'->>0 from plan_assignments where id = :'pa') = 'deload', 'the client reads it, to apply it to their sessions');
select pg_temp.fails(format($q$update plan_assignments set block_adjust = null where id = %L$q$, :'pa'), 'the client cannot undo what the coach approved');
select pg_temp.fails(format($q$update plan_assignments set block_adjust = '{"source":"auto","from":"2026-12-14","until":"2026-12-21","weeks":["progress"]}' where id = %L$q$, :'pa'), 'nor replace it with an automatic one');

-- Dee trains without a coach, on a program from the catalogue
reset role;
alter table plans disable trigger user;
update plans set is_public = true where id = :'plan';
alter table plans enable trigger user;
select pg_temp.act('7f000000-0000-0000-0000-0000000000d1');
select private.my_athlete_id() as dee \gset
select :'plan' as dplan \gset
insert into health_screenings (athlete_id, answers) values (:'dee', '{"heart":false}');
insert into plan_assignments (plan_id, athlete_id, start_date, assigned_by) values (:'dplan', :'dee', current_date, auth.uid()) returning id as pd \gset
update plan_assignments set block_adjust = '{"source":"auto","from":"2026-12-14","until":"2026-12-21","weeks":["lighter"],"conditioning":"less","swaps":[],"note":""}' where id = :'pd';
select pg_temp.ok((select block_adjust->>'source' from plan_assignments where id = :'pd') = 'auto', 'without a coach the app adjusts automatically');
update plan_assignments set block_adjust = null where id = :'pd';
select pg_temp.ok((select block_adjust from plan_assignments where id = :'pd') is null, 'and the person can undo it');
select pg_temp.fails(format($q$update plan_assignments set block_adjust = '{"source":"coach","from":"2026-12-14","until":"2026-12-21","weeks":["progress"]}' where id = %L$q$, :'pd'), 'nobody poses as a coach');
reset role;

-- Test results: athlete and coach write them, others do not see them; a result on a session stays with its athlete.
\set ON_ERROR_STOP on
\set QUIET on
create or replace function pg_temp.act(u uuid) returns void language plpgsql as $$
begin perform set_config('role', 'authenticated', false); perform set_config('request.jwt.claim.sub', u::text, false); end $$;
create or replace function pg_temp.ok(cond boolean, label text) returns void language plpgsql as $$
begin if cond is not true then raise exception 'FAIL: %', label; end if; raise notice 'ok  %', label; end $$;
create or replace function pg_temp.fails(q text, label text) returns void language plpgsql as $$
begin
  begin execute q; exception when others then raise notice 'ok  % (%)', label, sqlerrm; return; end;
  raise exception 'FAIL: % (no error)', label;
end $$;
reset role;
select a.id as noor from athletes a where a.user_id = 'c1a55001-0000-0000-0000-000000000011' \gset
select a.id as lars from athletes a where a.user_id = 'c1a55001-0000-0000-0000-000000000012' \gset
select pg_temp.act('c1a55001-0000-0000-0000-000000000001');
insert into workouts (athlete_id, coach_id, title, format, scheduled_at) values (:'lars', 'c1a55001-0000-0000-0000-000000000001', 'Lars test', 'pt', now()) returning id as lars_w \gset
select pg_temp.act('c1a55001-0000-0000-0000-000000000011');
insert into test_results (athlete_id, test, value) values (:'noor', 'sprint_10m', 2.05);
select pg_temp.ok((select count(*) from test_results) = 1, 'the athlete saves a test result');
select pg_temp.fails(format($$insert into test_results (athlete_id, test, value) values (%L, 'sprint_10m', -1)$$, :'noor'), 'a result is more than zero');
select pg_temp.fails(format($$insert into test_results (athlete_id, test, value) values (%L, 'Sprint 10m!', 2)$$, :'noor'), 'a test key is plain');
select pg_temp.act('c1a55001-0000-0000-0000-000000000001');
insert into test_results (athlete_id, test, value) values (:'noor', 'sprint_10m', 1.98);
select pg_temp.ok((select count(*) from test_results where athlete_id = :'noor') = 2, 'their coach measures and saves one too');
select pg_temp.fails(format($$insert into test_results (athlete_id, test, value, workout_id) values (%L, 'sprint_10m', 2, %L)$$, :'noor', :'lars_w'), 'not on another athlete''s session');
select pg_temp.act('c1a55001-0000-0000-0000-000000000012');
select pg_temp.ok((select count(*) from test_results where athlete_id = :'noor') = 0, 'another athlete does not see them');
select pg_temp.fails(format($$insert into test_results (athlete_id, test, value) values (%L, 'sprint_10m', 2)$$, :'noor'), 'nor writes them');
select pg_temp.act('c1a55001-0000-0000-0000-000000000002');
select pg_temp.ok((select count(*) from test_results where athlete_id = :'noor') = 0, 'another coach does not see them');
reset role;

-- Athletes without a coach: public catalogue, starting a program themselves, week 1 free, later weeks locked.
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
-- owner of the catalogue (a coach), a solo athlete, an athlete with a coach, a premium athlete, another coach
insert into auth.users (id, email, raw_user_meta_data) values
  ('5e1f0000-0000-0000-0000-000000000001', 'lib@t.test', '{"role":"coach"}'),
  ('5e1f0000-0000-0000-0000-000000000002', 'solo@t.test', '{}'),
  ('5e1f0000-0000-0000-0000-000000000003', 'coached@t.test', '{}'),
  ('5e1f0000-0000-0000-0000-000000000004', 'prem@t.test', '{}'),
  ('5e1f0000-0000-0000-0000-000000000005', 'coach2@t.test', '{"role":"coach"}');
insert into plans (id, owner_id, title, goal, duration_weeks, is_public) values
  ('5e1f0001-0000-0000-0000-000000000001', '5e1f0000-0000-0000-0000-000000000001', 'Public 3 weeks', 'running', 3, true),
  ('5e1f0001-0000-0000-0000-000000000002', '5e1f0000-0000-0000-0000-000000000001', 'Private plan', 'running', 2, false);
insert into plan_workouts (id, owner_id, plan_id, week, day, title, kind) values
  ('5e1f0002-0000-0000-0000-000000000001', '5e1f0000-0000-0000-0000-000000000001', '5e1f0001-0000-0000-0000-000000000001', 1, 1, 'W1 run', 'run'),
  ('5e1f0002-0000-0000-0000-000000000002', '5e1f0000-0000-0000-0000-000000000001', '5e1f0001-0000-0000-0000-000000000001', 2, 1, 'W2 run', 'run'),
  ('5e1f0002-0000-0000-0000-000000000003', '5e1f0000-0000-0000-0000-000000000001', '5e1f0001-0000-0000-0000-000000000001', 3, 1, 'W3 run', 'run'),
  ('5e1f0002-0000-0000-0000-000000000004', '5e1f0000-0000-0000-0000-000000000001', '5e1f0001-0000-0000-0000-000000000002', 1, 1, 'Secret', 'run');
insert into plan_items (plan_workout_id, exercise_name) select id, 'Item of ' || title from plan_workouts where id::text like '5e1f0002%';
update profiles set premium_until = now() + interval '30 days' where id = '5e1f0000-0000-0000-0000-000000000004';
select a.id as solo from athletes a where a.user_id = '5e1f0000-0000-0000-0000-000000000002' \gset
select a.id as coached from athletes a where a.user_id = '5e1f0000-0000-0000-0000-000000000003' \gset
select a.id as prem from athletes a where a.user_id = '5e1f0000-0000-0000-0000-000000000004' \gset
insert into coach_athletes (coach_id, athlete_id, status) values ('5e1f0000-0000-0000-0000-000000000005', :'coached', 'active');

-- both did the health check: without a coach a program starts only after it
insert into health_screenings (athlete_id, answers) values (:'solo', '{"heart":false}'), (:'prem', '{"heart":false}');

-- how it works after the test period (until 28 February 2027 every week is open: 99zn_open_weeks)
reset role;
alter function private.open_for_all() rename to open_for_all_real;
create function private.open_for_all() returns boolean language sql stable as 'select false';

-- the solo athlete: sees the catalogue, week 1 only, never private plans
select pg_temp.act('5e1f0000-0000-0000-0000-000000000002');
select pg_temp.ok((select count(*) from plans where id::text like '5e1f0001%') = 1, 'catalogue: public plan visible, private not');
select pg_temp.ok((select count(*) from plan_workouts where plan_id = '5e1f0001-0000-0000-0000-000000000001') = 1, 'before starting: only week 1');
select pg_temp.ok((select count(*) from plan_items where exercise_name like 'Item of W%') = 1, 'only week 1 exercises');
select pg_temp.fails($$insert into plan_assignments (plan_id, athlete_id, assigned_by) values ('5e1f0001-0000-0000-0000-000000000002', '$$ || :'solo' || $$', '5e1f0000-0000-0000-0000-000000000002')$$,
  'cannot start a private plan');
insert into plan_assignments (id, plan_id, athlete_id, assigned_by) values
  ('5e1f0003-0000-0000-0000-000000000001', '5e1f0001-0000-0000-0000-000000000001', :'solo', '5e1f0000-0000-0000-0000-000000000002');
select pg_temp.ok(true, 'starts a public program');
select pg_temp.ok((select count(*) from plan_workouts where plan_id = '5e1f0001-0000-0000-0000-000000000001') = 1, 'after starting: still only week 1');
select pg_temp.ok((select count(*) from locked_preview('5e1f0001-0000-0000-0000-000000000001')) = 2, 'titles of the 2 locked workouts for the preview');
select pg_temp.ok((select count(*) from locked_preview('5e1f0001-0000-0000-0000-000000000002')) = 0, 'no preview of a private plan');
insert into workouts (athlete_id, title, kind, format, source, scheduled_at, plan_workout_id, assignment_id)
values (:'solo', 'W1 run', 'run', 'self', 'coach', now(), '5e1f0002-0000-0000-0000-000000000001', '5e1f0003-0000-0000-0000-000000000001');
select pg_temp.ok(true, 'a session from week 1 can be started');
select pg_temp.fails($$insert into workouts (athlete_id, title, kind, format, source, scheduled_at, plan_workout_id) values ('$$ || :'solo' || $$', 'x', 'run', 'self', 'coach', now(), '5e1f0002-0000-0000-0000-000000000002')$$,
  'no session from a locked week');
select pg_temp.fails($$update plan_assignments set assigned_by = '5e1f0000-0000-0000-0000-000000000005' where id = '5e1f0003-0000-0000-0000-000000000001'$$,
  'cannot fake a coach on the assignment');
select pg_temp.fails($$update profiles set premium_until = now() + interval '1 year' where id = '5e1f0000-0000-0000-0000-000000000002'$$, 'cannot give yourself premium');
update plan_assignments set status = 'cancelled' where id = '5e1f0003-0000-0000-0000-000000000001';
select pg_temp.ok(true, 'can stop the program');

-- premium sees everything in the catalogue
select pg_temp.act('5e1f0000-0000-0000-0000-000000000004');
select pg_temp.ok((select count(*) from plan_workouts where plan_id = '5e1f0001-0000-0000-0000-000000000001') = 3, 'premium: all weeks');
select pg_temp.ok((select count(*) from locked_preview('5e1f0001-0000-0000-0000-000000000001')) = 0, 'premium: nothing locked');

-- an athlete with an active coach gets every week of a program they start
select pg_temp.act('5e1f0000-0000-0000-0000-000000000003');
insert into plan_assignments (plan_id, athlete_id, assigned_by) values ('5e1f0001-0000-0000-0000-000000000001', :'coached', '5e1f0000-0000-0000-0000-000000000003');
select pg_temp.ok((select count(*) from plan_workouts where plan_id = '5e1f0001-0000-0000-0000-000000000001') = 3, 'with a coach: all weeks');
select pg_temp.ok((select count(*) from plan_items where exercise_name like 'Item of W%') = 3, 'with a coach: all exercises');

-- coaches cannot publish to the catalogue; the owner still sees and edits everything
select pg_temp.act('5e1f0000-0000-0000-0000-000000000005');
select pg_temp.fails($$insert into plans (title, is_public) values ('Mine', true)$$, 'a coach cannot publish');
select pg_temp.act('5e1f0000-0000-0000-0000-000000000001');
select pg_temp.fails($$update plans set is_public = true where id = '5e1f0001-0000-0000-0000-000000000002'$$, 'not even the owner from the app');
select pg_temp.ok((select count(*) from plan_workouts where plan_id = '5e1f0001-0000-0000-0000-000000000001') = 3, 'owner sees all weeks');
reset role;

reset role;
drop function private.open_for_all();
alter function private.open_for_all_real() rename to open_for_all;

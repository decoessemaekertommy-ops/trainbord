-- An athlete does an assigned program on their own: reads the workouts, starts one, and the coach sees it.
\set ON_ERROR_STOP on
\set QUIET on
create or replace function pg_temp.act(u uuid) returns void language plpgsql as $$
begin perform set_config('role', 'authenticated', false); perform set_config('request.jwt.claim.sub', u::text, false); end $$;
create or replace function pg_temp.ok(cond boolean, label text) returns void language plpgsql as $$
begin if cond is not true then raise exception 'FAIL: %', label; end if; raise notice 'ok  %', label; end $$;

reset role;
insert into auth.users (id, email, raw_user_meta_data) values
 ('ca000000-0000-0000-0000-000000000001', 'ca@trainbord.test', '{"first_name":"Jo","role":"coach"}'),
 ('ca000000-0000-0000-0000-000000000002', 'aa@trainbord.test', '{"first_name":"Noor","role":"athlete"}');
select pg_temp.act('ca000000-0000-0000-0000-000000000001');
select create_coached_athlete('Noor', 'D', 'aa@trainbord.test') as aid \gset
select l.id as lid from coach_athletes l where l.athlete_id = :'aid' \gset
select create_coach_invite(:'lid', 'aa@trainbord.test') as tok \gset
insert into plans (id, title) values ('ba000000-0000-0000-0000-000000000001', 'Full body 2×');
insert into plan_workouts (id, plan_id, week, day, title) values ('da000000-0000-0000-0000-000000000001', 'ba000000-0000-0000-0000-000000000001', 1, 1, 'Training A');
insert into plan_items (plan_workout_id, exercise_name, sets, reps_min, reps_max) values ('da000000-0000-0000-0000-000000000001', 'Goblet squat', 3, 10, 12);
select pg_temp.act('ca000000-0000-0000-0000-000000000002');
select accept_coach_invite(:'tok') is not null as x \gset
select athlete_id as aid from coach_athletes where id = :'lid' \gset
select pg_temp.act('ca000000-0000-0000-0000-000000000001');
insert into plan_assignments (id, plan_id, athlete_id) values ('ea000000-0000-0000-0000-000000000001', 'ba000000-0000-0000-0000-000000000001', :'aid');

select pg_temp.act('ca000000-0000-0000-0000-000000000002');
select pg_temp.ok((select count(*) from plan_items) = 1, 'athlete reads the assigned program');
insert into workouts (id, athlete_id, coach_id, title, plan_workout_id, assignment_id, scheduled_at, source)
  values ('fa000000-0000-0000-0000-000000000001', :'aid', 'ca000000-0000-0000-0000-000000000001', 'Training A',
          'da000000-0000-0000-0000-000000000001', 'ea000000-0000-0000-0000-000000000001', now(), 'coach');
insert into workout_exercises (workout_id, exercise_name, target) values ('fa000000-0000-0000-0000-000000000001', 'Goblet squat', '{"sets":3}');
select pg_temp.ok(true, 'athlete starts a program workout linked to the coach');

select pg_temp.act('ca000000-0000-0000-0000-000000000001');
select pg_temp.ok((select count(*) from workouts where id = 'fa000000-0000-0000-0000-000000000001') = 1, 'coach sees the session the athlete started');
reset role;

-- sessions per week follows the program's workouts
select pg_temp.ok((select sessions_per_week from plans where id = 'ba000000-0000-0000-0000-000000000001') = 1, 'sessions per week counted');
insert into plan_workouts (plan_id, week, day, title, owner_id) values ('ba000000-0000-0000-0000-000000000001', 1, 4, 'Training B', 'ca000000-0000-0000-0000-000000000001'),
  ('ba000000-0000-0000-0000-000000000001', 2, 1, 'Training A', 'ca000000-0000-0000-0000-000000000001');
select pg_temp.ok((select sessions_per_week from plans where id = 'ba000000-0000-0000-0000-000000000001') = 2, 'sessions per week updates on new workouts');
delete from plan_workouts where plan_id = 'ba000000-0000-0000-0000-000000000001' and day = 4;
select pg_temp.ok((select sessions_per_week from plans where id = 'ba000000-0000-0000-0000-000000000001') = 1, 'and on removed workouts');
do $$ begin
  update plans set goal = 'chess' where true;
  raise exception 'FAIL: unknown goal accepted';
exception when check_violation then raise notice 'ok  only known goals'; end $$;

-- What the Programs, Calendar, Check-ins and Messages screens write and read, under RLS.
\set ON_ERROR_STOP on
\set QUIET on

create or replace function pg_temp.act(u uuid) returns void language plpgsql as $$
begin perform set_config('role', 'authenticated', false); perform set_config('request.jwt.claim.sub', u::text, false); end $$;
create or replace function pg_temp.ok(cond boolean, label text) returns void language plpgsql as $$
begin if cond is not true then raise exception 'FAIL: %', label; end if; raise notice 'ok  %', label; end $$;

reset role;
insert into auth.users (id, email, raw_user_meta_data) values
 ('c1000000-0000-0000-0000-000000000001', 'c1@trainbord.test', '{"first_name":"Coach","role":"coach"}'),
 ('a1000000-0000-0000-0000-000000000001', 'a1@trainbord.test', '{"first_name":"Lotte"}'),
 ('c1000000-0000-0000-0000-000000000002', 'c2@trainbord.test', '{"first_name":"Other","role":"coach"}');

-- coach: athlete, program with a workout and items, assignment
select pg_temp.act('c1000000-0000-0000-0000-000000000001');
select create_coached_athlete('Lotte', 'Verbeke') as aid \gset
-- the app inserts and reads the new id back in one request (insert … returning): must pass the select policy too
insert into plans (title) values ('Returning check') returning id \gset ret_plan_
insert into workouts (athlete_id, coach_id, title, scheduled_at) values (:'aid', auth.uid(), 'Returning check', now()) returning id \gset ret_wo_
select pg_temp.ok(:'ret_plan_id' is not null and :'ret_wo_id' is not null, 'insert … returning works for plans and workouts');
delete from workouts where id = :'ret_wo_id'; delete from plans where id = :'ret_plan_id';
insert into plans (id, title, kind, duration_weeks) values ('d1000000-0000-0000-0000-000000000001', 'Strength 8 weeks', 'strength', 8);
insert into plan_workouts (id, plan_id, title, week, day, kind) values ('d2000000-0000-0000-0000-000000000001', 'd1000000-0000-0000-0000-000000000001', 'Lower body A', 1, 1, 'strength');
insert into plan_items (plan_workout_id, position, exercise_id, exercise_name, sets, reps_min, reps_max, rest_s)
select 'd2000000-0000-0000-0000-000000000001', 0, id, name, 4, 5, 5, 150 from exercises where slug = 'barbell-full-squat';
insert into plan_items (plan_workout_id, position, exercise_name, sets, reps_min, reps_max, load_kg) values ('d2000000-0000-0000-0000-000000000001', 1, 'Romanian deadlift', 3, 8, 10, 60);
update plan_items set load_kg = 100 where position = 0;
select pg_temp.ok((select count(*) from plan_items where exercise_id is not null) = 1, 'library exercise linked to plan item');
insert into plan_assignments (plan_id, athlete_id, assigned_by) values ('d1000000-0000-0000-0000-000000000001', :'aid', auth.uid());

-- calendar: plan a session from the template, copy items as targets (what the Calendar screen does)
insert into workouts (id, athlete_id, coach_id, title, kind, scheduled_at, plan_workout_id, source)
values ('d3000000-0000-0000-0000-000000000001', :'aid', auth.uid(), 'Lower body A', 'strength', now() + interval '1 day', 'd2000000-0000-0000-0000-000000000001', 'coach');
insert into workout_exercises (workout_id, position, exercise_id, exercise_name, target)
select 'd3000000-0000-0000-0000-000000000001', position, exercise_id, exercise_name,
       jsonb_strip_nulls(jsonb_build_object('sets', sets, 'reps_min', reps_min, 'reps_max', reps_max, 'load_kg', load_kg, 'rest_s', rest_s))
from plan_items where plan_workout_id = 'd2000000-0000-0000-0000-000000000001';
select pg_temp.ok((select target->>'load_kg' from workout_exercises where position = 0) = '100.00', 'session copies the prescription');
select pg_temp.ok((select count(*) from workouts w join athletes a on a.id = w.athlete_id where w.coach_id = auth.uid()) = 1, 'calendar query sees the session with athlete name');

-- other coach sees none of it
select pg_temp.act('c1000000-0000-0000-0000-000000000002');
select pg_temp.ok((select count(*) from plans) + (select count(*) from plan_items) + (select count(*) from workouts) = 0, 'another coach sees no programs or sessions');
do $$ begin
  insert into workouts (athlete_id, coach_id, title) values ((select id from athletes where first_name = 'Lotte' limit 1), auth.uid(), 'x');
  raise exception 'FAIL: foreign coach planned a session';
exception when others then if sqlerrm like 'FAIL%' then raise; end if; raise notice 'ok  another coach cannot plan for this athlete'; end $$;

-- athlete joins, sees the assigned program and the planned session
select pg_temp.act('c1000000-0000-0000-0000-000000000001');
select create_coach_invite((select id from coach_athletes where coach_id = auth.uid())) as tok \gset
select pg_temp.act('a1000000-0000-0000-0000-000000000001');
select accept_coach_invite(:'tok') is not null as ok \gset
select pg_temp.ok((select count(*) from plans) = 1 and (select count(*) from plan_items) = 2, 'athlete sees the assigned program and its exercises');
select pg_temp.ok((select count(*) from workout_exercises) = 2, 'athlete sees the planned session with exercises');
do $$ begin
  update plan_items set load_kg = 1;
  if exists (select 1 from plan_items where load_kg = 1) then raise exception 'FAIL: athlete edited the program'; end if;
  raise notice 'ok  athlete cannot edit the coach''s program';
end $$;

-- check-in and messages round trip (Check-ins and Messages screens)
insert into check_ins (coach_athlete_id, athlete_id, week_start, submitted_at, energy, stress, wins)
select ca.id, ca.athlete_id, date_trunc('week', now())::date, now(), 4, 5, 'Squat felt light' from coach_athletes ca;
insert into messages (coach_athlete_id, sender_id, body) select id, auth.uid(), 'Can we move Thursday?' from coach_athletes;

select pg_temp.act('c1000000-0000-0000-0000-000000000001');
select pg_temp.ok((select count(*) from check_ins ci join coach_athletes ca on ca.id = ci.coach_athlete_id
                   where ca.coach_id = auth.uid() and ci.submitted_at is not null and ci.reviewed_at is null) = 1, 'check-in shows up as "to review"');
update check_ins set coach_response = 'Great week', reviewed_at = now();
select pg_temp.ok((select reviewed_at is not null and energy = 4 from check_ins), 'coach reply saved, scores untouched');
update messages set read_at = now() where sender_id <> auth.uid() and read_at is null;
insert into messages (coach_athlete_id, sender_id, body) select id, auth.uid(), 'Sure, Friday 18:00' from coach_athletes;
select pg_temp.ok((select count(*) from messages) = 2 and (select count(*) from messages where read_at is not null) = 1, 'messages thread: read + reply');

select pg_temp.act('c1000000-0000-0000-0000-000000000002');
select pg_temp.ok((select count(*) from messages) + (select count(*) from check_ins) = 0, 'another coach reads no check-ins or messages');

reset role;
\echo COACH SCREEN TESTS PASSED

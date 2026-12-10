-- Coach notes stay with the coach; "lighter next workout" changes a planned session or waits on the program.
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
insert into auth.users (id, email, raw_user_meta_data) values
 ('c9e00000-0000-0000-0000-000000000001', 'c7@trainbord.test', '{"first_name":"Jo","role":"coach"}'),
 ('c9e00000-0000-0000-0000-000000000002', 'a7@trainbord.test', '{"first_name":"Lena","role":"athlete"}'),
 ('c9e00000-0000-0000-0000-000000000003', 'c8@trainbord.test', '{"first_name":"Kim","role":"coach"}');
select pg_temp.act('c9e00000-0000-0000-0000-000000000001');
select create_coached_athlete('Lena', 'D', 'a7@trainbord.test') as aid \gset
select l.id as lid from coach_athletes l where l.athlete_id = :'aid' \gset
select create_coach_invite(:'lid', 'a7@trainbord.test') as tok \gset
insert into plans (id, title) values ('b9e00000-0000-0000-0000-000000000001', 'Strength 2×');
insert into plan_workouts (id, plan_id, week, day, title) values ('d9e00000-0000-0000-0000-000000000001', 'b9e00000-0000-0000-0000-000000000001', 1, 1, 'A');
insert into plan_items (plan_workout_id, exercise_name, sets, reps_min, reps_max, load_kg) values ('d9e00000-0000-0000-0000-000000000001', 'Back squat', 4, 5, 5, 100);
select pg_temp.act('c9e00000-0000-0000-0000-000000000002');
select accept_coach_invite(:'tok') is not null as x \gset
select athlete_id as aid from coach_athletes where id = :'lid' \gset
select pg_temp.act('c9e00000-0000-0000-0000-000000000001');
insert into plan_assignments (id, plan_id, athlete_id) values ('e9e00000-0000-0000-0000-000000000001', 'b9e00000-0000-0000-0000-000000000001', :'aid');

-- notes: the coach writes and reads them; the athlete and another coach do not see them
insert into coach_notes (athlete_id, body) values (:'aid', 'Knee op 2024, no deep jumps');
select pg_temp.ok((select body from coach_notes where athlete_id = :'aid') like 'Knee%', 'the coach keeps a note');
select pg_temp.act('c9e00000-0000-0000-0000-000000000002');
select pg_temp.ok((select count(*) from coach_notes) = 0, 'the athlete does not see the coach''s notes');
select pg_temp.act('c9e00000-0000-0000-0000-000000000003');
select pg_temp.ok((select count(*) from coach_notes) = 0, 'another coach does not see them');
select pg_temp.fails(format($$insert into coach_notes (athlete_id, body) values (%L, 'x')$$, :'aid'), 'another coach cannot write one');
select pg_temp.fails(format($$select lighten_next(%L)$$, :'aid'), 'another coach cannot adjust');

-- no workout in the calendar yet: the program remembers it, the athlete's next session gets it
select pg_temp.act('c9e00000-0000-0000-0000-000000000001');
select pg_temp.ok(lighten_next(:'aid', 'Knee hurt: take it easy') = 'program', 'remembered on the program');
select pg_temp.act('c9e00000-0000-0000-0000-000000000002');
insert into workouts (id, athlete_id, coach_id, title, plan_workout_id, assignment_id, scheduled_at, source)
  values ('f9e00000-0000-0000-0000-000000000001', :'aid', 'c9e00000-0000-0000-0000-000000000001', 'A',
          'd9e00000-0000-0000-0000-000000000001', 'e9e00000-0000-0000-0000-000000000001', now() + interval '1 day', 'coach');
insert into workout_exercises (workout_id, exercise_name, target) values ('f9e00000-0000-0000-0000-000000000001', 'Back squat', '{"sets":4,"reps_min":5,"load_kg":100,"rpe":8}');
select pg_temp.ok(apply_next_adjust('f9e00000-0000-0000-0000-000000000001'), 'applied when the athlete plans it');
select pg_temp.ok((select target = '{"sets":3,"reps_min":5,"load_kg":90.0,"rpe":7}'::jsonb from workout_exercises where workout_id = 'f9e00000-0000-0000-0000-000000000001'), 'one set less, 10% lighter, RPE 1 lower');
select pg_temp.ok((select coach_feedback from workouts where id = 'f9e00000-0000-0000-0000-000000000001') = 'Knee hurt: take it easy', 'the coach''s note shows on the session');
select pg_temp.ok(not apply_next_adjust('f9e00000-0000-0000-0000-000000000001'), 'only once');

-- a planned workout: changed right away
select pg_temp.act('c9e00000-0000-0000-0000-000000000001');
select pg_temp.ok(lighten_next(:'aid') = 'workout', 'the planned workout is changed');
select pg_temp.ok((select (target->>'sets')::int = 2 from workout_exercises where workout_id = 'f9e00000-0000-0000-0000-000000000001'), 'lighter again');
select pg_temp.ok((select next_adjust is null from plan_assignments where id = 'e9e00000-0000-0000-0000-000000000001'), 'nothing left waiting');
-- a one-set exercise keeps its set
select pg_temp.ok(private.lighter_target('{"sets":1,"duration_s":60}') = '{"sets":1,"duration_s":60}', 'one set and no weight stay as they are');
reset role;

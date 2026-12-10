-- Logging without signal: the app makes the set id itself and saves with an upsert, more than once if needed.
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
select pg_temp.act('c1a55001-0000-0000-0000-000000000001');
insert into workouts (athlete_id, coach_id, title, format, scheduled_at) values (:'noor', 'c1a55001-0000-0000-0000-000000000001', 'Offline', 'pt', now()) returning id as w \gset
insert into workout_exercises (workout_id, position, exercise_name, target) values (:'w', 0, 'Back squat', '{"sets": 3, "reps_min": 5, "reps_max": 5}') returning id as e \gset
select pg_temp.act('c1a55001-0000-0000-0000-000000000011');
insert into workout_sets (id, workout_id, workout_exercise_id, position, kind, load_kg, reps, completed, completed_at)
  values ('0ff1ae00-0000-4000-8000-000000000001', :'w', :'e', 0, 'working', 60, 5, true, now())
  on conflict (id) do update set load_kg = excluded.load_kg, reps = excluded.reps, completed = excluded.completed;
insert into workout_sets (id, workout_id, workout_exercise_id, position, kind, load_kg, reps, completed, completed_at)
  values ('0ff1ae00-0000-4000-8000-000000000001', :'w', :'e', 0, 'working', 62.5, 5, true, now())
  on conflict (id) do update set load_kg = excluded.load_kg, reps = excluded.reps, completed = excluded.completed;
select pg_temp.ok((select count(*) = 1 and max(load_kg) = 62.5 from workout_sets where workout_exercise_id = :'e'), 'the same set sent twice stays one set, the latest version');
select pg_temp.act('c1a55001-0000-0000-0000-000000000012');
select pg_temp.fails(format($$insert into workout_sets (id, workout_id, workout_exercise_id, position, kind, reps, completed)
  values ('0ff1ae00-0000-4000-8000-000000000001', %L, %L, 0, 'working', 1, true) on conflict (id) do update set reps = 1$$, :'w', :'e'), 'another athlete cannot overwrite it with the same id');
reset role;
select pg_temp.ok((select reps = 5 from workout_sets where id = '0ff1ae00-0000-4000-8000-000000000001'), 'it stays as it was');

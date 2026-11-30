-- Logging weights on the workout page and the training max (1RM) used for % of 1RM targets.
\set ON_ERROR_STOP on
\set QUIET on

create or replace function pg_temp.act(u uuid) returns void language plpgsql as $$
begin perform set_config('role', 'authenticated', false); perform set_config('request.jwt.claim.sub', u::text, false); end $$;
create or replace function pg_temp.ok(cond boolean, label text) returns void language plpgsql as $$
begin if cond is not true then raise exception 'FAIL: %', label; end if; raise notice 'ok  %', label; end $$;

reset role;
insert into auth.users (id, email, raw_user_meta_data) values
 ('c5000000-0000-0000-0000-000000000001', 'c5@trainbord.test', '{"first_name":"Lore","role":"coach"}'),
 ('c5000000-0000-0000-0000-000000000002', 'c5b@trainbord.test', '{"first_name":"Other","role":"coach"}');

select pg_temp.act('c5000000-0000-0000-0000-000000000001');
select create_coached_athlete('Bram', 'Smet', 'bram@trainbord.test') as aid \gset
select set_config('my.aid', :'aid', false) is not null as x \gset
insert into workouts (athlete_id, coach_id, title, scheduled_at, planned_minutes) values (:'aid', auth.uid(), 'Squat day', now(), 60) returning id as wid \gset
insert into workout_exercises (workout_id, position, exercise_name, target) values (:'wid', 0, 'Back squat', '{"sets":3,"reps_min":8,"reps_max":10}') returning id as eid \gset

-- the coach logs three sets, then corrects one (update), like the set rows on the workout page
insert into workout_sets (workout_exercise_id, position, kind, load_kg, reps, completed) values
  (:'eid', 0, 'working', 80, 10, true), (:'eid', 1, 'working', 80, 10, true), (:'eid', 2, 'working', 80, 9, true);
update workout_sets set reps = 10 where workout_exercise_id = :'eid' and position = 2;
select pg_temp.ok((select count(*) from workout_sets where workout_id = :'wid' and completed and completed_at is not null) = 3, 'coach logs sets; workout_id and completed_at are filled in');

-- finishing the workout records the estimated 1RM
update workouts set status = 'completed', started_at = now() - interval '1 hour', ended_at = now() where id = :'wid';
select pg_temp.ok((select value from personal_records where athlete_id = :'aid' and metric = 'e1rm' and exercise_name = 'Back squat') = 106.67,
                  'finishing records e1RM 80 × (1 + 10/30)');

-- training max: insert, then change it with the same upsert the page uses
insert into training_maxes (athlete_id, exercise_name, kg) values (:'aid', 'Squat', 120)
  on conflict (athlete_id, exercise_key) do update set kg = excluded.kg;
insert into training_maxes (athlete_id, exercise_name, kg) values (:'aid', ' squat ', 125)
  on conflict (athlete_id, exercise_key) do update set kg = excluded.kg;
select pg_temp.ok((select count(*) from training_maxes where athlete_id = :'aid') = 1 and (select kg from training_maxes where athlete_id = :'aid') = 125,
                  'one training max per exercise, case and spaces ignored');

-- another coach sees and changes nothing
select pg_temp.act('c5000000-0000-0000-0000-000000000002');
select pg_temp.ok((select count(*) from training_maxes) = 0, 'other coach cannot read the training max');
select pg_temp.ok((select count(*) from workout_sets where workout_id = :'wid') = 0, 'other coach cannot read the logged sets');
do $$ begin
  insert into training_maxes (athlete_id, exercise_name, kg) values (current_setting('my.aid')::uuid, 'Bench press', 200);
  raise exception 'FAIL: other coach wrote a training max';
exception when others then if sqlerrm like 'FAIL%' then raise; end if; raise notice 'ok  other coach cannot write a training max'; end $$;
reset role;

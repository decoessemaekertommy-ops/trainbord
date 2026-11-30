-- Scenario tests for the v2 data model. Run after 00_supabase_stub.sql + legacy user seed + migration.
\set ON_ERROR_STOP on
\set QUIET on

create or replace function pg_temp.act(u uuid) returns void language plpgsql as $$
begin
  if u is null then perform set_config('role', 'anon', false); perform set_config('request.jwt.claim.sub', '', false);
  else perform set_config('role', 'authenticated', false); perform set_config('request.jwt.claim.sub', u::text, false); end if;
end $$;
create or replace function pg_temp.ok(cond boolean, label text) returns void language plpgsql as $$
begin
  if cond is not true then raise exception 'FAIL: %', label; end if;
  raise notice 'ok  %', label;
end $$;

-- accounts (signup trigger)
insert into auth.users (id, email, raw_user_meta_data) values
 ('c0000000-0000-0000-0000-000000000001', 'coach@trainbord.test', '{"first_name":"Cora","role":"coach"}'),
 ('a0000000-0000-0000-0000-000000000001', 'athlete@trainbord.test', '{"first_name":"Arne"}'),
 ('50000000-0000-0000-0000-000000000001', 'stranger@trainbord.test', '{}'),
 ('c0000000-0000-0000-0000-000000000002', 'runcoach@trainbord.test', '{"first_name":"Rik","role":"coach"}');

select pg_temp.ok((select is_coach from profiles where id = 'f0000000-0000-0000-0000-000000000001'), 'legacy trainer backfilled as coach');
select pg_temp.ok((select count(*) from athletes where user_id is not null) = 5, 'every account has an athlete record');
select pg_temp.ok((select is_coach from profiles where id = 'c0000000-0000-0000-0000-000000000001'), 'signup role=coach');
select pg_temp.ok((select first_name from profiles where id = '50000000-0000-0000-0000-000000000001') = 'stranger', 'name falls back to e-mail');

-- ---------- athlete trains on their own ----------
select pg_temp.act('a0000000-0000-0000-0000-000000000001');
insert into workouts (id, athlete_id, kind, title, status, started_at)
values ('11111111-0000-0000-0000-000000000001', (select id from athletes where user_id = auth.uid()), 'strength', 'Push day', 'in_progress', now() - interval '1 hour');
insert into workout_exercises (id, workout_id, position, exercise_name) values
 ('e1111111-0000-0000-0000-000000000001', '11111111-0000-0000-0000-000000000001', 0, 'Bench Press'),
 ('e1111111-0000-0000-0000-000000000002', '11111111-0000-0000-0000-000000000001', 1, 'Pull-up');
insert into workout_sets (workout_exercise_id, position, kind, reps, load_kg, completed) values
 ('e1111111-0000-0000-0000-000000000001', 0, 'warmup', 10, 40, true),
 ('e1111111-0000-0000-0000-000000000001', 1, 'working', 5, 80, true),
 ('e1111111-0000-0000-0000-000000000001', 2, 'working', 3, 85, true),
 ('e1111111-0000-0000-0000-000000000002', 0, 'working', 12, null, true);
select pg_temp.ok((select workout_id from workout_sets limit 1) = '11111111-0000-0000-0000-000000000001', 'set gets workout_id from its exercise');
update workouts set status = 'completed', ended_at = now() where id = '11111111-0000-0000-0000-000000000001';
select pg_temp.ok((select value from personal_records where metric = 'e1rm' and exercise_name = 'Bench Press') = 93.5, 'best e1RM of the session (85x3 → 93.5 beats 80x5 → 93.33)');
select pg_temp.ok((select value from personal_records where metric = 'max_load' and exercise_name = 'Bench Press') = 85, 'max load PR ignores warm-up');
select pg_temp.ok((select value from personal_records where metric = 'max_reps' and exercise_name = 'Pull-up') = 12, 'bodyweight max reps PR');

-- a 5 km run
insert into workouts (id, athlete_id, kind, title, status, started_at, ended_at)
values ('22222222-0000-0000-0000-000000000001', (select id from athletes where user_id = auth.uid()), 'run', 'Easy 5k', 'in_progress', now() - interval '30 min', now());
insert into run_metrics (workout_id, distance_m, moving_time_s, avg_hr) values ('22222222-0000-0000-0000-000000000001', 5020, 1500, 151);
update workouts set status = 'completed' where id = '22222222-0000-0000-0000-000000000001';
select pg_temp.ok((select avg_pace_s_per_km from run_metrics) = 298.8, 'pace computed (4:59/km)');
select pg_temp.ok((select value from personal_records where metric = 'fastest_time' and distance_m = 5000) = 1500, '5k PR recorded');

-- ---------- coach with a client without an account ----------
select pg_temp.act('c0000000-0000-0000-0000-000000000001');
select pg_temp.ok((select count(*) from workouts) = 0, 'coach sees no data of unrelated athlete');
select create_coached_athlete('Piet', 'Placeholder', 'piet@example.com', array['strength']) as pid \gset
select pg_temp.ok((select count(*) from coach_athletes) = 1, 'coach has one client');
insert into workouts (id, athlete_id, coach_id, kind, title, status, started_at)
values ('33333333-0000-0000-0000-000000000001', :'pid', auth.uid(), 'strength', 'PT session', 'in_progress', now() - interval '2 hours');
insert into workout_exercises (id, workout_id, exercise_name) values ('e3333333-0000-0000-0000-000000000001', '33333333-0000-0000-0000-000000000001', 'Back Squat');
insert into workout_sets (workout_exercise_id, reps, load_kg, completed) values ('e3333333-0000-0000-0000-000000000001', 5, 100, true);
update workouts set status = 'completed', ended_at = now() - interval '1 hour' where id = '33333333-0000-0000-0000-000000000001';
insert into coach_notes (athlete_id, body) values (:'pid', 'Knee issue left, avoid deep lunges');
select pg_temp.ok((select count(*) from personal_records) = 2, 'coach sees PRs (e1RM + max load) of own client');

-- coach cannot attach himself to an existing user directly
do $$ begin
  insert into coach_athletes (coach_id, athlete_id) values (auth.uid(), (select id from athletes where user_id = 'a0000000-0000-0000-0000-000000000001'));
  raise exception 'FAIL: coach linked to a real user without invite';
exception when insufficient_privilege or foreign_key_violation then raise notice 'ok  coach cannot self-link to a real athlete'; end $$;

select create_coach_invite((select id from coach_athletes), 'athlete@trainbord.test') as token \gset

-- ---------- stranger ----------
select pg_temp.act('50000000-0000-0000-0000-000000000001');
select pg_temp.ok((select count(*) from workouts) = 0 and (select count(*) from athletes) = 1
                  and (select count(*) from coach_notes) = 0 and (select count(*) from personal_records) = 0, 'stranger sees only himself');
do $$ begin
  perform accept_coach_invite('nonsense');
  raise exception 'FAIL: bogus token accepted';
exception when raise_exception then
  if sqlerrm like 'FAIL%' then raise; end if; raise notice 'ok  bogus invite token refused'; end $$;

-- ---------- athlete accepts → placeholder merged ----------
select pg_temp.act('a0000000-0000-0000-0000-000000000001');
select accept_coach_invite(:'token') is not null as accepted \gset
select pg_temp.ok((select count(*) from workouts) = 3, 'athlete now sees own 2 + coached 1 workouts');
select pg_temp.ok((select count(*) from athletes where user_id is null) = 0, 'placeholder removed after merge');
select pg_temp.ok((select count(*) from coach_notes) = 0, 'athlete cannot read private coach notes');
select pg_temp.ok((select first_name from profiles where id = 'c0000000-0000-0000-0000-000000000001') = 'Cora', 'athlete sees coach name');

select pg_temp.act('c0000000-0000-0000-0000-000000000001');
select pg_temp.ok((select count(*) from workouts) = 3, 'coach sees coached + shared independent workouts');
select pg_temp.ok((select count(*) from coach_notes) = 1, 'coach notes followed the merge');
update coach_athletes set shares_independent_training = true, goals = array['hypertrophy'];
select pg_temp.ok((select goals from coach_athletes) = array['hypertrophy'], 'coach can edit goals');
-- coach cannot edit the athlete's own workout
update workouts set title = 'hacked' where id = '11111111-0000-0000-0000-000000000001';
select pg_temp.ok((select title from workouts where id = '11111111-0000-0000-0000-000000000001') = 'Push day', 'coach cannot change athlete''s own workout');
insert into messages (coach_athlete_id, body) values ((select id from coach_athletes), 'Great session today!');

-- ---------- athlete turns sharing off, answers check-in ----------
select pg_temp.act('a0000000-0000-0000-0000-000000000001');
select set_coach_sharing((select id from coach_athletes where coach_id = 'c0000000-0000-0000-0000-000000000001'), false);
update messages set read_at = now(), body = 'edited';
select pg_temp.ok((select body from messages) = 'Great session today!' and (select read_at from messages) is not null, 'recipient marks read but cannot edit');
insert into check_ins (coach_athlete_id, athlete_id, week_start, submitted_at, energy, sleep_quality, wins)
values ((select id from coach_athletes where coach_id = 'c0000000-0000-0000-0000-000000000001'), (select id from athletes where user_id = auth.uid()),
        date_trunc('week', now())::date, now(), 4, 3, 'New bench PR');

select pg_temp.act('c0000000-0000-0000-0000-000000000001');
select pg_temp.ok((select count(*) from workouts) = 1, 'sharing off → coach only sees coached workout');
update check_ins set coach_response = 'Nice work, keep sleep up', energy = 1;
select pg_temp.ok((select energy from check_ins) = 4 and (select reviewed_at from check_ins) is not null, 'coach responds, cannot change answers');

-- ---------- second coach (multiple coaches) ----------
select pg_temp.act('c0000000-0000-0000-0000-000000000002');
select create_coached_athlete('Arne') as p2 \gset
select create_coach_invite((select id from coach_athletes)) as token2 \gset
select pg_temp.act('a0000000-0000-0000-0000-000000000001');
select accept_coach_invite(:'token2') is not null as accepted2 \gset
select pg_temp.ok((select count(*) from coach_athletes where status = 'active') = 2, 'athlete has two coaches');
select pg_temp.act('c0000000-0000-0000-0000-000000000002');
select pg_temp.ok((select count(*) from workouts) = 2, 'second coach sees independent workouts but not the other coach''s session');
select pg_temp.ok((select count(*) from messages) = 0 and (select count(*) from check_ins) = 0, 'second coach cannot read the other coach''s thread');

-- athlete ends coaching with coach 1 → access gone, coach cannot re-activate
select pg_temp.act('a0000000-0000-0000-0000-000000000001');
update coach_athletes set status = 'ended' where coach_id = 'c0000000-0000-0000-0000-000000000001';
select pg_temp.act('c0000000-0000-0000-0000-000000000001');
update coach_athletes set status = 'active';
select pg_temp.ok((select count(*) from workouts) = 0, 'ended coach loses access');
select pg_temp.ok((select status from coach_athletes) = 'ended', 'ended coach cannot re-activate a real athlete');

-- anonymous
select pg_temp.act(null);
do $$ begin
  perform count(*) from public.workouts;
  raise exception 'FAIL: anon can read workouts';
exception when insufficient_privilege then raise notice 'ok  anon has no access'; end $$;

reset role;
\echo ALL TESTS PASSED

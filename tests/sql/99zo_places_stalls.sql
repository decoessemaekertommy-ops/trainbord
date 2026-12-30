-- Training places and lifts that stand still: only for the person and their coach.
\set ON_ERROR_STOP on
\set QUIET on
create or replace function pg_temp.act(u uuid) returns void language plpgsql as $$
begin perform set_config('role', 'authenticated', false); perform set_config('request.jwt.claim.sub', u::text, false); end $$;
create or replace function pg_temp.ok(cond boolean, label text) returns void language plpgsql as $$
begin if cond is not true then raise exception 'FAIL: %', label; end if; raise notice 'ok  %', label; end $$;
create or replace function pg_temp.fails(q text, label text) returns void language plpgsql as $$
begin begin execute q; exception when others then raise notice 'ok  %', label; return; end; raise exception 'FAIL: % (it worked)', label; end $$;
create or replace function pg_temp.touched(q text) returns bigint language plpgsql as $$
declare n bigint; begin execute q; get diagnostics n = row_count; return n; end $$;
reset role;
insert into auth.users (id, email, raw_user_meta_data) values ('60900000-0000-0000-0000-0000000000a1', 'pl1@trainbord.test', '{"first_name":"Ann"}'), ('60900000-0000-0000-0000-0000000000a2', 'pl2@trainbord.test', '{"first_name":"Bo"}');
insert into public.athletes (user_id, created_by, first_name) select p.id, p.id, p.first_name from public.profiles p where p.id::text like '60900000%' and not exists (select 1 from public.athletes a where a.user_id = p.id);
select id as ann from athletes where user_id = '60900000-0000-0000-0000-0000000000a1' \gset
select id as bo from athletes where user_id = '60900000-0000-0000-0000-0000000000a2' \gset
select pg_temp.act('60900000-0000-0000-0000-0000000000a1');
insert into training_places (athlete_id, name, gear) values (:'ann', 'Thuis', '{dumbbells,bench}');
select pg_temp.ok((select count(*) from training_places) = 1, 'a place of your own');
select pg_temp.fails(format('insert into training_places (athlete_id, name, gear) values (%L, ''X'', ''{rocket}'')', :'ann'), 'only known material');
select pg_temp.fails(format('insert into training_places (athlete_id, name) values (%L, '' '')', :'ann'), 'a place has a name');
select pg_temp.fails(format('insert into training_places (athlete_id, name) values (%L, ''X'')', :'bo'), 'no place for somebody else');
insert into training_places (athlete_id, name) select :'ann', 'P' || i from generate_series(1, 5) i;
select pg_temp.fails(format('insert into training_places (athlete_id, name) values (%L, ''Seven'')', :'ann'), 'at most six');
select pg_temp.fails(format('update training_places set athlete_id = %L', :'bo'), 'a place cannot be given away');
select pg_temp.act('60900000-0000-0000-0000-0000000000a2');
select pg_temp.ok((select count(*) from training_places) = 0, 'a stranger sees none');
select pg_temp.ok(pg_temp.touched('update training_places set name = ''x''') = 0 and pg_temp.touched('delete from training_places') = 0, 'a stranger changes none');
-- lifts: Squat stands still, Bench goes up, Row was only done twice since, Box jumps never count
reset role;
create or replace function pg_temp.did(a uuid, name text, days_ago int, kg numeric, r int, e numeric) returns void language plpgsql as $$
declare w uuid; x uuid; begin
  insert into public.workouts (athlete_id, title, kind, status, scheduled_at, started_at, ended_at, rpe) values (a, 'T', 'strength', 'completed', now() - make_interval(days => days_ago), now() - make_interval(days => days_ago), now() - make_interval(days => days_ago), e) returning id into w;
  insert into public.workout_exercises (workout_id, position, exercise_name) values (w, 0, name) returning id into x;
  insert into public.workout_sets (workout_exercise_id, workout_id, position, reps, load_kg, completed) values (x, w, 0, r, kg, true); end $$;
select pg_temp.did(:'ann', 'Squat', d, case when d = 40 then 70 else 80 end, 5, 9) from unnest(array[40, 30, 23, 16, 9, 2]) d;
select pg_temp.did(:'ann', 'Bench', d, 60 - d / 2, 5, 7) from unnest(array[30, 23, 16, 9, 2]) d;
select pg_temp.did(:'ann', 'Row', d, 50, 5, 7) from unnest(array[30, 9, 2]) d;
select pg_temp.did(:'ann', 'Box jumps', d, 10, 5, 7) from unnest(array[30, 23, 16, 9, 2]) d;
select pg_temp.act('60900000-0000-0000-0000-0000000000a1');
select pg_temp.ok((select string_agg(exercise_name || best_kg::int || 'x' || best_reps || '/' || workouts || '/' || rpe::int, ',') from stalled_lifts(array[:'ann']::uuid[])) = 'Squat80x5/4/9', 'only the lift that really stands still');
select pg_temp.act('60900000-0000-0000-0000-0000000000a2');
select pg_temp.ok((select count(*) from stalled_lifts(array[:'ann']::uuid[])) = 0, 'a stranger learns nothing');
reset role;

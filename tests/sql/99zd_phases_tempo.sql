-- Phases and tempo in a program: kept, checked, and copied with the program.
\set ON_ERROR_STOP on
\set QUIET on
create or replace function pg_temp.act(u uuid) returns void language plpgsql as $$
begin perform set_config('role', 'authenticated', false); perform set_config('request.jwt.claim.sub', u::text, false); end $$;
create or replace function pg_temp.ok(cond boolean, label text) returns void language plpgsql as $$
begin if cond is not true then raise exception 'FAIL: %', label; end if; raise notice 'ok  %', label; end $$;
create or replace function pg_temp.fails(q text, label text) returns void language plpgsql as $$
begin begin execute q; exception when others then raise notice 'ok  %', label; return; end; raise exception 'FAIL: % (it worked)', label; end $$;
reset role;
insert into auth.users (id, email, raw_user_meta_data) values ('5c600000-0000-0000-0000-0000000000a1', 'ph1@trainbord.test', '{"first_name":"Ann","role":"coach"}');
select pg_temp.act('5c600000-0000-0000-0000-0000000000a1');
insert into plans (owner_id, title, duration_weeks) values ('5c600000-0000-0000-0000-0000000000a1', 'OPT test', 12) returning id as pid \gset
insert into plan_workouts (owner_id, plan_id, title, week, day, phase) values ('5c600000-0000-0000-0000-0000000000a1', :'pid', 'Dag 1', 1, 1, 1) returning id as wid \gset
insert into plan_items (plan_workout_id, position, exercise_name, sets, reps_min, reps_max, tempo) values (:'wid', 1, 'Squat', 2, 12, 20, '4/2/1');
insert into plan_items (plan_workout_id, position, exercise_name, sets, reps_min, tempo) values (:'wid', 2, 'Jump squat', 3, 8, 'X/X/X');
select pg_temp.ok((select phase from plan_workouts where id = :'wid') = 1, 'a program day keeps its phase');
select pg_temp.ok((select count(*) from plan_items where plan_workout_id = :'wid' and tempo is not null) = 2, 'tempos 4/2/1 and X/X/X are kept');
select pg_temp.fails(format($q$update plan_workouts set phase = 6 where id = '%s'$q$, :'wid'), 'no phase 6');
select pg_temp.fails(format($q$update plan_items set tempo = 'traag' where plan_workout_id = '%s'$q$, :'wid'), 'a tempo must be like 4/2/1');
select duplicate_plan(:'pid') as cid \gset
select pg_temp.ok((select phase from plan_workouts where plan_id = :'cid') = 1, 'a copy keeps the phase');
select pg_temp.ok((select string_agg(tempo, ',' order by i.position) from plan_items i join plan_workouts w on w.id = i.plan_workout_id where w.plan_id = :'cid') = '4/2/1,X/X/X', 'and the tempo');
reset role;
insert into auth.users (id, email, raw_user_meta_data) values ('5c600000-0000-0000-0000-0000000000b1', 'ph2@trainbord.test', '{"first_name":"Bo","role":"coach"}');
select pg_temp.act('5c600000-0000-0000-0000-0000000000a1');
select pg_temp.ok((select phase from plan_phases(:'pid') where week = 1) = 1, 'the owner sees the phase per week');
select pg_temp.act('5c600000-0000-0000-0000-0000000000b1');
select pg_temp.ok((select count(*) from plan_phases(:'pid')) = 0, 'someone who cannot see the program sees no phases');
reset role;

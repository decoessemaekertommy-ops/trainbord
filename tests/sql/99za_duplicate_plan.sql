-- Duplicating a program: a coach copies their own, a colleague's shared program or a public one; the copy is private
-- and theirs. A coach of another company and a client cannot copy it.
\set ON_ERROR_STOP on
\set QUIET on
create or replace function pg_temp.act(u uuid) returns void language plpgsql as $$
begin perform set_config('role', 'authenticated', false); perform set_config('request.jwt.claim.sub', u::text, false); end $$;
create or replace function pg_temp.ok(cond boolean, label text) returns void language plpgsql as $$
begin if cond is not true then raise exception 'FAIL: %', label; end if; raise notice 'ok  %', label; end $$;
create or replace function pg_temp.fails(q text, label text) returns void language plpgsql as $$
begin begin execute q; exception when others then raise notice 'ok  %', label; return; end; raise exception 'FAIL: % (it worked)', label; end $$;
reset role;
insert into auth.users (id, email, raw_user_meta_data) values
 ('5ab00000-0000-0000-0000-0000000000a1', 'dp1@trainbord.test', '{"first_name":"Kim","role":"coach"}'),
 ('5ab00000-0000-0000-0000-0000000000a2', 'dp2@trainbord.test', '{"first_name":"Jo","role":"coach"}'),
 ('5ab00000-0000-0000-0000-0000000000b1', 'dp3@trainbord.test', '{"first_name":"Lou","role":"coach"}');
select pg_temp.act('5ab00000-0000-0000-0000-0000000000a1');
select create_coached_athlete('Kai', 'T', null) as kai \gset
select company_id as co from coach_athletes where athlete_id = :'kai' \gset
reset role;
insert into company_members (company_id, user_id, is_admin, is_coach) values (:'co', '5ab00000-0000-0000-0000-0000000000a2', false, true);
select pg_temp.act('5ab00000-0000-0000-0000-0000000000b1');
select create_coached_athlete('Ben', 'T', null) as ben \gset

-- k1 makes a two-week program with two workouts
select pg_temp.act('5ab00000-0000-0000-0000-0000000000a1');
insert into plans (id, owner_id, title, goal, kind, duration_weeks) values ('5ab0a000-0000-0000-0000-000000000001', '5ab00000-0000-0000-0000-0000000000a1', 'Base strength', 'strength', 'strength', 2);
insert into plan_workouts (id, owner_id, plan_id, title, kind, week, day, position, est_minutes) values
 ('5ab0b000-0000-0000-0000-000000000001', '5ab00000-0000-0000-0000-0000000000a1', '5ab0a000-0000-0000-0000-000000000001', 'A', 'strength', 1, 1, 0, 50),
 ('5ab0b000-0000-0000-0000-000000000002', '5ab00000-0000-0000-0000-0000000000a1', '5ab0a000-0000-0000-0000-000000000001', 'B', 'strength', 2, 1, 0, 55);
insert into plan_items (plan_workout_id, position, exercise_name, sets, reps_min, reps_max, rest_s) values
 ('5ab0b000-0000-0000-0000-000000000001', 0, 'Goblet squat', 3, 10, 10, 90),
 ('5ab0b000-0000-0000-0000-000000000001', 1, 'Push-up', 3, 8, 12, 60),
 ('5ab0b000-0000-0000-0000-000000000002', 0, 'Deadlift', 4, 5, 5, 120);

select duplicate_plan('5ab0a000-0000-0000-0000-000000000001') as c1 \gset
select pg_temp.ok((select title from plans where id = :'c1') = 'Base strength (copy)', 'the copy is named after the original');
select pg_temp.ok((select owner_id from plans where id = :'c1') = '5ab00000-0000-0000-0000-0000000000a1', 'the copy is the coach''s own');
select pg_temp.ok((select count(*) from plan_workouts where plan_id = :'c1') = 2, 'every workout is copied');
select pg_temp.ok((select count(*) from plan_items i join plan_workouts w on w.id = i.plan_workout_id where w.plan_id = :'c1') = 3, 'every exercise is copied');
select pg_temp.ok((select sum(rest_s) from plan_items i join plan_workouts w on w.id = i.plan_workout_id where w.plan_id = :'c1') = 270, 'the exercise details come along');
select pg_temp.ok((select week from plan_workouts where plan_id = :'c1' and title = 'B') = 2, 'workouts keep their week');
select pg_temp.ok((select count(*) from plan_workouts where plan_id = '5ab0a000-0000-0000-0000-000000000001') = 2, 'the original is unchanged');
select duplicate_plan('5ab0a000-0000-0000-0000-000000000001', 'Base strength v2') as c2 \gset
select pg_temp.ok((select title from plans where id = :'c2') = 'Base strength v2', 'a new name can be given');

-- a colleague cannot copy it while it is private, but can once it is shared with the company
select pg_temp.act('5ab00000-0000-0000-0000-0000000000a2');
select pg_temp.fails($q$select duplicate_plan('5ab0a000-0000-0000-0000-000000000001')$q$, 'a colleague cannot copy a private program');
select pg_temp.act('5ab00000-0000-0000-0000-0000000000a1');
update plans set company_id = :'co' where id = '5ab0a000-0000-0000-0000-000000000001';
select pg_temp.act('5ab00000-0000-0000-0000-0000000000a2');
select duplicate_plan('5ab0a000-0000-0000-0000-000000000001') as c3 \gset
select pg_temp.ok((select owner_id from plans where id = :'c3') = '5ab00000-0000-0000-0000-0000000000a2', 'a colleague''s copy of a shared program is their own');
select pg_temp.ok((select company_id is null and not is_public from plans where id = :'c3'), 'the copy is private until shared');
select pg_temp.ok((select count(*) from plan_items i join plan_workouts w on w.id = i.plan_workout_id where w.plan_id = :'c3') = 3, 'the colleague''s copy has every exercise');

-- a coach of another company cannot, even with the id
select pg_temp.act('5ab00000-0000-0000-0000-0000000000b1');
select pg_temp.fails($q$select duplicate_plan('5ab0a000-0000-0000-0000-000000000001')$q$, 'a coach of another company cannot copy it');
select pg_temp.ok((select count(*) from plans where owner_id = '5ab00000-0000-0000-0000-0000000000b1') = 0, 'and nothing was made for them');

-- signed out: no
reset role;
select set_config('role', 'anon', false);
select pg_temp.fails($q$select duplicate_plan('5ab0a000-0000-0000-0000-000000000001')$q$, 'not signed in, no copy');
reset role;

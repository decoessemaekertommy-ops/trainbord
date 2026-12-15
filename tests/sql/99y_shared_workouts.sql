-- Saved workouts: my own and my team's. A workout stays the maker's own until shared with a company they coach in;
-- colleague coaches there read it (and its exercises) and can plan it; only the maker edits or deletes it.
\set ON_ERROR_STOP on
\set QUIET on
create or replace function pg_temp.act(u uuid) returns void language plpgsql as $$
begin perform set_config('role', 'authenticated', false); perform set_config('request.jwt.claim.sub', u::text, false); end $$;
create or replace function pg_temp.ok(cond boolean, label text) returns void language plpgsql as $$
begin if cond is not true then raise exception 'FAIL: %', label; end if; raise notice 'ok  %', label; end $$;
create or replace function pg_temp.fails(q text, label text) returns void language plpgsql as $$
begin begin execute q; exception when others then raise notice 'ok  %', label; return; end; raise exception 'FAIL: % (it worked)', label; end $$;
reset role;
-- k1, k2: coaches of the same company; k3: a coach of another company
insert into auth.users (id, email, raw_user_meta_data) values
 ('5a900000-0000-0000-0000-0000000000a1', 'sw1@trainbord.test', '{"first_name":"Kim","last_name":"Peeters","role":"coach"}'),
 ('5a900000-0000-0000-0000-0000000000a2', 'sw2@trainbord.test', '{"first_name":"Jo","role":"coach"}'),
 ('5a900000-0000-0000-0000-0000000000b1', 'sw3@trainbord.test', '{"first_name":"Lou","role":"coach"}');
select pg_temp.act('5a900000-0000-0000-0000-0000000000a1');
select create_coached_athlete('Kai', 'T', null) as kai \gset
select company_id as co from coach_athletes where athlete_id = :'kai' \gset
reset role;
insert into company_members (company_id, user_id, is_admin, is_coach) values (:'co', '5a900000-0000-0000-0000-0000000000a2', false, true);
select pg_temp.act('5a900000-0000-0000-0000-0000000000b1');
select create_coached_athlete('Ben', 'T', null) as ben \gset
select company_id as co_b from coach_athletes where athlete_id = :'ben' \gset

-- k1 saves two generator workouts and one built by hand
select pg_temp.act('5a900000-0000-0000-0000-0000000000a1');
insert into plan_workouts (id, owner_id, plan_id, title, kind, est_minutes) values
 ('5a90a000-0000-0000-0000-000000000001', '5a900000-0000-0000-0000-0000000000a1', null, 'Full body 60', 'strength', 60),
 ('5a90a000-0000-0000-0000-000000000002', '5a900000-0000-0000-0000-0000000000a1', null, 'Private one', 'strength', 45);
insert into plan_items (plan_workout_id, position, exercise_name, sets, reps_min, reps_max) values
 ('5a90a000-0000-0000-0000-000000000001', 0, 'Goblet squat', 3, 10, 10);
insert into own_workouts (id, title, kind, minutes, data) values ('5a90b000-0000-0000-0000-000000000001', 'Duo circuit', 'duo', 40, '{"blocks":[{"items":[]},{"items":[]}]}');
select pg_temp.ok((select count(*) from saved_workouts()) = 3, 'the maker sees their three saved workouts');
select pg_temp.ok((select items from saved_workouts() where id = '5a90b000-0000-0000-0000-000000000001') = 2, 'a built workout counts its blocks');

-- not shared yet: a colleague sees nothing
select pg_temp.act('5a900000-0000-0000-0000-0000000000a2');
select pg_temp.ok((select count(*) from saved_workouts()) = 0, 'unshared workouts stay private, also for a colleague');
select pg_temp.ok((select count(*) from plan_workouts where id = '5a90a000-0000-0000-0000-000000000001') = 0, 'a colleague cannot read an unshared workout by its id');

-- k1 shares one generator workout and the built one with the company
select pg_temp.act('5a900000-0000-0000-0000-0000000000a1');
update plan_workouts set company_id = :'co' where id = '5a90a000-0000-0000-0000-000000000001';
update own_workouts set company_id = :'co' where id = '5a90b000-0000-0000-0000-000000000001';
select pg_temp.fails(format($q$update plan_workouts set company_id = %L where id = '5a90a000-0000-0000-0000-000000000002'$q$, :'co_b'), 'sharing with a company you do not coach in is refused');

select pg_temp.act('5a900000-0000-0000-0000-0000000000a2');
select pg_temp.ok((select count(*) from saved_workouts() where not mine) = 2, 'a colleague sees the two shared workouts');
select pg_temp.ok((select owner_name from saved_workouts() where id = '5a90a000-0000-0000-0000-000000000001') = 'Kim Peeters', 'with the name of who made it');
select pg_temp.ok((select count(*) from plan_items where plan_workout_id = '5a90a000-0000-0000-0000-000000000001') = 1, 'and its exercises, to plan it');
select pg_temp.ok((select count(*) from own_workouts where id = '5a90b000-0000-0000-0000-000000000001') = 1, 'and the built workout');
update plan_workouts set title = 'Hacked' where id = '5a90a000-0000-0000-0000-000000000001';
delete from own_workouts where id = '5a90b000-0000-0000-0000-000000000001';
select pg_temp.fails($q$insert into plan_items (plan_workout_id, position, exercise_name) values ('5a90a000-0000-0000-0000-000000000001', 1, 'x')$q$, 'a colleague cannot add exercises');
select pg_temp.fails($q$insert into own_workouts (owner_id, title, data) values ('5a900000-0000-0000-0000-0000000000a1', 'fake', '{}')$q$, 'nobody saves a workout in someone else''s name');
reset role;
select pg_temp.ok((select title from plan_workouts where id = '5a90a000-0000-0000-0000-000000000001') = 'Full body 60', 'only the maker edits');
select pg_temp.ok((select count(*) from own_workouts where id = '5a90b000-0000-0000-0000-000000000001') = 1, 'only the maker deletes');

-- a coach of another company sees none of it
select pg_temp.act('5a900000-0000-0000-0000-0000000000b1');
select pg_temp.ok((select count(*) from saved_workouts()) = 0, 'another company sees no saved workouts');
select pg_temp.ok((select count(*) from plan_workouts where company_id = :'co') + (select count(*) from own_workouts where company_id = :'co') = 0, 'not by reading the tables either');

-- a program's workout cannot be shared on its own (it goes with the program)
select pg_temp.act('5a900000-0000-0000-0000-0000000000a1');
insert into plans (id, title) values ('5a90c000-0000-0000-0000-000000000001', 'P');
insert into plan_workouts (id, owner_id, plan_id, title, week) values ('5a90a000-0000-0000-0000-000000000003', '5a900000-0000-0000-0000-0000000000a1', '5a90c000-0000-0000-0000-000000000001', 'W1', 1);
select pg_temp.fails(format($q$update plan_workouts set company_id = %L where id = '5a90a000-0000-0000-0000-000000000003'$q$, :'co'), 'a workout inside a program is shared with its program, not alone');
select pg_temp.ok((select count(*) from saved_workouts() where id = '5a90a000-0000-0000-0000-000000000003') = 0, 'program workouts are not in the saved list');

-- a session planned straight from the generator is not a saved workout
select pg_temp.act('5a900000-0000-0000-0000-0000000000a1');
insert into plan_workouts (owner_id, plan_id, title, saved) values ('5a900000-0000-0000-0000-0000000000a1', null, 'Planned only', false);
select pg_temp.ok((select count(*) from saved_workouts() where title = 'Planned only') = 0, 'a session planned from the generator is not listed as saved');

-- leaving the company: what was shared is no longer readable for the one who left
reset role;
update company_members set status = 'inactive' where user_id = '5a900000-0000-0000-0000-0000000000a2' and company_id = :'co';
select pg_temp.act('5a900000-0000-0000-0000-0000000000a2');
select pg_temp.ok((select count(*) from saved_workouts()) = 0, 'a coach who left no longer sees the team''s workouts');
reset role;

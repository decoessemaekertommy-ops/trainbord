-- Programs shared with a company; exercises of colleagues.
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
 ('7ed00000-0000-0000-0000-0000000000a1', 'spa1@trainbord.test', '{"first_name":"Anke","role":"coach"}'),
 ('7ed00000-0000-0000-0000-0000000000a2', 'spa2@trainbord.test', '{"first_name":"Arne","role":"coach"}'),
 ('7ed00000-0000-0000-0000-0000000000b1', 'spb1@trainbord.test', '{"first_name":"Bea","role":"coach"}'),
 ('7ed00000-0000-0000-0000-0000000000c1', 'spc1@trainbord.test', '{"first_name":"Cleo","role":"athlete"}');
select private.ensure_coach_company('7ed00000-0000-0000-0000-0000000000a1') as co_a \gset
select private.ensure_coach_company('7ed00000-0000-0000-0000-0000000000b1') as co_b \gset
insert into company_members (company_id, user_id, is_admin, is_coach, coach_code) values (:'co_a', '7ed00000-0000-0000-0000-0000000000a2', false, true, 'ARNETEST-SP12');
select coach_code as code_a2 from company_members where user_id = '7ed00000-0000-0000-0000-0000000000a2' \gset
select pg_temp.act('7ed00000-0000-0000-0000-0000000000c1');
-- Cleo becomes a client of A through Arne's code
select redeem_code(:'code_a2') \gset
reset role;
select id as cleo from athletes where user_id = '7ed00000-0000-0000-0000-0000000000c1' \gset

-- Anke makes a program with her own exercise
select pg_temp.act('7ed00000-0000-0000-0000-0000000000a1');
insert into exercises (owner_id, name, slug) values (auth.uid(), 'Anke sled push', 'anke-sled-push-sp') returning id as ex \gset
insert into plans (owner_id, title, kind) values (auth.uid(), 'Anke kracht', 'strength') returning id as plan \gset
insert into plan_workouts (owner_id, plan_id, title, week, day, kind, position) values (auth.uid(), :'plan', 'Dag 1', 1, 1, 'strength', 0) returning id as pw \gset
insert into plan_items (plan_workout_id, exercise_id, exercise_name, position) values (:'pw', :'ex', 'Anke sled push', 0);

-- not shared yet: Arne does not see it and cannot give it to Cleo
select pg_temp.act('7ed00000-0000-0000-0000-0000000000a2');
select pg_temp.ok((select count(*) from plans where id = :'plan') = 0, 'a program is the coach''s own until shared');
select pg_temp.fails(format($q$insert into plan_assignments (plan_id, athlete_id, start_date, assigned_by) values (%L, %L, current_date, auth.uid())$q$, :'plan', :'cleo'), 'a colleague cannot give an unshared program');
select pg_temp.ok((select count(*) from exercises where id = :'ex') = 1, 'but the exercises of a colleague are readable');

-- Anke cannot share it with B (she does not coach there); Arne cannot share Anke's program
select pg_temp.act('7ed00000-0000-0000-0000-0000000000a1');
select pg_temp.fails(format($q$update plans set company_id = %L where id = %L$q$, :'co_b', :'plan'), 'sharing with a company you do not coach in is refused');
update plans set company_id = :'co_a' where id = :'plan';
select pg_temp.act('7ed00000-0000-0000-0000-0000000000a2');
update plans set title = 'Overgenomen' where id = :'plan';
reset role;
select pg_temp.ok((select title from plans where id = :'plan') = 'Anke kracht', 'only the owner edits a shared program');

-- shared: Arne sees it, its sessions and exercise, and gives it to Cleo
select pg_temp.act('7ed00000-0000-0000-0000-0000000000a2');
select pg_temp.ok((select count(*) from plans where id = :'plan') = 1, 'a colleague sees the shared program');
select pg_temp.ok((select count(*) from plan_workouts where plan_id = :'plan') = 1 and (select count(*) from plan_items where plan_workout_id = :'pw') = 1, 'with its sessions and exercises');
insert into plan_assignments (plan_id, athlete_id, start_date, assigned_by) values (:'plan', :'cleo', current_date, auth.uid());
select pg_temp.ok(true, 'and gives it to a client of the company');

-- Cleo sees the program and Anke's exercise in it, though Anke is not her coach
select pg_temp.act('7ed00000-0000-0000-0000-0000000000c1');
select pg_temp.ok((select count(*) from plans where id = :'plan') = 1, 'the client sees the program');
select pg_temp.ok((select count(*) from exercises where id = :'ex') = 1, 'and the exercise of a coach of the company');

-- B sees nothing of it
select pg_temp.act('7ed00000-0000-0000-0000-0000000000b1');
select pg_temp.ok((select count(*) from plans where id = :'plan') = 0, 'another company does not see the shared program');
select pg_temp.ok((select count(*) from exercises where id = :'ex') = 0, 'nor the exercise');
select pg_temp.fails(format($q$insert into plan_assignments (plan_id, athlete_id, start_date, assigned_by) values (%L, %L, current_date, auth.uid())$q$, :'plan', :'cleo'), 'nor give it');

-- unsharing: Arne no longer sees it, Cleo keeps following it
select pg_temp.act('7ed00000-0000-0000-0000-0000000000a1');
update plans set company_id = null where id = :'plan';
select pg_temp.act('7ed00000-0000-0000-0000-0000000000a2');
select pg_temp.ok((select count(*) from plans where id = :'plan') = 1, 'after unsharing, a colleague still sees it through the client who follows it');
select pg_temp.act('7ed00000-0000-0000-0000-0000000000c1');
select pg_temp.ok((select count(*) from plans where id = :'plan') = 1, 'the client keeps the program');
reset role;
select set_config('request.jwt.claim.sub', '', false) \gset

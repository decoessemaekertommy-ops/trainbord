-- An evaluation of a program: only your own, once per part, and it cannot be changed.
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
insert into auth.users (id, email, raw_user_meta_data) values
 ('60700000-0000-0000-0000-0000000000a2', 'ev2@trainbord.test', '{"first_name":"Ann"}'), ('60700000-0000-0000-0000-0000000000a3', 'ev3@trainbord.test', '{"first_name":"Bob"}');
update public.profiles set birth_date = '1990-01-01' where id::text like '60700000%';
insert into public.athletes (user_id, created_by, first_name) select p.id, p.id, p.first_name from public.profiles p where p.id::text like '60700000%' and not exists (select 1 from public.athletes a where a.user_id = p.id);
select id as ann from public.athletes where user_id = '60700000-0000-0000-0000-0000000000a2' \gset
select id as bob from public.athletes where user_id = '60700000-0000-0000-0000-0000000000a3' \gset
select pg_temp.act('60700000-0000-0000-0000-0000000000a2');
insert into health_screenings (athlete_id, answers) values (:'ann', '{"heart":false}');
insert into plans (owner_id, title, kind) values ('60700000-0000-0000-0000-0000000000a2', 'Own', 'strength') returning id as pl \gset
insert into plan_assignments (plan_id, athlete_id, start_date) values (:'pl', :'ann', current_date) returning id as asg \gset
\set ev 'insert into program_evaluations (assignment_id, athlete_id, week, feel) values (%L, %L, %s, %L)'
select pg_temp.ok(pg_temp.touched(format(:'ev', :'asg', :'ann', 4, 'good')) = 1, 'your own evaluation is saved');
select pg_temp.fails(format(:'ev', :'asg', :'ann', 4, 'hard'), 'once per part');
select pg_temp.fails(format(:'ev', :'asg', :'ann', 8, 'super'), 'only the three answers');
select pg_temp.fails('update program_evaluations set feel = ''hard''', 'not changed afterwards');
select pg_temp.act('60700000-0000-0000-0000-0000000000a3');
select pg_temp.ok((select count(*) from program_evaluations) = 0, 'somebody else sees nothing');
select pg_temp.fails(format(:'ev', :'asg', :'ann', 8, 'good'), 'not for somebody else');
select pg_temp.fails(format(:'ev', :'asg', :'bob', 8, 'good'), 'not on the program of somebody else');
reset role;

-- Training maxes: one read policy, and only the athlete and their coach can write.
\set ON_ERROR_STOP on
\set QUIET on
create or replace function pg_temp.act(u uuid) returns void language plpgsql as $$
begin perform set_config('role', 'authenticated', false); perform set_config('request.jwt.claim.sub', u::text, false); end $$;
create or replace function pg_temp.ok(cond boolean, label text) returns void language plpgsql as $$
begin if cond is not true then raise exception 'FAIL: %', label; end if; raise notice 'ok  %', label; end $$;
create or replace function pg_temp.fails(q text, label text) returns void language plpgsql as $$
begin begin execute q; exception when others then raise notice 'ok  %', label; return; end; raise exception 'FAIL: % (it worked)', label; end $$;
reset role;
insert into auth.users (id, email, raw_user_meta_data) values ('5c700000-0000-0000-0000-0000000000a1', 'tm1@trainbord.test', '{"first_name":"Ann","role":"athlete"}'), ('5c700000-0000-0000-0000-0000000000b1', 'tm2@trainbord.test', '{"first_name":"Bo","role":"athlete"}');
select id as aid from athletes where user_id = '5c700000-0000-0000-0000-0000000000a1' \gset
select pg_temp.ok((select count(*) from pg_policies where tablename = 'training_maxes' and cmd in ('SELECT', 'ALL')) = 1, 'one read policy');
select pg_temp.act('5c700000-0000-0000-0000-0000000000a1');
insert into training_maxes (athlete_id, exercise_name, kg) values (:'aid', 'Back squat', 100);
update training_maxes set kg = 105 where athlete_id = :'aid';
select pg_temp.ok((select kg from training_maxes where athlete_id = :'aid') = 105, 'an athlete adds and changes their own');
select pg_temp.act('5c700000-0000-0000-0000-0000000000b1');
select pg_temp.ok((select count(*) from training_maxes where athlete_id = :'aid') = 0, 'a stranger reads nothing');
select pg_temp.fails(format($q$insert into training_maxes (athlete_id, exercise_name, kg) values ('%s', 'Deadlift', 1)$q$, :'aid'), 'a stranger adds nothing');
update training_maxes set kg = 1 where athlete_id = :'aid';
delete from training_maxes where athlete_id = :'aid';
select pg_temp.act('5c700000-0000-0000-0000-0000000000a1');
select pg_temp.ok((select kg from training_maxes where athlete_id = :'aid') = 105, 'a stranger changes and deletes nothing');
delete from training_maxes where athlete_id = :'aid';
select pg_temp.ok((select count(*) from training_maxes where athlete_id = :'aid') = 0, 'an athlete deletes their own');
reset role;

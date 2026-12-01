-- Own workouts: only the owner sees and changes them.
\set ON_ERROR_STOP on
\set QUIET on
create or replace function pg_temp.act(u uuid) returns void language plpgsql as $$
begin perform set_config('role', 'authenticated', false); perform set_config('request.jwt.claim.sub', u::text, false); end $$;
create or replace function pg_temp.ok(cond boolean, label text) returns void language plpgsql as $$
begin if cond is not true then raise exception 'FAIL: %', label; end if; raise notice 'ok  %', label; end $$;
reset role;
insert into auth.users (id, email, raw_user_meta_data) values
 ('cb000000-0000-0000-0000-000000000001', 'cb1@trainbord.test', '{"first_name":"Jo","role":"coach"}'),
 ('cb000000-0000-0000-0000-000000000002', 'cb2@trainbord.test', '{"first_name":"Eva","role":"coach"}');
select pg_temp.act('cb000000-0000-0000-0000-000000000001');
insert into own_workouts (title, kind, minutes, data) values ('Full body', 'pt', 40, '{"blocks":[]}');
select pg_temp.ok((select count(*) from own_workouts) = 1, 'owner saves and reads');
update own_workouts set title = 'Full body dinsdag';
select pg_temp.ok((select updated_at >= created_at from own_workouts), 'owner updates');
do $$ begin
  insert into own_workouts (title, kind, data) values ('x', 'yoga', '{}');
  raise exception 'FAIL: unknown kind accepted';
exception when check_violation then raise notice 'ok  only pt, duo or groep'; end $$;
select pg_temp.act('cb000000-0000-0000-0000-000000000002');
select pg_temp.ok((select count(*) from own_workouts) = 0, 'others see nothing');
update own_workouts set title = 'hack';
delete from own_workouts;
reset role;
select pg_temp.ok((select title from own_workouts where owner_id = 'cb000000-0000-0000-0000-000000000001') = 'Full body dinsdag', 'others cannot change or delete');

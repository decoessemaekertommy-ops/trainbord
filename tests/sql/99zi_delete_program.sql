-- Deleting a program: only your own, never the catalogue, and what a client did stays.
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
 ('5e500000-0000-0000-0000-0000000000a1', 'dp1@trainbord.test', '{"first_name":"Coa","role":"coach"}'),
 ('5e500000-0000-0000-0000-0000000000b1', 'dp2@trainbord.test', '{"first_name":"Oth","role":"coach"}');
select pg_temp.act('5e500000-0000-0000-0000-0000000000a1');
select create_coached_athlete('Sam', 'T', null) as aid \gset
insert into plans (owner_id, title, kind) values ('5e500000-0000-0000-0000-0000000000a1', 'Never used', 'strength') returning id as p1 \gset
insert into plans (owner_id, title, kind) values ('5e500000-0000-0000-0000-0000000000a1', 'Used', 'strength') returning id as p2 \gset
insert into plans (owner_id, title, kind) values ('5e500000-0000-0000-0000-0000000000a1', 'Public', 'strength') returning id as p3 \gset
insert into plan_workouts (plan_id, title, week, day, kind) values (:'p2', 'Day A', 1, 1, 'strength');
insert into plan_assignments (plan_id, athlete_id, start_date) values (:'p2', :'aid', current_date) returning id as asg \gset
reset role;
alter table public.plans disable trigger guard_public;
update public.plans set is_public = true where id = :'p3';
alter table public.plans enable trigger guard_public;
select pg_temp.act('5e500000-0000-0000-0000-0000000000b1');
select pg_temp.fails(format('select delete_own_program(%L)', :'p1'), 'somebody else''s program is refused');
select pg_temp.act('5e500000-0000-0000-0000-0000000000a1');
select pg_temp.ok(delete_own_program(:'p1') = 'deleted', 'a program nobody used is gone');
select pg_temp.ok(not exists (select 1 from plans where id = :'p1'), 'really gone');
select pg_temp.ok(delete_own_program(:'p2') = 'put_away', 'a program a client followed is put away');
select pg_temp.ok((select status from plan_assignments where id = :'asg') = 'cancelled' and (select archived_at is not null from plans where id = :'p2'), 'it stops for the client and leaves the list, the link stays');
select pg_temp.fails(format('select delete_own_program(%L)', :'p3'), 'a program of the catalogue is refused');
reset role;

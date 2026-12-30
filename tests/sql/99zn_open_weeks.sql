-- During the test every week is open for who is signed in; somebody else's things stay closed.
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
 ('60800000-0000-0000-0000-0000000000a1', 'ow1@trainbord.test', '{"first_name":"Eva"}'), ('60800000-0000-0000-0000-0000000000a2', 'ow2@trainbord.test', '{"first_name":"Ann"}'), ('60800000-0000-0000-0000-0000000000a3', 'ow3@trainbord.test', '{"first_name":"Bob"}');
update public.profiles set birth_date = '1990-01-01' where id::text like '60800000%';
insert into public.athletes (user_id, created_by, first_name) select p.id, p.id, p.first_name from public.profiles p where p.id::text like '60800000%' and not exists (select 1 from public.athletes a where a.user_id = p.id);
insert into public.plans (owner_id, title, kind, is_public) values ('60800000-0000-0000-0000-0000000000a1', 'Open', 'strength', true) returning id as pub \gset
insert into public.plans (owner_id, title, kind, is_public) values ('60800000-0000-0000-0000-0000000000a1', 'Closed', 'strength', false) returning id as priv \gset
insert into public.plan_workouts (plan_id, owner_id, week, day, title, kind) select p, '60800000-0000-0000-0000-0000000000a1', w, 1, 'A', 'strength' from unnest(array[:'pub', :'priv']::uuid[]) p, generate_series(1, 4) w;
select pg_temp.act('60800000-0000-0000-0000-0000000000a2');
select pg_temp.ok((select count(*) from plan_workouts where plan_id = :'pub') = case when now() < '2027-03-01 00:00 Europe/Brussels' then 4 else 1 end, 'all weeks of a public program until the end of February 2027');
select pg_temp.ok((select count(*) from plan_workouts where plan_id = :'priv') = 0, 'a private program of somebody else stays closed');
select pg_temp.fails('update profiles set premium_until = now() + interval ''1 year'' where id = ''60800000-0000-0000-0000-0000000000a2''', 'nobody gives themselves Premium');
reset role;

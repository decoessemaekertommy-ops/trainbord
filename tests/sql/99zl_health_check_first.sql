-- Without a coach a program starts only after the health check.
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
 ('60600000-0000-0000-0000-0000000000a1', 'hc1@trainbord.test', '{"first_name":"Coa","role":"coach"}'),
 ('60600000-0000-0000-0000-0000000000a2', 'hc2@trainbord.test', '{"first_name":"Ann"}'),
 ('60600000-0000-0000-0000-0000000000a3', 'hc3@trainbord.test', '{"first_name":"Bob"}');
update public.profiles set birth_date = '1990-01-01' where id::text like '60600000%';
insert into public.athletes (user_id, created_by, first_name) select p.id, p.id, p.first_name from public.profiles p where p.id::text like '60600000%' and p.id::text not like '%a1'
  and not exists (select 1 from public.athletes a where a.user_id = p.id);
select id as ann from public.athletes where user_id = '60600000-0000-0000-0000-0000000000a2' \gset
select id as bob from public.athletes where user_id = '60600000-0000-0000-0000-0000000000a3' \gset
select private.ensure_coach_company('60600000-0000-0000-0000-0000000000a1') as co \gset
insert into public.coach_athletes (coach_id, athlete_id, company_id, status) values ('60600000-0000-0000-0000-0000000000a1', :'bob', :'co', 'active');

select pg_temp.act('60600000-0000-0000-0000-0000000000a2');
insert into plans (owner_id, title, kind) values ('60600000-0000-0000-0000-0000000000a2', 'Own', 'strength') returning id as pl \gset
\set go 'insert into plan_assignments (plan_id, athlete_id, start_date) values (%L, %L, current_date)'
select pg_temp.fails(format(:'go', :'pl', :'ann'), 'no health check: no start');
insert into health_screenings (athlete_id, answers) values (:'ann', '{"heart":true}');
select pg_temp.fails(format(:'go', :'pl', :'ann'), 'a yes without the doctor: no start');
update health_screenings set doctor_ok = true where athlete_id = :'ann';
select pg_temp.ok(pg_temp.touched(format(:'go', :'pl', :'ann')) = 1, 'with the doctor''s OK it starts');
select pg_temp.act('60600000-0000-0000-0000-0000000000a3');
insert into plans (owner_id, title, kind) values ('60600000-0000-0000-0000-0000000000a3', 'Own', 'strength') returning id as pb \gset
select pg_temp.ok(pg_temp.touched(format(:'go', :'pb', :'bob')) = 1, 'with a coach nothing changes');
select pg_temp.act('60600000-0000-0000-0000-0000000000a1');
insert into plans (owner_id, title, kind) values ('60600000-0000-0000-0000-0000000000a1', 'From the coach', 'strength') returning id as pc \gset
select pg_temp.ok(pg_temp.touched(format(:'go', :'pc', :'bob')) = 1, 'and the coach assigns as before');
reset role;

-- Daily recovery check: the athlete's own, readable by their coach, not by others.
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
-- reuses the coach and athletes of 98_classes.sql: coach 1 coaches Noor and Lars, coach 2 coaches Mia
reset role;
select a.id as noor from athletes a where a.user_id = 'c1a55001-0000-0000-0000-000000000011' \gset
select pg_temp.act('c1a55001-0000-0000-0000-000000000011');
insert into readiness (athlete_id, day, sleep_hours, sleep_quality, energy, soreness) values (:'noor', current_date, 7.5, 4, 4, 2);
select pg_temp.ok((select count(*) from readiness) = 1, 'athlete saves how they feel today');
select pg_temp.fails(format($$insert into readiness (athlete_id, day) values (%L, current_date)$$, :'noor'), 'once per day');
select pg_temp.act('c1a55001-0000-0000-0000-000000000001');
select pg_temp.ok((select count(*) from readiness) = 1, 'their coach can read it');
select pg_temp.fails(format($$insert into readiness (athlete_id, day) values (%L, current_date - 1)$$, :'noor'), 'the coach cannot fill it in for them');
select pg_temp.act('c1a55001-0000-0000-0000-000000000012');
select pg_temp.ok((select count(*) from readiness) = 0, 'another athlete cannot');
select pg_temp.act('c1a55001-0000-0000-0000-000000000002');
select pg_temp.ok((select count(*) from readiness) = 0, 'nor another coach');
select pg_temp.act('c1a55001-0000-0000-0000-000000000011');
select pg_temp.fails($$update readiness set sleep_hours = 30$$, 'sleep hours stay realistic');
reset role;

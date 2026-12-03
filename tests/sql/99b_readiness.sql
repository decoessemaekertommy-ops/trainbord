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

-- privacy: consent is stamped with the real time, and the export holds your own rows only
select pg_temp.act('c1a55001-0000-0000-0000-000000000011');
update profiles set privacy_version = '2026-12', privacy_accepted_at = '2000-01-01', health_consent_at = '2000-01-01' where id = 'c1a55001-0000-0000-0000-000000000011';
select pg_temp.ok((select privacy_accepted_at > now() - interval '1 minute' and health_consent_at > now() - interval '1 minute' from profiles where id = 'c1a55001-0000-0000-0000-000000000011'), 'consent cannot be backdated');
select pg_temp.ok((export_my_data() -> 'readiness' -> 0 ->> 'sleep_hours')::numeric = 7.5, 'the export holds my recovery check');
select pg_temp.ok((export_my_data() ->> 'account')::jsonb ->> 'email' = 'ab1@trainbord.test', 'and my account');
select pg_temp.act('c1a55001-0000-0000-0000-000000000012');
select pg_temp.ok(export_my_data() -> 'readiness' is null, 'another athlete''s export does not hold it');
reset role;

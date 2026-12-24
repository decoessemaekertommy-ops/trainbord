-- Health screening: the athlete's own, read by their coach, not by others; a yes is worked out by the database.
-- A coach may fill it in with the client (99zf), only with the client's agreement.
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
select a.id as noor from athletes a where a.user_id = 'c1a55001-0000-0000-0000-000000000011' \gset
select pg_temp.act('c1a55001-0000-0000-0000-000000000011');
insert into health_screenings (athlete_id, answers, any_yes) values (:'noor', '{"heart": false, "chest": true}', false);
select pg_temp.ok((select any_yes from health_screenings), 'a yes is found, whatever the app sends');
select pg_temp.fails(format($$update health_screenings set answers = '{"heart": "maybe"}' where athlete_id = %L$$, :'noor'), 'answers are yes or no');
update health_screenings set doctor_ok = true;
select pg_temp.ok((select doctor_ok from health_screenings), 'the athlete records their doctor''s OK');
update health_screenings set answers = '{"heart": false, "chest": false}';
select pg_temp.ok((select not any_yes and not doctor_ok from health_screenings), 'all no: nothing to clear');
select pg_temp.act('c1a55001-0000-0000-0000-000000000001');
select pg_temp.ok((select count(*) from health_screenings) = 1, 'their coach reads it');
select pg_temp.fails($$update health_screenings set note = 'changed by coach'$$, 'the coach cannot change it without the client''s agreement');
select pg_temp.act('c1a55001-0000-0000-0000-000000000012');
select pg_temp.ok((select count(*) from health_screenings) = 0, 'another athlete cannot');
select pg_temp.act('c1a55001-0000-0000-0000-000000000002');
select pg_temp.ok((select count(*) from health_screenings) = 0, 'nor another coach');
reset role;
select pg_temp.ok((select note = '' and entered_by = 'self' from health_screenings), 'the athlete''s answers stay theirs');
select pg_temp.act('c1a55001-0000-0000-0000-000000000011');
select pg_temp.ok((export_my_data() -> 'health_screenings' -> 0 ->> 'athlete_id') = :'noor', 'it is in the athlete''s data export');
reset role;

-- Session passes: credits follow bookings and finished sessions; only the coach manages them; the athlete reads theirs.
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
select a.id as mia from athletes a where a.user_id = 'c1a55001-0000-0000-0000-000000000013' \gset
select pg_temp.act('c1a55001-0000-0000-0000-000000000001');
insert into session_passes (athlete_id, kind, total, used) values (:'noor', 'pt', 2, 5) returning id as pt \gset
insert into session_passes (athlete_id, kind, total) values (:'noor', 'group', 1) returning id as grp \gset
select pg_temp.ok((select used = 0 from session_passes where id = :'pt'), 'a new pass starts unused');
select pg_temp.fails(format($$insert into session_passes (athlete_id, kind, total) values (%L, 'pt', 5)$$, :'mia'), 'not for another coach''s athlete');
select pg_temp.fails(format($$update session_passes set used = 1 where id = %L$$, :'pt'), 'credits are not changed by hand');

-- a PT session done takes a credit, set back gives it back
insert into workouts (athlete_id, coach_id, title, format, scheduled_at) values (:'noor', 'c1a55001-0000-0000-0000-000000000001', 'PT 1', 'pt', now()) returning id as w1 \gset
select pg_temp.ok((select used = 0 from session_passes where id = :'pt'), 'a planned session uses nothing');
update workouts set status = 'completed', started_at = now() - interval '1 hour', ended_at = now() where id = :'w1';
select pg_temp.ok((select used = 1 from session_passes where id = :'pt'), 'a finished PT session uses a credit');
update workouts set status = 'completed', notes = 'again' where id = :'w1';
select pg_temp.ok((select used = 1 from session_passes where id = :'pt'), 'once');
update workouts set status = 'planned' where id = :'w1';
select pg_temp.ok((select used = 0 from session_passes where id = :'pt'), 'set back: the credit comes back');
update workouts set status = 'completed' where id = :'w1';
delete from workouts where id = :'w1';
select pg_temp.ok((select used = 0 from session_passes where id = :'pt'), 'deleted: the credit comes back');

-- by hand: a no-show
select use_pass_credit(:'pt', 'No-show 10/12');
select pg_temp.ok((select used = 1 from session_passes where id = :'pt'), 'the coach uses one by hand');
select return_pass_credit((select id from pass_uses where note = 'No-show 10/12'));
select pg_temp.ok((select used = 0 from session_passes where id = :'pt'), 'and gives it back');

-- a group class: booking takes a group credit, cancelling gives it back; no credit left: booking still works
insert into group_classes (format, title, starts_at, ends_at, capacity) values ('group', 'Bootcamp', now() + interval '2 days', now() + interval '2 days 1 hour', 10) returning id as cls \gset
select pg_temp.act('c1a55001-0000-0000-0000-000000000011');
select book_class(:'cls');
select pg_temp.ok((select used = 1 from session_passes where id = :'grp'), 'booking a class uses a group credit');
select pg_temp.ok((select used = 0 from session_passes where id = :'pt'), 'not a PT credit');
select pg_temp.ok((select count(*) from session_passes) = 2, 'the athlete sees their passes');
select pg_temp.fails(format($$select use_pass_credit(%L)$$, :'pt'), 'the athlete cannot use credits by hand');
select cancel_booking(:'cls');
select pg_temp.ok((select used = 0 from session_passes where id = :'grp'), 'cancelling gives it back');
select pg_temp.act('c1a55001-0000-0000-0000-000000000002');
select pg_temp.ok((select count(*) from session_passes) = 0, 'another coach does not see them');
reset role;

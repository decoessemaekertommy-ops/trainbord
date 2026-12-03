-- Class messages and the waitlist (uses coach Jo with Noor and Lars, and coach Kim with Mia, from 98_classes).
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
select a.id as lars from athletes a where a.user_id = 'c1a55001-0000-0000-0000-000000000012' \gset
delete from notifications;

-- a class with one place
select pg_temp.act('c1a55001-0000-0000-0000-000000000001');
insert into group_classes (id, format, title, starts_at, ends_at, capacity)
  values ('c1a55004-0000-0000-0000-0000000000a1', 'spinning', '', now() + interval '2 days', now() + interval '2 days 1 hour', 1);

select pg_temp.act('c1a55001-0000-0000-0000-000000000011');
select book_class('c1a55004-0000-0000-0000-0000000000a1');
reset role;
select pg_temp.ok((select count(*) from notifications where user_id = 'c1a55001-0000-0000-0000-000000000001' and kind = 'class_booked' and title like '%Spinning') = 1,
  'coach hears about a booking');

select pg_temp.act('c1a55001-0000-0000-0000-000000000012');
select pg_temp.fails($$select book_class('c1a55004-0000-0000-0000-0000000000a1')$$, 'a full class cannot be booked');
select pg_temp.ok((join_waitlist('c1a55004-0000-0000-0000-0000000000a1')->>'position')::int = 1, 'Lars is first on the waitlist');
select pg_temp.ok((select place from my_waitlist() where class_id = 'c1a55004-0000-0000-0000-0000000000a1') = 1, 'Lars sees his place');
select pg_temp.ok((select count(*) from class_waitlist) = 1, 'an athlete sees only their own waitlist row');
select pg_temp.ok((select count(*) from notifications) = 0, 'an athlete does not see the coach''s messages');

select pg_temp.act('c1a55001-0000-0000-0000-000000000011');
select pg_temp.fails($$select join_waitlist('c1a55004-0000-0000-0000-0000000000a1')$$, 'a booked athlete cannot join the waitlist');
select pg_temp.ok((select count(*) from class_waitlist) = 0, 'Noor does not see Lars on the waitlist');
select pg_temp.fails($$insert into notifications (user_id, kind, title) values ('c1a55001-0000-0000-0000-000000000011', 'x', 'x')$$, 'nobody writes messages directly');

-- Noor cancels: Lars moves up and gets the session in his calendar
select cancel_booking('c1a55004-0000-0000-0000-0000000000a1');
reset role;
select pg_temp.ok((select count(*) from class_bookings where class_id = 'c1a55004-0000-0000-0000-0000000000a1' and athlete_id = :'lars') = 1, 'the first one waiting gets the place');
select pg_temp.ok((select count(*) from class_waitlist where class_id = 'c1a55004-0000-0000-0000-0000000000a1') = 0, 'and leaves the waitlist');
select pg_temp.ok((select booked from group_classes where id = 'c1a55004-0000-0000-0000-0000000000a1') = 1, 'the count stays right');
select pg_temp.ok((select count(*) from workouts where group_id = 'c1a55004-0000-0000-0000-0000000000a1' and athlete_id = :'lars' and status = 'planned') = 1, 'Lars has the session planned');
select pg_temp.ok((select count(*) from notifications where user_id = 'c1a55001-0000-0000-0000-000000000012' and kind = 'class_promoted') = 1, 'Lars hears he is in');
select pg_temp.ok((select count(*) from notifications where user_id = 'c1a55001-0000-0000-0000-000000000001' and kind = 'class_cancelled') = 1, 'coach hears about the cancellation');

-- Noor waits now; the coach raises the capacity and she is placed straight away
select pg_temp.act('c1a55001-0000-0000-0000-000000000011');
select join_waitlist('c1a55004-0000-0000-0000-0000000000a1');
select pg_temp.act('c1a55001-0000-0000-0000-000000000001');
update group_classes set capacity = 2 where id = 'c1a55004-0000-0000-0000-0000000000a1';
select pg_temp.ok((select booked from group_classes where id = 'c1a55004-0000-0000-0000-0000000000a1') = 2, 'more places are filled from the waitlist');
select pg_temp.ok((select count(*) from class_waitlist where class_id = 'c1a55004-0000-0000-0000-0000000000a1') = 0, 'waitlist empty again');

-- the coach removes Lars: he hears it; nobody waits so the place stays free
select cancel_booking('c1a55004-0000-0000-0000-0000000000a1', :'lars');
reset role;
select pg_temp.ok((select count(*) from notifications where user_id = 'c1a55001-0000-0000-0000-000000000012' and kind = 'class_removed') = 1, 'a removed athlete hears it');
select pg_temp.ok((select booked from group_classes where id = 'c1a55004-0000-0000-0000-0000000000a1') = 1, 'place free again');

-- leave the waitlist
select pg_temp.act('c1a55001-0000-0000-0000-000000000001');
update group_classes set capacity = 1 where id = 'c1a55004-0000-0000-0000-0000000000a1';
select pg_temp.act('c1a55001-0000-0000-0000-000000000012');
select join_waitlist('c1a55004-0000-0000-0000-0000000000a1');
select leave_waitlist('c1a55004-0000-0000-0000-0000000000a1');
select pg_temp.ok(not exists (select 1 from my_waitlist()), 'an athlete leaves the waitlist');

-- marking read
select mark_notifications_read('class_');
select pg_temp.ok((select count(*) from notifications where read_at is null) = 0, 'messages marked read');

-- deleting the class tells who was booked
select pg_temp.act('c1a55001-0000-0000-0000-000000000001');
delete from group_classes where id = 'c1a55004-0000-0000-0000-0000000000a1';
reset role;
select pg_temp.ok((select count(*) from notifications where user_id = 'c1a55001-0000-0000-0000-000000000011' and kind = 'class_deleted') = 1, 'booked athletes hear a class is cancelled');

-- the push run claims each message once
select pg_temp.ok((select count(*) from due_notifications()) > 0, 'unpushed messages are claimed');
select pg_temp.ok((select count(*) from due_notifications()) = 0, 'and only once');

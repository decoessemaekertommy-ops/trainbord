-- Who plans what, and group classes that athletes book themselves.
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
insert into auth.users (id, email, raw_user_meta_data) values
 ('c1a55001-0000-0000-0000-000000000001', 'cb1@trainbord.test', '{"first_name":"Jo","role":"coach"}'),
 ('c1a55001-0000-0000-0000-000000000002', 'cb2@trainbord.test', '{"first_name":"Kim","role":"coach"}'),
 ('c1a55001-0000-0000-0000-000000000011', 'ab1@trainbord.test', '{"first_name":"Noor","role":"athlete"}'),
 ('c1a55001-0000-0000-0000-000000000012', 'ab2@trainbord.test', '{"first_name":"Lars","role":"athlete"}'),
 ('c1a55001-0000-0000-0000-000000000013', 'ab3@trainbord.test', '{"first_name":"Mia","role":"athlete"}');
update profiles set is_coach = true where id in ('c1a55001-0000-0000-0000-000000000001', 'c1a55001-0000-0000-0000-000000000002');

-- coach 1 coaches Noor and Lars, coach 2 coaches Mia
create or replace function pg_temp.link(coach uuid, athlete uuid, email text) returns uuid language plpgsql as $$
declare aid uuid; lid uuid; tok text;
begin
  perform pg_temp.act(coach);
  aid := create_coached_athlete(split_part(email, '@', 1), '', email);
  select id into lid from coach_athletes where athlete_id = aid;
  tok := create_coach_invite(lid, email);
  perform pg_temp.act(athlete);
  perform accept_coach_invite(tok);
  reset role;
  return (select athlete_id from coach_athletes where id = lid);
end $$;
select pg_temp.link('c1a55001-0000-0000-0000-000000000001', 'c1a55001-0000-0000-0000-000000000011', 'ab1@trainbord.test') as noor \gset
select pg_temp.link('c1a55001-0000-0000-0000-000000000001', 'c1a55001-0000-0000-0000-000000000012', 'ab2@trainbord.test') as lars \gset
select pg_temp.link('c1a55001-0000-0000-0000-000000000002', 'c1a55001-0000-0000-0000-000000000013', 'ab3@trainbord.test') as mia \gset

-- athletes plan only their own training
select pg_temp.act('c1a55001-0000-0000-0000-000000000011');
insert into workouts (id, athlete_id, title, format, scheduled_at) values ('c1a55003-0000-0000-0000-000000000001', :'noor', 'Long run', 'pt', now() + interval '1 day');
select pg_temp.ok((select format from workouts where id = 'c1a55003-0000-0000-0000-000000000001') = 'self', 'a session the athlete plans is their own training');
update workouts set scheduled_at = now() + interval '2 days' where id = 'c1a55003-0000-0000-0000-000000000001';
select pg_temp.ok(true, 'athlete moves their own training');

select pg_temp.act('c1a55001-0000-0000-0000-000000000001');
insert into workouts (id, athlete_id, coach_id, title, format, scheduled_at)
  values ('c1a55003-0000-0000-0000-000000000002', :'noor', 'c1a55001-0000-0000-0000-000000000001', 'PT', 'pt', now() + interval '1 day');
select pg_temp.ok((select format from workouts where id = 'c1a55003-0000-0000-0000-000000000002') = 'pt', 'coach plans a PT session');

select pg_temp.act('c1a55001-0000-0000-0000-000000000011');
select pg_temp.fails($$update workouts set scheduled_at = now() + interval '3 days' where id = 'c1a55003-0000-0000-0000-000000000002'$$, 'athlete cannot move a PT session');
update workouts set notes = 'Knee feels fine' where id = 'c1a55003-0000-0000-0000-000000000002';
select pg_temp.ok((select notes from workouts where id = 'c1a55003-0000-0000-0000-000000000002') = 'Knee feels fine', 'athlete still logs on a PT session');
delete from workouts where id = 'c1a55003-0000-0000-0000-000000000002';
select pg_temp.ok((select count(*) from workouts where id = 'c1a55003-0000-0000-0000-000000000002') = 1, 'athlete cannot delete a PT session');

-- classes: only coaches publish, only their own athletes see them
select pg_temp.act('c1a55001-0000-0000-0000-000000000011');
select pg_temp.fails($$insert into group_classes (format, starts_at, ends_at, capacity) values ('spinning', now() + interval '1 day', now() + interval '1 day 1 hour', 5)$$, 'an athlete cannot publish a class');

select pg_temp.act('c1a55001-0000-0000-0000-000000000001');
insert into group_classes (id, format, title, starts_at, ends_at, location, capacity, booked)
  values ('c1a55002-0000-0000-0000-000000000001', 'spinning', '', now() + interval '1 day', now() + interval '1 day 45 minutes', 'Zaal 2', 1, 99);
select pg_temp.ok((select booked from group_classes where id = 'c1a55002-0000-0000-0000-000000000001') = 0, 'a new class starts with no bookings');

select pg_temp.act('c1a55001-0000-0000-0000-000000000013');
select pg_temp.ok((select count(*) from group_classes) = 0, 'another coach''s athlete does not see the class');
select pg_temp.fails($$select book_class('c1a55002-0000-0000-0000-000000000001')$$, 'nor can they book it');

select pg_temp.act('c1a55001-0000-0000-0000-000000000011');
select pg_temp.ok((select count(*) from group_classes) = 1, 'the coach''s athlete sees the class');
select pg_temp.ok((book_class('c1a55002-0000-0000-0000-000000000001') ->> 'booked')::int = 1, 'athlete books the class');
select pg_temp.ok((select count(*) from workouts where group_id = 'c1a55002-0000-0000-0000-000000000001' and format = 'spinning' and title = 'Spinning' and planned_minutes = 45) = 1,
  'the booking is a spinning session in the athlete''s calendar');
select pg_temp.fails($$select book_class('c1a55002-0000-0000-0000-000000000001')$$, 'no double booking');

select pg_temp.act('c1a55001-0000-0000-0000-000000000012');
select pg_temp.fails($$select book_class('c1a55002-0000-0000-0000-000000000001')$$, 'a full class takes no more bookings');
select pg_temp.ok((select count(*) from class_bookings) = 0, 'athletes do not see each other''s bookings');

select pg_temp.act('c1a55001-0000-0000-0000-000000000001');
select pg_temp.ok((select count(*) from class_bookings where class_id = 'c1a55002-0000-0000-0000-000000000001') = 1, 'coach sees who booked');
select pg_temp.ok((select count(*) from workouts where group_id = 'c1a55002-0000-0000-0000-000000000001') = 1, 'the booked session is in the coach''s calendar');
select pg_temp.fails($$update group_classes set capacity = 0 where id = 'c1a55002-0000-0000-0000-000000000001'$$, 'capacity cannot drop below the bookings');
update group_classes set capacity = 2, starts_at = starts_at + interval '1 hour', ends_at = ends_at + interval '90 minutes', title = 'Spinning 45'
  where id = 'c1a55002-0000-0000-0000-000000000001';
select pg_temp.ok((select planned_minutes = 75 and title = 'Spinning 45' from workouts where group_id = 'c1a55002-0000-0000-0000-000000000001'), 'moving the class moves the booked sessions');

select pg_temp.act('c1a55001-0000-0000-0000-000000000012');
select pg_temp.ok((book_class('c1a55002-0000-0000-0000-000000000001') ->> 'booked')::int = 2, 'a freed place can be booked');
select pg_temp.ok((cancel_booking('c1a55002-0000-0000-0000-000000000001') ->> 'booked')::int = 1, 'athlete cancels their booking');
select pg_temp.ok((select count(*) from workouts where group_id = 'c1a55002-0000-0000-0000-000000000001') = 0, 'and the session leaves their calendar');

select pg_temp.act('c1a55001-0000-0000-0000-000000000011');
delete from workouts where group_id = 'c1a55002-0000-0000-0000-000000000001';
select pg_temp.ok((select count(*) from workouts where group_id = 'c1a55002-0000-0000-0000-000000000001') = 1, 'a booked session is not deleted directly');
select pg_temp.fails(format($$select cancel_booking('c1a55002-0000-0000-0000-000000000001', %L)$$, :'lars'), 'an athlete cannot cancel someone else');

select pg_temp.act('c1a55001-0000-0000-0000-000000000001');
select pg_temp.ok((cancel_booking('c1a55002-0000-0000-0000-000000000001', :'noor') ->> 'booked')::int = 0, 'coach removes a participant');
select pg_temp.act('c1a55001-0000-0000-0000-000000000011');
select book_class('c1a55002-0000-0000-0000-000000000001') is not null as x \gset
select pg_temp.act('c1a55001-0000-0000-0000-000000000001');
delete from workouts where group_id = 'c1a55002-0000-0000-0000-000000000001';
select pg_temp.ok((select booked from group_classes where id = 'c1a55002-0000-0000-0000-000000000001') = 0
  and (select count(*) from class_bookings) = 0, 'deleting a booked session in the calendar frees the place');
select pg_temp.act('c1a55001-0000-0000-0000-000000000011');
select book_class('c1a55002-0000-0000-0000-000000000001') is not null as x \gset
select pg_temp.act('c1a55001-0000-0000-0000-000000000001');
delete from group_classes where id = 'c1a55002-0000-0000-0000-000000000001';
reset role;
select pg_temp.ok((select count(*) from workouts where group_id = 'c1a55002-0000-0000-0000-000000000001') = 0, 'deleting a class clears the planned sessions');

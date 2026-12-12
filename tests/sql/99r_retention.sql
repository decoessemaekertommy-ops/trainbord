-- Retention: a company deactivated for 12 months is wiped; code attempts after 6 months.
\set ON_ERROR_STOP on
\set QUIET on
create or replace function pg_temp.act(u uuid) returns void language plpgsql as $$
begin perform set_config('role', 'authenticated', false); perform set_config('request.jwt.claim.sub', u::text, false); end $$;
create or replace function pg_temp.ok(cond boolean, label text) returns void language plpgsql as $$
begin if cond is not true then raise exception 'FAIL: %', label; end if; raise notice 'ok  %', label; end $$;

reset role;
insert into auth.users (id, email, raw_user_meta_data) values
 ('7eb00000-0000-0000-0000-0000000000a1', 'rta1@trainbord.test', '{"first_name":"Rita","role":"coach"}'),
 ('7eb00000-0000-0000-0000-0000000000c1', 'rtc1@trainbord.test', '{"first_name":"Rob","role":"athlete"}'),
 ('7eb00000-0000-0000-0000-0000000000e1', 'rte1@trainbord.test', '{"first_name":"Ria","role":"coach"}');
select private.ensure_coach_company('7eb00000-0000-0000-0000-0000000000a1') as co \gset
select private.ensure_coach_company('7eb00000-0000-0000-0000-0000000000e1') as keep \gset
select coach_code as code from company_members where company_id = :'co' \gset
select pg_temp.act('7eb00000-0000-0000-0000-0000000000c1');
select redeem_code(:'code') \gset
select pg_temp.act('7eb00000-0000-0000-0000-0000000000a1');
select create_coached_athlete('Placeholder') as ph \gset
reset role;
select set_config('request.jwt.claim.sub', '', false) \gset
select id as rob from athletes where user_id = '7eb00000-0000-0000-0000-0000000000c1' \gset
insert into workouts (athlete_id, coach_id, title, status, scheduled_at, started_at, format) values
 (:'rob', '7eb00000-0000-0000-0000-0000000000a1', 'Done one', 'completed', now() - interval '400 days', now() - interval '400 days', 'pt'),
 (:'rob', '7eb00000-0000-0000-0000-0000000000a1', 'Still planned', 'planned', now() - interval '300 days', null, 'pt');
insert into coach_notes (coach_id, athlete_id, body) values ('7eb00000-0000-0000-0000-0000000000a1', :'rob', 'note');
insert into code_redemptions (user_id, ok, created_at) values
 ('7eb00000-0000-0000-0000-0000000000c1', false, now() - interval '7 months'),
 ('7eb00000-0000-0000-0000-0000000000c1', false, now() - interval '5 months');
select pg_temp.ok((select company_id from workouts where title = 'Done one' and athlete_id = :'rob') = :'co', 'sessions belong to the company');

-- deactivating stamps the date; activating clears it
update companies set status = 'inactive' where id = :'co';
select pg_temp.ok((select deactivated_at is not null from companies where id = :'co'), 'deactivating stamps the date');
update companies set status = 'active' where id = :'co';
select pg_temp.ok((select deactivated_at is null from companies where id = :'co'), 'activating clears it');
update companies set status = 'inactive' where id = :'co';

-- after 11 months nothing happens
select private.apply_retention(now() + interval '11 months') as r \gset
select pg_temp.ok(exists (select 1 from companies where id = :'co'), 'within 12 months the company is kept');
select pg_temp.ok((select count(*) from code_redemptions where user_id = '7eb00000-0000-0000-0000-0000000000c1') = 0, 'code attempts older than 6 months are wiped (both, 11 months on)');

-- after 13 months
insert into code_redemptions (user_id, ok, created_at) values ('7eb00000-0000-0000-0000-0000000000c1', false, now() + interval '10 months');   -- recent, seen from 13 months on
select private.apply_retention(now() + interval '13 months') as r \gset
select pg_temp.ok(((:'r')::jsonb->>'companies')::int >= 1, 'the company is wiped after 12 months');
select pg_temp.ok(not exists (select 1 from companies where id = :'co'), 'company gone');
select pg_temp.ok(not exists (select 1 from company_members where company_id = :'co') and not exists (select 1 from company_clients where company_id = :'co')
  and not exists (select 1 from coach_athletes where athlete_id = :'rob'), 'team, clients and links gone');
select pg_temp.ok(not exists (select 1 from coach_notes where athlete_id = :'rob'), 'notes gone');
select pg_temp.ok(not exists (select 1 from workouts where title = 'Still planned' and athlete_id = :'rob'), 'planned sessions gone');
select pg_temp.ok((select company_id is null from workouts where title = 'Done one' and athlete_id = :'rob'), 'a completed session stays with the person, without company');
select pg_temp.ok(exists (select 1 from athletes where id = :'rob'), 'the person keeps their account and profile');
select pg_temp.ok(not exists (select 1 from athletes where id = :'ph'), 'a profile made only for this company, without account, is gone');
select pg_temp.ok(exists (select 1 from companies where id = :'keep'), 'an active company is untouched');
select pg_temp.act('7eb00000-0000-0000-0000-0000000000c1');
select pg_temp.ok((select count(*) from workouts where title = 'Done one') = 1, 'Rob still sees his completed session');
select pg_temp.act('7eb00000-0000-0000-0000-0000000000a1');
select pg_temp.ok((select count(*) from workouts where title = 'Done one') = 0, 'Rita, the old coach, does not');
reset role;
select set_config('request.jwt.claim.sub', '', false) \gset
select pg_temp.ok((select count(*) from code_redemptions where user_id = '7eb00000-0000-0000-0000-0000000000c1') = 1, 'a recent attempt is kept');

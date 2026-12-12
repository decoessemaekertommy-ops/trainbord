-- Minors: birth date, a parent's agreement through a link, health data refused without it.
\set ON_ERROR_STOP on
\set QUIET on
create or replace function pg_temp.act(u uuid) returns void language plpgsql as $$
begin perform set_config('role', 'authenticated', false); perform set_config('request.jwt.claim.sub', u::text, false); end $$;
create or replace function pg_temp.anon() returns void language plpgsql as $$
begin perform set_config('role', 'anon', false); perform set_config('request.jwt.claim.sub', '', false); end $$;
create or replace function pg_temp.ok(cond boolean, label text) returns void language plpgsql as $$
begin if cond is not true then raise exception 'FAIL: %', label; end if; raise notice 'ok  %', label; end $$;
create or replace function pg_temp.hd(a uuid, d int) returns void language plpgsql as $$
begin
  reset role;
  insert into health_daily (athlete_id, day, provider, sleep_minutes) values (a, current_date - d, 'apple_health', 420);
end $$;
create or replace function pg_temp.fails(q text, label text) returns void language plpgsql as $$
begin
  begin execute q; exception when others then raise notice 'ok  % (%)', label, sqlerrm; return; end;
  raise exception 'FAIL: % (no error)', label;
end $$;

reset role;
insert into auth.users (id, email, raw_user_meta_data) values
 ('7ec00000-0000-0000-0000-0000000000a1', 'gda1@trainbord.test', '{"first_name":"Greet","role":"coach"}'),
 ('7ec00000-0000-0000-0000-0000000000b1', 'gdb1@trainbord.test', '{"first_name":"Bram","role":"athlete"}'),   -- 15
 ('7ec00000-0000-0000-0000-0000000000c1', 'gdc1@trainbord.test', '{"first_name":"Cas","role":"athlete"}'),    -- 11
 ('7ec00000-0000-0000-0000-0000000000d1', 'gdd1@trainbord.test', '{"first_name":"Dina","role":"athlete"}'),   -- 30
 ('7ec00000-0000-0000-0000-0000000000e1', 'gde1@trainbord.test', '{"first_name":"Ouder","role":"athlete"}');
select private.ensure_coach_company('7ec00000-0000-0000-0000-0000000000a1') as co \gset
select coach_code as code from company_members where company_id = :'co' \gset
insert into athletes (user_id, first_name) select u, n from (values ('7ec00000-0000-0000-0000-0000000000b1'::uuid, 'Bram'), ('7ec00000-0000-0000-0000-0000000000c1'::uuid, 'Cas'), ('7ec00000-0000-0000-0000-0000000000d1'::uuid, 'Dina')) v(u, n)
 where not exists (select 1 from athletes a where a.user_id = v.u);
select id as bram from athletes where user_id = '7ec00000-0000-0000-0000-0000000000b1' \gset
select id as cas from athletes where user_id = '7ec00000-0000-0000-0000-0000000000c1' \gset
select id as dina from athletes where user_id = '7ec00000-0000-0000-0000-0000000000d1' \gset

-- birth dates, as each person enters their own
select pg_temp.act('7ec00000-0000-0000-0000-0000000000b1');
update profiles set birth_date = current_date - interval '15 years' where id = auth.uid();
select pg_temp.ok((my_guardian_status()->>'minor')::boolean and not (my_guardian_status()->>'health_ok')::boolean and (my_guardian_status()->>'account_ok')::boolean, '15: a minor, account fine, health not yet');
select pg_temp.fails($q$update profiles set birth_date = current_date - interval '20 years' where id = auth.uid()$q$, 'a minor cannot make themselves 18+');
select pg_temp.act('7ec00000-0000-0000-0000-0000000000c1');
update profiles set birth_date = current_date - interval '11 years' where id = auth.uid();
select pg_temp.ok(not (my_guardian_status()->>'account_ok')::boolean, '11: account waits for a parent');
select pg_temp.act('7ec00000-0000-0000-0000-0000000000d1');
update profiles set birth_date = current_date - interval '30 years' where id = auth.uid();
select pg_temp.ok((my_guardian_status()->>'health_ok')::boolean and not (my_guardian_status()->>'minor')::boolean, '30: nothing extra');
select pg_temp.fails('select request_guardian_consent()', 'an adult needs no parent link');
select pg_temp.hd(:'dina', 0);

-- health data of a minor without agreement: refused by the database
select pg_temp.act('7ec00000-0000-0000-0000-0000000000b1');
select pg_temp.fails(format($q$select pg_temp.hd(%L, 0)$q$, :'bram'), '15 without parent: no health data');

-- under 13 without agreement: cannot join a company
select pg_temp.act('7ec00000-0000-0000-0000-0000000000c1');
select pg_temp.fails(format($q$select redeem_code(%L)$q$, :'code'), '11 without parent: cannot join a company');
select pg_temp.act('7ec00000-0000-0000-0000-0000000000b1');
select redeem_code(:'code') \gset

-- Bram makes a link; the parent opens it without an account
select request_guardian_consent() ->> 'token' as tok \gset
select pg_temp.ok((select count(*) from guardian_consents where user_id = auth.uid() and granted_at is null) = 1, 'a pending request');
select pg_temp.fails('select token_hash from guardian_consents', 'the hash cannot be read');
select pg_temp.ok((give_guardian_consent(:'tok', 'Bram zelf', 'parent', true)) ? 'error', 'the young person cannot agree for themselves');
select pg_temp.anon();
select pg_temp.ok((guardian_request_info(:'tok') ->> 'first_name') = 'Bram', 'the parent sees the first name');
select pg_temp.ok((guardian_request_info(:'tok') -> 'companies') ? 'Greet', 'and the company');
select pg_temp.ok(guardian_request_info('WRONGTOKEN') ? 'error', 'a wrong link shows nothing');
select pg_temp.ok((give_guardian_consent(:'tok', 'X', 'parent', true)) ? 'error', 'a name is needed');
select pg_temp.ok((give_guardian_consent(:'tok', 'Els Peeters', 'parent', true)) ->> 'ok' = 'true', 'the parent agrees, with health data');
select pg_temp.act('7ec00000-0000-0000-0000-0000000000b1');
select pg_temp.ok((my_guardian_status()->>'health_ok')::boolean, 'now health data is allowed');
select pg_temp.hd(:'bram', 0);
select pg_temp.act('7ec00000-0000-0000-0000-0000000000a1');
select pg_temp.ok((client_guardian_status(:'bram') ->> 'health_ok')::boolean and (client_guardian_status(:'bram') ->> 'minor')::boolean, 'the coach sees: minor, parent agreed');
select pg_temp.ok(not (client_guardian_status(:'bram') ? 'birth_date'), 'but not the birth date');
select pg_temp.fails(format($q$select client_guardian_status(%L)$q$, :'cas'), 'not of someone who is not a client');

-- the parent withdraws: new health data refused again, the old stays
select pg_temp.anon();
select pg_temp.ok((withdraw_guardian_consent(:'tok')) ->> 'ok' = 'true', 'the parent withdraws');
select pg_temp.act('7ec00000-0000-0000-0000-0000000000b1');
select pg_temp.fails(format($q$select pg_temp.hd(%L, 1)$q$, :'bram'), 'after withdrawing: no new health data');
select pg_temp.ok((select count(*) from health_daily where athlete_id = :'bram') = 1, 'what was kept stays (until the account is deleted)');

-- account only (no health) for the 11-year-old
select pg_temp.act('7ec00000-0000-0000-0000-0000000000c1');
select request_guardian_consent() ->> 'token' as tok2 \gset
select pg_temp.act('7ec00000-0000-0000-0000-0000000000e1');
select pg_temp.ok((give_guardian_consent(:'tok2', 'Jan Claes', 'guardian', false)) ->> 'ok' = 'true', 'a guardian agrees to the account only (signed in as someone else)');
select pg_temp.act('7ec00000-0000-0000-0000-0000000000c1');
select pg_temp.ok((my_guardian_status()->>'account_ok')::boolean and not (my_guardian_status()->>'health_ok')::boolean, '11: account yes, health no');
select pg_temp.ok((redeem_code(:'code')) ? 'company_id', '11 with agreement: joins the company');
select pg_temp.fails(format($q$select pg_temp.hd(%L, 0)$q$, :'cas'), 'still no health data');

-- intake: ordinary questions fine, health questions refused
select id as q_plain from intake_questions where company_id = :'co' and not sensitive order by position limit 1 \gset
select id as q_health from intake_questions where company_id = :'co' and sensitive order by position limit 1 \gset
insert into intake_responses (company_id, athlete_id, question_id, value) values (:'co', :'cas', :'q_plain', '"Sterker worden"');
select pg_temp.fails(format($q$insert into intake_responses (company_id, athlete_id, question_id, value) values (%L, %L, %L, 'false')$q$, :'co', :'cas', :'q_health'), 'a health question of the intake: refused');

-- a profile a coach made, without account: the company's responsibility
select pg_temp.act('7ec00000-0000-0000-0000-0000000000a1');
select create_coached_athlete('Zonder account') as noacc \gset
reset role;
select pg_temp.ok(private.health_allowed(:'noacc'), 'a profile without account: not blocked');
select set_config('request.jwt.claim.sub', '', false) \gset

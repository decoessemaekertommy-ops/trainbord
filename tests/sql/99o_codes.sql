-- Joining a company with a coach's code or an invite: scenarios 1, 2, 5, 6 and 11 of the multi-company brief.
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
 ('c0d00000-0000-0000-0000-0000000000a1', 'cda1@trainbord.test', '{"first_name":"Ada","role":"coach"}'),
 ('c0d00000-0000-0000-0000-0000000000a2', 'cda2@trainbord.test', '{"first_name":"Ali","role":"coach"}'),
 ('c0d00000-0000-0000-0000-0000000000b1', 'cdb1@trainbord.test', '{"first_name":"Ben","role":"coach"}'),
 ('c0d00000-0000-0000-0000-0000000000c1', 'cdnew@trainbord.test', '{"first_name":"Noor","role":"athlete"}'),
 ('c0d00000-0000-0000-0000-0000000000c2', 'cdguess@trainbord.test', '{"first_name":"Gus","role":"athlete"}');
-- two companies, one coach each (made the way the app makes them: a coach gets their company on first use)
select private.ensure_coach_company('c0d00000-0000-0000-0000-0000000000a1') as co_a \gset
select private.ensure_coach_company('c0d00000-0000-0000-0000-0000000000b1') as co_b \gset
insert into company_members (company_id, user_id, coach_code) values (:'co_a', 'c0d00000-0000-0000-0000-0000000000a2', private.new_coach_code('Ali'));
select coach_code as code_a from company_members where user_id = 'c0d00000-0000-0000-0000-0000000000a1' \gset

-- scenario 1/2: a new person signs up and enters Ada's code (in any case, with spaces)
select pg_temp.act('c0d00000-0000-0000-0000-0000000000c1');
select redeem_code(lower(replace(:'code_a', '-', ' '))) as r \gset
select pg_temp.ok((:'r'::jsonb)->>'company_id' = :'co_a' and ((:'r'::jsonb)->>'joined')::boolean, 'scenario 1: a new client joins A with a coach code');
select id as noor from athletes where user_id = 'c0d00000-0000-0000-0000-0000000000c1' \gset
reset role;
select pg_temp.ok((select referred_by from company_clients where company_id = :'co_a' and athlete_id = :'noor') = 'c0d00000-0000-0000-0000-0000000000a1', 'scenario 2: Ada is the referring coach');
select pg_temp.ok((select count(*) from coach_athletes where athlete_id = :'noor' and coach_id = 'c0d00000-0000-0000-0000-0000000000a1' and status = 'active') = 1, 'and her guiding coach');
select pg_temp.ok(exists (select 1 from notifications where user_id = 'c0d00000-0000-0000-0000-0000000000a1' and kind = 'client_joined'), 'Ada is told');
select pg_temp.act('c0d00000-0000-0000-0000-0000000000a2');
select pg_temp.ok((select count(*) from athletes where id = :'noor') = 1, 'Ali, also of A, sees the new client');

-- the same code again: still one client profile
select pg_temp.act('c0d00000-0000-0000-0000-0000000000c1');
select pg_temp.ok(not ((redeem_code(:'code_a'))->>'joined')::boolean, 'a second time does not make a second profile');

-- scenarios 5/6: Ben of B makes an invite for one person; Noor, already a client of A, uses it
select pg_temp.act('c0d00000-0000-0000-0000-0000000000b1');
select (create_invite_code(:'co_b', 'Noor', 7, 1))->>'code' as inv_b \gset
select pg_temp.ok(:'inv_b' ~ '^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$', 'an invite code is 12 characters in three groups');
reset role;
select pg_temp.ok((select count(*) from invite_codes where code_hash like '%' || replace(:'inv_b', '-', '') || '%') = 0, 'the code itself is not stored');
select pg_temp.act('c0d00000-0000-0000-0000-0000000000b1');
select pg_temp.fails(format($$select create_invite_code(%L)$$, :'co_a'), 'a coach cannot make invites for another company');
select pg_temp.act('c0d00000-0000-0000-0000-0000000000c1');
select pg_temp.ok((redeem_code(:'inv_b'))->>'company_id' = :'co_b', 'scenario 5: an existing client joins B with an invite');
reset role;
select pg_temp.ok((select count(*) from athletes where user_id = 'c0d00000-0000-0000-0000-0000000000c1') = 1
              and (select count(*) from company_clients where athlete_id = :'noor') = 2, 'scenario 6: one account, a client profile at A and at B');
select pg_temp.ok((select uses from invite_codes where company_id = :'co_b') = 1, 'the invite counts its use');

-- scenario 11: wrong, used-up, expired and withdrawn codes are refused, with a reason
select pg_temp.act('c0d00000-0000-0000-0000-0000000000c2');
select pg_temp.ok((redeem_code('ZZZZ-ZZZZ-ZZZZ'))->>'error' like 'This code does not exist%', 'scenario 11: an unknown code is refused');
select pg_temp.ok((redeem_code(:'inv_b'))->>'error' like '%already been used%', 'scenario 11: a used-up invite is refused');
select pg_temp.act('c0d00000-0000-0000-0000-0000000000b1');
select (create_invite_code(:'co_b', 'old', 1, 5))->>'code' as inv_old \gset
select (create_invite_code(:'co_b', 'pulled', null, null))->>'code' as inv_pulled \gset
reset role;
update invite_codes set expires_at = now() - interval '1 minute' where label = 'old';
select pg_temp.act('c0d00000-0000-0000-0000-0000000000b1');
update invite_codes set revoked_at = now() where label = 'pulled';
select pg_temp.act('c0d00000-0000-0000-0000-0000000000c2');
select pg_temp.ok((redeem_code(:'inv_old'))->>'error' like '%expired%', 'scenario 11: an expired invite is refused');
select pg_temp.ok((redeem_code(:'inv_pulled'))->>'error' like '%withdrawn%', 'scenario 11: a withdrawn invite is refused');
reset role;
select pg_temp.ok((select count(*) from company_clients cc join athletes a on a.id = cc.athlete_id where a.user_id = 'c0d00000-0000-0000-0000-0000000000c2') = 0, 'none of them made Gus a client');

-- guessing: after 10 wrong codes in an hour even a good code is refused
select pg_temp.act('c0d00000-0000-0000-0000-0000000000c2');
select redeem_code('WRONG' || g) from generate_series(1, 6) g;
select pg_temp.fails(format($$select redeem_code(%L)$$, :'code_a'), 'scenario 11: ten wrong tries an hour, then no more');

-- a coach whose membership ended: their code no longer works
reset role;
update company_members set status = 'inactive' where user_id = 'c0d00000-0000-0000-0000-0000000000a2';
select coach_code as code_ali from company_members where user_id = 'c0d00000-0000-0000-0000-0000000000a2' \gset
delete from code_redemptions where user_id = 'c0d00000-0000-0000-0000-0000000000c2';
select pg_temp.act('c0d00000-0000-0000-0000-0000000000c2');
select pg_temp.ok((redeem_code(:'code_ali'))->>'error' like '%no longer takes clients%', 'a coach who left: their code stops working');

-- a coach cannot join their own company as a client
select pg_temp.act('c0d00000-0000-0000-0000-0000000000a1');
select pg_temp.ok((redeem_code(:'code_a'))->>'error' like 'You work at this company%', 'a coach cannot join their own company as a client');

-- nobody reads codes: coaches of B see B's invites without the code, Gus sees none
select pg_temp.act('c0d00000-0000-0000-0000-0000000000b1');
select pg_temp.ok((select count(*) from invite_codes) = 3 and (select count(*) from invite_codes where hint <> '') = 3, 'B''s coaches see B''s invites, by their last 4 characters');
select pg_temp.fails($$select code_hash from invite_codes$$, 'not their hash');
select pg_temp.act('c0d00000-0000-0000-0000-0000000000c2');
select pg_temp.ok((select count(*) from invite_codes) = 0, 'a client sees no invites');
reset role;

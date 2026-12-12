-- Teams, assigning clients and the platform page (multi-company phase 4).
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
 ('7ea00000-0000-0000-0000-0000000000a1', 'tma1@trainbord.test', '{"first_name":"Anna","role":"coach"}'),
 ('7ea00000-0000-0000-0000-0000000000a2', 'tma2@trainbord.test', '{"first_name":"Arno","role":"athlete"}'),
 ('7ea00000-0000-0000-0000-0000000000b1', 'tmb1@trainbord.test', '{"first_name":"Bo","role":"coach"}'),
 ('7ea00000-0000-0000-0000-0000000000c1', 'tmc1@trainbord.test', '{"first_name":"Cleo","role":"athlete"}'),
 ('7ea00000-0000-0000-0000-0000000000d1', 'tmd1@trainbord.test', '{"first_name":"Dirk","role":"athlete"}'),
 ('7ea00000-0000-0000-0000-0000000000e1', 'tme1@trainbord.test', '{"first_name":"Eva","role":"athlete"}');
select private.ensure_coach_company('7ea00000-0000-0000-0000-0000000000a1') as co_a \gset
select private.ensure_coach_company('7ea00000-0000-0000-0000-0000000000b1') as co_b \gset
select coach_code as code_a from company_members where user_id = '7ea00000-0000-0000-0000-0000000000a1' \gset

-- the team table is no longer written directly
select pg_temp.act('7ea00000-0000-0000-0000-0000000000a1');
select pg_temp.fails(format($q$insert into company_members (company_id, user_id) values (%L, '7ea00000-0000-0000-0000-0000000000a2')$q$, :'co_a'), 'no direct insert into the team');
select pg_temp.fails(format($q$update company_members set is_admin = true where company_id = %L$q$, :'co_a'), 'no direct update of the team');
select pg_temp.fails(format($q$update companies set status = 'inactive' where id = %L$q$, :'co_a'), 'a company admin cannot deactivate the company');
update companies set name = 'Studio Anna' where id = :'co_a';
reset role;
select pg_temp.ok((select name from companies where id = :'co_a') = 'Studio Anna', 'a company admin renames the company');

-- Anna invites Arno as coach; Bo (other company) cannot invite into A
select pg_temp.act('7ea00000-0000-0000-0000-0000000000b1');
select pg_temp.fails(format($q$select create_team_invite(%L)$q$, :'co_a'), 'scenario 8: a coach of B cannot invite into A');
select pg_temp.act('7ea00000-0000-0000-0000-0000000000a1');
select create_team_invite(:'co_a', 'coach', 'Arno') ->> 'code' as team_code \gset
select pg_temp.act('7ea00000-0000-0000-0000-0000000000a2');
select redeem_code(:'team_code') as r \gset
select pg_temp.ok((:'r'::jsonb)->>'team' = 'true', 'Arno joins the team with the invite');
reset role;
select pg_temp.ok(exists (select 1 from company_members where company_id = :'co_a' and user_id = '7ea00000-0000-0000-0000-0000000000a2' and is_coach and not is_admin and status = 'active' and coach_code is not null), 'as coach, with his own code');
select pg_temp.ok((select is_coach from profiles where id = '7ea00000-0000-0000-0000-0000000000a2'), 'his account becomes a coach account');
select pg_temp.ok(not exists (select 1 from company_clients cc join athletes a on a.id = cc.athlete_id where a.user_id = '7ea00000-0000-0000-0000-0000000000a2'), 'and not a client');
select pg_temp.act('7ea00000-0000-0000-0000-0000000000c1');
select redeem_code(:'team_code') as r \gset
select pg_temp.ok((:'r'::jsonb) ? 'error', 'a team invite works only once');

-- two clients join A through Anna's code
select pg_temp.act('7ea00000-0000-0000-0000-0000000000c1');
select redeem_code(:'code_a') \gset
select pg_temp.act('7ea00000-0000-0000-0000-0000000000d1');
select redeem_code(:'code_a') \gset
reset role;
select id as cleo from athletes where user_id = '7ea00000-0000-0000-0000-0000000000c1' \gset
select id as dirk from athletes where user_id = '7ea00000-0000-0000-0000-0000000000d1' \gset

-- the team and the clients
select pg_temp.act('7ea00000-0000-0000-0000-0000000000a2');
select pg_temp.ok((select count(*) from company_team(:'co_a')) = 2, 'Arno sees the team of two');
select pg_temp.ok((select bool_and(email is null) from company_team(:'co_a')), 'a coach does not see e-mail addresses');
select pg_temp.ok((select count(*) from company_client_list(:'co_a')) = 2, 'and both clients of A');
select pg_temp.fails(format($q$select * from company_client_list(%L)$q$, :'co_b'), 'not the clients of B');
select pg_temp.fails(format($q$select set_member(%L, '7ea00000-0000-0000-0000-0000000000a1', false, true, true)$q$, :'co_a'), 'a coach who is not admin cannot change the team');

-- scenario 3/4: Arno links Cleo to himself: Cleo now has two coaches in A
select assign_client(:'co_a', :'cleo') as link_arno \gset
select pg_temp.ok((select jsonb_array_length(coaches) from company_client_list(:'co_a') where athlete_id = :'cleo') = 2, 'Cleo has two coaches');
select pg_temp.fails(format($q$select assign_client(%L, %L, '7ea00000-0000-0000-0000-0000000000a1')$q$, :'co_a', :'dirk'), 'a coach cannot assign a client to a colleague');
select pg_temp.act('7ea00000-0000-0000-0000-0000000000b1');
select pg_temp.fails(format($q$select assign_client(%L, %L)$q$, :'co_b', :'cleo'), 'B cannot take a client of A');
select pg_temp.fails(format($q$select assign_client(%L, %L)$q$, :'co_a', :'cleo'), 'nor link to a client inside A');

-- Anna (admin) assigns Dirk to Arno
select pg_temp.act('7ea00000-0000-0000-0000-0000000000a1');
select pg_temp.ok((select count(*) from company_team(:'co_a') where email is not null) = 2, 'the admin sees e-mail addresses');
select assign_client(:'co_a', :'dirk', '7ea00000-0000-0000-0000-0000000000a2') \gset
reset role;
select pg_temp.ok(exists (select 1 from notifications where user_id = '7ea00000-0000-0000-0000-0000000000a2' and kind = 'client_assigned'), 'Arno is told');

-- unassigning keeps the client
select pg_temp.act('7ea00000-0000-0000-0000-0000000000a2');
select unassign_client(:'link_arno');
reset role;
select pg_temp.ok((select status from company_clients where company_id = :'co_a' and athlete_id = :'cleo') = 'active', 'Cleo stays a client after Arno lets go');
select pg_temp.ok((select status from coach_athletes where id = :'link_arno') = 'ended', 'only the link ended');
select pg_temp.act('7ea00000-0000-0000-0000-0000000000a2');
select pg_temp.ok(assign_client(:'co_a', :'cleo') = :'link_arno', 'and he can take her again (the same link)');

-- the company always keeps an admin
select pg_temp.act('7ea00000-0000-0000-0000-0000000000a1');
select pg_temp.fails(format($q$select set_member(%L, '7ea00000-0000-0000-0000-0000000000a1', false, true, true)$q$, :'co_a'), 'the last admin cannot give up admin');
select pg_temp.fails(format($q$select set_member(%L, '7ea00000-0000-0000-0000-0000000000a2', false, false, true)$q$, :'co_a'), 'a member is admin or coach');
select set_member(:'co_a', '7ea00000-0000-0000-0000-0000000000a2', true, true, true) \gset

-- Arno leaves: Dirk (only Arno) stays a client of A without coach; Cleo keeps Anna
select set_member(:'co_a', '7ea00000-0000-0000-0000-0000000000a2', false, true, false) as released \gset
select pg_temp.ok(:released = 2, 'Arno leaves: his two clients go back to the company');
reset role;
select pg_temp.ok((select status from company_clients where company_id = :'co_a' and athlete_id = :'dirk') = 'active', 'Dirk is still a client of A');
select pg_temp.act('7ea00000-0000-0000-0000-0000000000a2');
select pg_temp.ok((select count(*) from athletes where id = :'dirk') = 0, 'Arno, gone, no longer sees Dirk');
select pg_temp.fails(format($q$select * from company_client_list(%L)$q$, :'co_a'), 'nor the client list');
select pg_temp.act('7ea00000-0000-0000-0000-0000000000a1');
select pg_temp.ok((select coaches->0->>'coach_id' from company_client_list(:'co_a') where athlete_id = :'dirk') = '7ea00000-0000-0000-0000-0000000000a1'
  and (select jsonb_array_length(coaches) from company_client_list(:'co_a') where athlete_id = :'dirk') = 1, 'Dirk keeps Anna as his only coach');
select (select coaches->0->>'link_id' from company_client_list(:'co_a') where athlete_id = :'dirk') as link_anna_dirk \gset
select unassign_client(:'link_anna_dirk');
select pg_temp.ok((select jsonb_array_length(coaches) from company_client_list(:'co_a') where athlete_id = :'dirk') = 0, 'without coach he is still on the client list');
select assign_client(:'co_a', :'dirk') \gset

-- the platform: Anna is not a platform admin; Eva becomes one
select pg_temp.fails('select * from admin_companies()', 'scenario 12: a company admin is not a platform admin');
select pg_temp.fails('select admin_create_company(''X'')', 'and cannot create companies');
reset role;
insert into platform_admins (user_id) values ('7ea00000-0000-0000-0000-0000000000e1') on conflict do nothing;
select pg_temp.act('7ea00000-0000-0000-0000-0000000000e1');
select pg_temp.ok((select clients from admin_companies() where id = :'co_a') = 2, 'the platform admin sees the count of clients of A');
select pg_temp.ok((select count(*) from athletes where id in (:'cleo', :'dirk')) = 0, 'scenario 13: but not the clients themselves');
select admin_create_company('Gym Nieuw') as nc \gset
select pg_temp.ok((:'nc'::jsonb) ? 'code', 'a new company comes with an admin invite');
reset role;
select pg_temp.ok((select count(*) from intake_questions where company_id = ((:'nc'::jsonb)->>'company_id')::uuid) = 16, 'and its standard intake');
select pg_temp.act('7ea00000-0000-0000-0000-0000000000b1');
select redeem_code((:'nc'::jsonb)->>'code') as r \gset
reset role;
select pg_temp.ok(exists (select 1 from company_members where company_id = ((:'nc'::jsonb)->>'company_id')::uuid and user_id = '7ea00000-0000-0000-0000-0000000000b1' and is_admin), 'Bo runs the new company as admin (and still has B)');
select pg_temp.ok((select count(*) from company_members where user_id = '7ea00000-0000-0000-0000-0000000000b1' and status = 'active') = 2, 'a coach in two companies');
select pg_temp.act('7ea00000-0000-0000-0000-0000000000e1');
select admin_set_company_status(:'co_a', 'inactive');
select pg_temp.act('7ea00000-0000-0000-0000-0000000000a1');
select pg_temp.ok(not private.is_company_coach(:'co_a'), 'a deactivated company closes for its team');
select pg_temp.act('7ea00000-0000-0000-0000-0000000000c1');
select pg_temp.ok((select count(*) from athletes where user_id = '7ea00000-0000-0000-0000-0000000000c1') = 1, 'its clients keep their own account');
select pg_temp.act('7ea00000-0000-0000-0000-0000000000e1');
select admin_set_company_status(:'co_a', 'active');
select pg_temp.fails('select admin_set_platform_admin(''tme1@trainbord.test'', false)', 'there is always a platform admin left')
  where (select count(*) from platform_admins) = 1;
select admin_set_platform_admin('tmb1@trainbord.test', true);
select pg_temp.ok((select count(*) from admin_platform_admins() where email = 'tmb1@trainbord.test') = 1, 'a platform admin adds another by e-mail');
select admin_set_platform_admin('tmb1@trainbord.test', false);

-- deleting an account
select pg_temp.act('7ea00000-0000-0000-0000-0000000000a1');
select set_member(:'co_a', '7ea00000-0000-0000-0000-0000000000a2', false, true, true) \gset
select pg_temp.fails('select delete_my_account()', 'the only admin with a team cannot delete their account');
select pg_temp.act('7ea00000-0000-0000-0000-0000000000b1');
select delete_my_account();
reset role;
select pg_temp.ok((select status from companies where id = :'co_b') = 'inactive', 'a coach alone in a company: it closes when they delete their account');
select pg_temp.ok((select count(*) from company_members where company_id = ((:'nc'::jsonb)->>'company_id')::uuid) = 0, 'and they leave the other company');

-- clean up the platform admin we added for this file
delete from platform_admins where user_id = '7ea00000-0000-0000-0000-0000000000e1';

-- a coach in two companies adds a person to the one they pick
reset role;
insert into auth.users (id, email, raw_user_meta_data) values ('7ea00000-0000-0000-0000-0000000000f1', 'tmf1@trainbord.test', '{"first_name":"Fien","role":"coach"}');
select private.ensure_coach_company('7ea00000-0000-0000-0000-0000000000f1') as co_f \gset
insert into company_members (company_id, user_id, is_admin, is_coach, coach_code) values (:'co_a', '7ea00000-0000-0000-0000-0000000000f1', false, true, 'FIENTEST-AB12');
select pg_temp.act('7ea00000-0000-0000-0000-0000000000f1');
select create_coached_athlete('Gust', '', '', '{}', :'co_a') as gust \gset
select create_coached_athlete('Hilde') as hilde \gset
reset role;
select pg_temp.ok((select company_id from coach_athletes where athlete_id = :'gust') = :'co_a', 'a new person goes to the company the coach picked');
select pg_temp.ok((select company_id from coach_athletes where athlete_id = :'hilde') = :'co_f', 'without a pick: the first company, as before');
select pg_temp.act('7ea00000-0000-0000-0000-0000000000f1');
select pg_temp.fails(format($q$select create_coached_athlete('X', '', '', '{}', %L)$q$, :'co_b'), 'not into a company you do not work in');
select pg_temp.fails(format($q$insert into group_classes (coach_id, company_id, format, capacity, title, starts_at, ends_at) values (auth.uid(), %L, 'group', 10, 'Spin', now() + interval '1 day', now() + interval '1 day 1 hour')$q$, :'co_b'), 'nor a class');
insert into group_classes (coach_id, company_id, format, capacity, title, starts_at, ends_at) values (auth.uid(), :'co_a', 'group', 10, 'Spin', now() + interval '1 day', now() + interval '1 day 1 hour');
reset role;
select pg_temp.ok((select company_id from group_classes where title = 'Spin' and coach_id = '7ea00000-0000-0000-0000-0000000000f1') = :'co_a', 'a class lands in the company it is given');

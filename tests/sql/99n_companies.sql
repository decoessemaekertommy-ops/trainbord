-- Companies: every coach of a company sees its clients and their company data; other companies see nothing of it.
-- Scenarios from the multi-company brief: 2-8 and 12-14 (codes and intake come with their own phases).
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
create or replace function pg_temp.n(q text) returns bigint language plpgsql as $$
declare c bigint; begin execute 'select count(*) from (' || q || ') x' into c; return c; end $$;

reset role;
-- a1, a2: coaches of A (a1 is its admin); b1: coach of B; lisa: a client of both; sam: someone else
insert into auth.users (id, email, raw_user_meta_data) values
 ('c0a00000-0000-0000-0000-0000000000a1', 'a1@trainbord.test', '{"first_name":"Anna","role":"coach"}'),
 ('c0a00000-0000-0000-0000-0000000000a2', 'a2@trainbord.test', '{"first_name":"Arne","role":"coach"}'),
 ('c0a00000-0000-0000-0000-0000000000b1', 'b1@trainbord.test', '{"first_name":"Bo","role":"coach"}'),
 ('c0a00000-0000-0000-0000-00000000005a', 'sa@trainbord.test', '{"first_name":"Sue","role":"athlete"}'),
 ('c0a00000-0000-0000-0000-0000000000c1', 'lisa@trainbord.test', '{"first_name":"Lisa","role":"athlete"}');
select pg_temp.ok((select count(*) from public.athletes where user_id = 'c0a00000-0000-0000-0000-0000000000c1') = 1, 'Lisa has one account and one personal profile');

-- A: a1 starts coaching (gets her company automatically), the admin adds a2
select pg_temp.act('c0a00000-0000-0000-0000-0000000000a1');
select create_coached_athlete('Lisa', 'V', 'lisa@trainbord.test') as ph_a \gset
select l.id as link_a, l.company_id as co_a from coach_athletes l where l.athlete_id = :'ph_a' \gset
select pg_temp.ok(:'co_a' is not null, 'a coach link lives in a company');
select pg_temp.ok((select is_admin and is_coach and coach_code ~ '^ANNA-[A-Z2-9]{4}$' from company_members where user_id = 'c0a00000-0000-0000-0000-0000000000a1'), 'the first coach is admin and coach, with a coach code');
insert into company_members (company_id, user_id, is_admin, is_coach) values (:'co_a', 'c0a00000-0000-0000-0000-0000000000a2', false, true);
select create_coach_invite(:'link_a', 'lisa@trainbord.test') as tok_a \gset

-- B: b1
select pg_temp.act('c0a00000-0000-0000-0000-0000000000b1');
select create_coached_athlete('Lisa', 'V', 'lisa@trainbord.test') as ph_b \gset
select l.id as link_b, l.company_id as co_b from coach_athletes l where l.athlete_id = :'ph_b' \gset
select create_coach_invite(:'link_b', 'lisa@trainbord.test') as tok_b \gset
select pg_temp.ok(:'co_a' <> :'co_b', 'two companies');
select set_config('tb.co_a', :'co_a', false) is not null as x \gset
select pg_temp.fails(format($$insert into company_members (company_id, user_id) values (%L, 'c0a00000-0000-0000-0000-0000000000b1')$$, :'co_a'), 'a coach of B cannot add themself to A');

-- Lisa accepts both: one account, two client profiles
select pg_temp.act('c0a00000-0000-0000-0000-0000000000c1');
select accept_coach_invite(:'tok_a') is not null as x \gset
select accept_coach_invite(:'tok_b') is not null as x \gset
select id as lisa from athletes where user_id = 'c0a00000-0000-0000-0000-0000000000c1' \gset
reset role;
select pg_temp.ok((select count(*) from athletes where user_id = 'c0a00000-0000-0000-0000-0000000000c1') = 1, 'scenario 14: still one personal profile');
select pg_temp.ok((select count(*) from company_clients where athlete_id = :'lisa') = 2, 'scenario 5/6: a client profile at A and at B');
select pg_temp.ok((select referred_by from company_clients where athlete_id = :'lisa' and company_id = :'co_a') = 'c0a00000-0000-0000-0000-0000000000a1', 'scenario 2: the referring coach is kept');
select pg_temp.ok((select count(*) from athletes where id in (:'ph_a', :'ph_b')) = 0, 'the coach-made placeholders are merged away');

-- A records things for Lisa
select pg_temp.act('c0a00000-0000-0000-0000-0000000000a1');
insert into workouts (id, athlete_id, coach_id, title, format, scheduled_at, source)
  values ('c0a0a000-0000-0000-0000-000000000001', :'lisa', 'c0a00000-0000-0000-0000-0000000000a1', 'A: squat day', 'pt', now() + interval '1 day', 'coach');
insert into coach_notes (athlete_id, body) values (:'lisa', 'A: knee');
insert into coach_assessments (athlete_id, kind, answers) values (:'lisa', 'intake', '{"goal":"10 km"}');
select pg_temp.ok((select company_id from workouts where id = 'c0a0a000-0000-0000-0000-000000000001') = :'co_a', 'a session gets the company without the app sending it');
-- B records things too
select pg_temp.act('c0a00000-0000-0000-0000-0000000000b1');
insert into workouts (athlete_id, coach_id, title, format, scheduled_at, source)
  values (:'lisa', 'c0a00000-0000-0000-0000-0000000000b1', 'B: run', 'pt', now() + interval '2 days', 'coach');
insert into coach_assessments (athlete_id, kind, answers) values (:'lisa', 'intake', '{"goal":"triathlon"}');
-- Lisa logs a run of her own
select pg_temp.act('c0a00000-0000-0000-0000-0000000000c1');
insert into workouts (id, athlete_id, title, format, scheduled_at, source) values ('c0a0a000-0000-0000-0000-0000000000f0', :'lisa', 'My own run', 'self', now(), 'manual');
select pg_temp.ok((select company_id is null from workouts where id = 'c0a0a000-0000-0000-0000-0000000000f0'), 'own training belongs to no company');

-- scenario 3: every coach of A sees Lisa and A's data, also what a1 made
select pg_temp.act('c0a00000-0000-0000-0000-0000000000a2');
select pg_temp.ok(pg_temp.n('select 1 from athletes where id = ''' || :'lisa' || '''') = 1, 'scenario 3: a2 sees the client');
select pg_temp.ok(pg_temp.n('select 1 from workouts where title like ''A:%''') = 1, 'scenario 3: a2 sees the session a1 planned');
select pg_temp.ok(pg_temp.n('select 1 from coach_notes') = 1 and pg_temp.n('select 1 from coach_assessments') = 1, 'scenario 3: a2 sees A''s notes and intake');
update workouts set title = 'A: squat day (a2 took over)' where id = 'c0a0a000-0000-0000-0000-000000000001';
select pg_temp.ok(pg_temp.n('select 1 from workouts where title like ''%a2 took over%''') = 1, 'any coach of A can guide the client');

-- scenarios 4 and 7: nothing of A reaches B, and the other way round
select pg_temp.act('c0a00000-0000-0000-0000-0000000000b1');
select pg_temp.ok(pg_temp.n('select 1 from workouts where title like ''A:%''') = 0, 'scenario 4: B does not see A''s sessions');
select pg_temp.ok(pg_temp.n('select 1 from coach_notes') = 0, 'scenario 7: B does not see A''s notes');
select pg_temp.ok((select count(*) from coach_assessments) = 1 and (select answers->>'goal' from coach_assessments) = 'triathlon', 'scenario 7: B sees only its own intake');
update workouts set title = 'hacked' where id = 'c0a0a000-0000-0000-0000-000000000001';
reset role;
select pg_temp.ok((select title from workouts where id = 'c0a0a000-0000-0000-0000-000000000001') like 'A:%', 'B cannot change A''s session by its id');
select pg_temp.act('c0a00000-0000-0000-0000-0000000000b1');
select pg_temp.fails(format($$insert into coach_notes (athlete_id, body, company_id) values (%L, 'x', %L)$$, :'lisa', :'co_a'), 'B cannot write into A');
select pg_temp.ok(pg_temp.n('select 1 from company_clients where company_id = ''' || :'co_a' || '''') = 0, 'B does not see A''s client list');
-- every table that holds company data: B reads no row of A
do $$ declare t text; c bigint; begin
  for t in select table_name from information_schema.columns where table_schema = 'public' and column_name = 'company_id' and table_name not in ('company_members', 'company_clients', 'coach_athletes') loop
    execute format('select count(*) from public.%I where company_id = %L', t, current_setting('tb.co_a')) into c;
    if c > 0 then raise exception 'FAIL: B reads % row(s) of A in %', c, t; end if;
  end loop;
  raise notice 'ok  B reads no row of A in any company table';
end $$;
select pg_temp.act('c0a00000-0000-0000-0000-0000000000a1');
select pg_temp.ok(pg_temp.n('select 1 from workouts where title = ''B: run''') = 0, 'A does not see B''s sessions');

-- own training: shared per company with a switch (on by default, as it always was); she turns it off for B
select pg_temp.ok(pg_temp.n('select 1 from workouts where title = ''My own run''') = 1, 'own training is shared with A by default');
select pg_temp.act('c0a00000-0000-0000-0000-0000000000c1');
select set_coach_sharing(:'link_b', false);
select pg_temp.act('c0a00000-0000-0000-0000-0000000000a2');
select pg_temp.ok(pg_temp.n('select 1 from workouts where title = ''My own run''') = 1, 'shared with A: every coach of A sees it');
select pg_temp.act('c0a00000-0000-0000-0000-0000000000b1');
select pg_temp.ok(pg_temp.n('select 1 from workouts where title = ''My own run''') = 0, 'not shared with B: B does not');

-- scenario 8: a2 also takes Lisa on; one client, two coaches in A
select pg_temp.act('c0a00000-0000-0000-0000-0000000000a2');
insert into coach_athletes (coach_id, athlete_id, company_id, status) values ('c0a00000-0000-0000-0000-0000000000a2', :'lisa', :'co_a', 'active');
reset role;
select pg_temp.ok((select count(*) from coach_athletes where athlete_id = :'lisa' and company_id = :'co_a' and status = 'active') = 2, 'scenario 8: two coaches for one client in A');
select pg_temp.ok((select count(*) from company_clients where athlete_id = :'lisa' and company_id = :'co_a') = 1, 'still one client profile at A');
select pg_temp.act('c0a00000-0000-0000-0000-0000000000b1');
select pg_temp.fails(format($$insert into coach_athletes (coach_id, athlete_id, company_id, status) values ('c0a00000-0000-0000-0000-0000000000b1', %L, %L, 'active')$$, :'lisa', :'co_a'), 'B cannot attach itself to A''s client');

-- scenarios 12 and 13: a1 leaves A; her sessions and notes stay with A and a2
select pg_temp.act('c0a00000-0000-0000-0000-0000000000a1');
update company_members set status = 'inactive', left_at = now() where user_id = 'c0a00000-0000-0000-0000-0000000000a1' and company_id = :'co_a';
reset role;
update company_members set is_admin = true where user_id = 'c0a00000-0000-0000-0000-0000000000a2';   -- A names a new admin
select pg_temp.act('c0a00000-0000-0000-0000-0000000000a1');
select pg_temp.ok(pg_temp.n('select 1 from workouts where title like ''A:%''') = 0 and pg_temp.n('select 1 from coach_notes') = 0, 'scenario 12: a coach who left sees nothing anymore');
select pg_temp.act('c0a00000-0000-0000-0000-0000000000a2');
select pg_temp.ok(pg_temp.n('select 1 from workouts where title like ''A:%''') = 1 and pg_temp.n('select 1 from coach_notes') = 1, 'scenario 12/13: the history stays with A and the coach who took over');

-- someone who is no client of A sees nothing; a coach of A sees nothing of them
select pg_temp.act('c0a00000-0000-0000-0000-00000000005a');
select pg_temp.ok(pg_temp.n('select 1 from company_clients') = 0 and pg_temp.n('select 1 from workouts') = 0, 'an outsider sees nothing');
select pg_temp.ok(pg_temp.n('select 1 from companies') = 0, 'an outsider does not see the companies');

-- deactivating a company: only a platform admin; then its coaches lose access, the data stays
select pg_temp.act('c0a00000-0000-0000-0000-0000000000a2');
select pg_temp.fails(format($$update companies set status = 'inactive' where id = %L$$, :'co_a'), 'a company admin cannot deactivate the company');
update companies set name = 'Studio A' where id = :'co_a';
select pg_temp.ok((select name from companies where id = :'co_a') = 'Studio A', 'a company admin renames the company');
reset role;
insert into platform_admins (user_id) values ('c0a00000-0000-0000-0000-0000000000b1') on conflict do nothing;
select pg_temp.act('c0a00000-0000-0000-0000-0000000000b1');
update companies set status = 'inactive' where id = :'co_a';
select pg_temp.ok(pg_temp.n('select 1 from coach_notes') = 0, 'a platform admin does not read client files');
select pg_temp.act('c0a00000-0000-0000-0000-0000000000a2');
select pg_temp.ok(pg_temp.n('select 1 from workouts where title like ''A:%''') = 0, 'an inactive company''s coaches lose access');
reset role;
select pg_temp.ok((select count(*) from workouts where company_id = :'co_a') = 1, 'its data is kept');
delete from platform_admins where user_id = 'c0a00000-0000-0000-0000-0000000000b1';

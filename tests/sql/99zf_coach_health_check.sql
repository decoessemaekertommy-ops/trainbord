-- The health check filled in by the coach at the intake, before the client has the app: only for their own
-- client, only with the client's agreement; when the client changes it later, it is theirs.
\set ON_ERROR_STOP on
\set QUIET on
create or replace function pg_temp.act(u uuid) returns void language plpgsql as $$
begin perform set_config('role', 'authenticated', false); perform set_config('request.jwt.claim.sub', u::text, false); end $$;
create or replace function pg_temp.ok(cond boolean, label text) returns void language plpgsql as $$
begin if cond is not true then raise exception 'FAIL: %', label; end if; raise notice 'ok  %', label; end $$;
create or replace function pg_temp.fails(q text, label text) returns void language plpgsql as $$
begin begin execute q; exception when others then raise notice 'ok  %', label; return; end; raise exception 'FAIL: % (it worked)', label; end $$;
reset role;
insert into auth.users (id, email, raw_user_meta_data) values
 ('5cb00000-0000-0000-0000-0000000000a1', 'hc1@trainbord.test', '{"first_name":"Ann","role":"coach"}'),
 ('5cb00000-0000-0000-0000-0000000000b1', 'hc2@trainbord.test', '{"first_name":"Bo","role":"coach"}');
select pg_temp.act('5cb00000-0000-0000-0000-0000000000a1');
select create_coached_athlete('Sam', 'T', null) as aid \gset

select pg_temp.fails(format($q$insert into health_screenings (athlete_id, answers) values ('%s', '{"heart": false}')$q$, :'aid'), 'without the client''s agreement the coach cannot keep it');
insert into health_screenings (athlete_id, answers, client_agreed, entered_by)
  values (:'aid', '{"heart": false, "chest": false, "joints": true}', true, 'self');
select pg_temp.ok((select entered_by = 'coach' and any_yes from health_screenings where athlete_id = :'aid'), 'the coach fills it in with the client; the database records it was the coach');
update health_screenings set answers = '{"heart": false, "chest": false, "joints": false}' where athlete_id = :'aid';
select pg_temp.ok((select not any_yes from health_screenings where athlete_id = :'aid'), 'and can correct it');

select pg_temp.act('5cb00000-0000-0000-0000-0000000000b1');
update health_screenings set answers = '{"heart": true}', client_agreed = true where athlete_id = :'aid';
select pg_temp.fails(format($q$insert into health_screenings (athlete_id, answers, client_agreed) values ('%s', '{}', true)$q$, :'aid'), 'another coach cannot fill it in');
reset role;
select pg_temp.ok((select not any_yes from health_screenings where athlete_id = :'aid'), 'nor change it');

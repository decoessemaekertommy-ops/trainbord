-- Several sports per person; sport stays the first one, also when an older app writes only sport.
\set ON_ERROR_STOP on
\set QUIET on
create or replace function pg_temp.act(u uuid) returns void language plpgsql as $$
begin perform set_config('role', 'authenticated', false); perform set_config('request.jwt.claim.sub', u::text, false); end $$;
create or replace function pg_temp.ok(cond boolean, label text) returns void language plpgsql as $$
begin if cond is not true then raise exception 'FAIL: %', label; end if; raise notice 'ok  %', label; end $$;
create or replace function pg_temp.fails(q text, label text) returns void language plpgsql as $$
begin begin execute q; exception when others then raise notice 'ok  %', label; return; end; raise exception 'FAIL: % (it worked)', label; end $$;
reset role;
insert into auth.users (id, email, raw_user_meta_data) values ('7f100000-0000-0000-0000-0000000000c1', 'sp1@trainbord.test', '{"first_name":"Sam","role":"athlete"}');
select pg_temp.act('7f100000-0000-0000-0000-0000000000c1');
select private.my_athlete_id() as me \gset
update athletes set sports = array['running', 'strength'] where id = :'me';
select pg_temp.ok((select sport from athletes where id = :'me') = 'running', 'the first sport is the main sport');
update athletes set sport = 'hyrox' where id = :'me';
select pg_temp.ok((select sports from athletes where id = :'me') = array['hyrox', 'running', 'strength'], 'an older app setting sport keeps the others');
update athletes set sports = '{}' where id = :'me';
select pg_temp.ok((select sport from athletes where id = :'me') = '', 'none chosen: no main sport');
select pg_temp.fails(format($q$update athletes set sports = array['chess'] where id = %L$q$, :'me'), 'only known sports');
reset role;

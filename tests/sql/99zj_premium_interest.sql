-- Who asked to hear about Premium: only that person sees and changes it, the admin sees a number.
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
 ('5f500000-0000-0000-0000-0000000000a1', 'pi1@trainbord.test', '{"first_name":"A"}'), ('5f500000-0000-0000-0000-0000000000b1', 'pi2@trainbord.test', '{"first_name":"B"}');
select pg_temp.act('5f500000-0000-0000-0000-0000000000a1');
insert into premium_interest (user_id) values ('5f500000-0000-0000-0000-0000000000a1');
select pg_temp.ok((select count(*) from premium_interest) = 1, 'somebody asks to hear about it');
select pg_temp.fails($q$insert into premium_interest (user_id) values ('5f500000-0000-0000-0000-0000000000b1')$q$, 'not for somebody else');
select pg_temp.fails($q$insert into premium_interest (user_id, created_at) values ('5f500000-0000-0000-0000-0000000000a1', '2020-01-01')$q$, 'the date cannot be made up');
select pg_temp.fails('select admin_premium_interest()', 'the number is only for the platform admin');
select pg_temp.act('5f500000-0000-0000-0000-0000000000b1');
select pg_temp.ok((select count(*) from premium_interest) = 0, 'nobody sees who asked');
delete from premium_interest;
select pg_temp.act('5f500000-0000-0000-0000-0000000000a1');
select pg_temp.ok((select count(*) from premium_interest) = 1, 'nor takes it away for them');
delete from premium_interest;
select pg_temp.ok((select count(*) from premium_interest) = 0, 'and it can be taken back');
reset role;

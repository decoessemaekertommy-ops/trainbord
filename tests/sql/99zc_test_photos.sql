-- Photos with a test result: only in the result's own folder, at most four, and not for another company.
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
 ('5c500000-0000-0000-0000-0000000000a1', 'tp1@trainbord.test', '{"first_name":"Ann","role":"coach"}'),
 ('5c500000-0000-0000-0000-0000000000b1', 'tp2@trainbord.test', '{"first_name":"Bo","role":"coach"}');
select pg_temp.act('5c500000-0000-0000-0000-0000000000a1');
select create_coached_athlete('Sam', 'T', null) as aid \gset
insert into test_results (athlete_id, test, value) values (:'aid', 'sit_reach', 21) returning id as rid \gset
update test_results set photos = array[:'aid' || '/' || :'rid' || '/a.jpg'] where id = :'rid';
select pg_temp.ok((select cardinality(photos) from test_results where id = :'rid') = 1, 'a coach adds a photo to a result');
select pg_temp.fails(format($q$update test_results set photos = array['%s/%s/x.jpg'] where id = '%s'$q$, gen_random_uuid(), :'rid', :'rid'), 'a photo from another athlete''s folder is refused');
select pg_temp.fails(format($q$update test_results set photos = array['%s/%s/../x.jpg'] where id = '%s'$q$, :'aid', :'rid', :'rid'), 'a path that climbs out is refused');
select pg_temp.fails(format($q$update test_results set photos = array['%1$s/%2$s/1.jpg','%1$s/%2$s/2.jpg','%1$s/%2$s/3.jpg','%1$s/%2$s/4.jpg','%1$s/%2$s/5.jpg'] where id = '%2$s'$q$, :'aid', :'rid'), 'no more than four photos');
select pg_temp.act('5c500000-0000-0000-0000-0000000000b1');
update test_results set photos = '{}' where id = :'rid';
select pg_temp.ok((select count(*) from test_results where id = :'rid') = 0, 'a coach of another company does not see the result');
reset role;
select pg_temp.ok((select cardinality(photos) from test_results where id = :'rid') = 1, 'and cannot remove its photos');

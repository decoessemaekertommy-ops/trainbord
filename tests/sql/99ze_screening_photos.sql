-- Photos with the posture screening: only in the screening's own folder, tagged by view, and only for a screening.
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
 ('5ca00000-0000-0000-0000-0000000000a1', 'sp1@trainbord.test', '{"first_name":"Ann","role":"coach"}'),
 ('5ca00000-0000-0000-0000-0000000000b1', 'sp2@trainbord.test', '{"first_name":"Bo","role":"coach"}');
select pg_temp.act('5ca00000-0000-0000-0000-0000000000a1');
select create_coached_athlete('Sam', 'T', null) as aid \gset
insert into coach_assessments (athlete_id, kind) values (:'aid', 'screening') returning id as sid \gset
insert into coach_assessments (athlete_id, kind) values (:'aid', 'intake') returning id as iid \gset

update coach_assessments set photos = array[:'aid' || '/' || :'sid' || '/back-1.jpg', :'aid' || '/' || :'sid' || '/ohs_side-2.jpg'] where id = :'sid';
select pg_temp.ok((select cardinality(photos) from coach_assessments where id = :'sid') = 2, 'a coach adds photos per view to a screening');
select pg_temp.ok((select count(*) from coach_assessments where photos = '{}' and id = :'iid') = 1, 'other assessments start without photos');
select pg_temp.fails(format($q$update coach_assessments set photos = array['%s/%s/back-1.jpg'] where id = '%s'$q$, :'aid', :'iid', :'iid'), 'an intake cannot have photos');
select pg_temp.fails(format($q$update coach_assessments set photos = array['%s/%s/back-1.jpg'] where id = '%s'$q$, gen_random_uuid(), :'sid', :'sid'), 'a photo from another athlete''s folder is refused');
select pg_temp.fails(format($q$update coach_assessments set photos = array['%s/%s/../back-1.jpg'] where id = '%s'$q$, :'aid', :'sid', :'sid'), 'a path that climbs out is refused');
select pg_temp.fails(format($q$update coach_assessments set photos = array['%s/%s/1.jpg'] where id = '%s'$q$, :'aid', :'sid', :'sid'), 'a photo without a view is refused');
select pg_temp.fails(format($q$update coach_assessments set kind = 'review' where id = '%s'$q$, :'sid'), 'a screening with photos cannot become another kind');

select pg_temp.act('5ca00000-0000-0000-0000-0000000000b1');
update coach_assessments set photos = '{}' where id = :'sid';
reset role;
select pg_temp.ok((select cardinality(photos) from coach_assessments where id = :'sid') = 2, 'a coach of another company cannot remove the photos');

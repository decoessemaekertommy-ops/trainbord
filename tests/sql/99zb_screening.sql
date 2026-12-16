-- The posture and movement screening: a coach keeps it like the intake; the client and other coaches do not see it.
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
 ('5c400000-0000-0000-0000-0000000000a1', 'sc1@trainbord.test', '{"first_name":"Ann","role":"coach"}'),
 ('5c400000-0000-0000-0000-0000000000b1', 'sc2@trainbord.test', '{"first_name":"Bo","role":"coach"}');
select pg_temp.act('5c400000-0000-0000-0000-0000000000a1');
select create_coached_athlete('Sam', 'T', null) as aid \gset

insert into coach_assessments (athlete_id, kind, answers) values (:'aid', 'screening', '{"ohs":"Feet turn out|Heels come up","aslr_r":"Above mid-thigh (good)"}') returning id as sid \gset
select pg_temp.ok((select kind from coach_assessments where id = :'sid') = 'screening', 'a coach saves a screening');
select pg_temp.ok((select answers->>'ohs' from coach_assessments where id = :'sid') = 'Feet turn out|Heels come up', 'the ticked compensations are kept');
select pg_temp.fails($q$insert into coach_assessments (athlete_id, kind) values ((select athlete_id from coach_athletes limit 1), 'posture')$q$, 'an unknown kind is refused');

select pg_temp.act('5c400000-0000-0000-0000-0000000000b1');
select pg_temp.ok((select count(*) from coach_assessments where id = :'sid') = 0, 'a coach of another company does not see it');
reset role;

-- AI drafts: written only by the server, readable only by their owner, linkable only to the owner's own plan.
\set ON_ERROR_STOP on
\set QUIET on
create or replace function pg_temp.act(u uuid) returns void language plpgsql as $$
begin perform set_config('role', 'authenticated', false); perform set_config('request.jwt.claim.sub', u::text, false); end $$;
create or replace function pg_temp.ok(cond boolean, label text) returns void language plpgsql as $$
begin if cond is not true then raise exception 'FAIL: %', label; end if; raise notice 'ok  %', label; end $$;

reset role;
insert into auth.users (id, email, raw_user_meta_data) values
 ('c8000000-0000-0000-0000-000000000001', 'c8@trainbord.test', '{"first_name":"Jo","role":"coach"}'),
 ('c8000000-0000-0000-0000-000000000002', 'x8@trainbord.test', '{"first_name":"Eva","role":"coach"}');
-- the edge function (service role = superuser here) stores a draft
insert into ai_generations (id, user_id, status, draft) values
 ('a8000000-0000-0000-0000-000000000001', 'c8000000-0000-0000-0000-000000000001', 'ok', '{"title":"Test"}');

select pg_temp.act('c8000000-0000-0000-0000-000000000001');
select pg_temp.ok((select count(*) from ai_generations) = 1, 'owner reads own draft');
do $$ begin
  insert into ai_generations (user_id) values (auth.uid());
  raise exception 'FAIL: user inserted a draft';
exception when insufficient_privilege then raise notice 'ok  users cannot write drafts (rate limit cannot be bypassed)'; end $$;
do $$ begin
  update ai_generations set draft = '{}' where true;
  raise exception 'FAIL: user changed a draft';
exception when insufficient_privilege then raise notice 'ok  users cannot change the draft itself'; end $$;
insert into plans (id, title) values ('b8000000-0000-0000-0000-000000000001', 'Mijn AI plan');
update ai_generations set saved_plan_id = 'b8000000-0000-0000-0000-000000000001';
select pg_temp.ok((select saved_plan_id from ai_generations) is not null, 'owner links draft to own plan');

select pg_temp.act('c8000000-0000-0000-0000-000000000002');
select pg_temp.ok((select count(*) from ai_generations) = 0, 'other user sees no drafts');
insert into plans (id, title) values ('b8000000-0000-0000-0000-000000000002', 'Ander plan');
select pg_temp.act('c8000000-0000-0000-0000-000000000001');
do $$ begin
  update ai_generations set saved_plan_id = 'b8000000-0000-0000-0000-000000000002';
  raise exception 'FAIL: linked to someone else''s plan';
exception when insufficient_privilege or check_violation then raise notice 'ok  cannot link to another user''s plan'; end $$;
reset role;

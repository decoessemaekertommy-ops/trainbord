\set ON_ERROR_STOP on
begin;
insert into auth.users (id, email) values ('60b00000-0000-0000-0000-0000000000c1', 'hc@trainbord.test'), ('60b00000-0000-0000-0000-0000000000c2', 'ho@trainbord.test');
insert into public.athletes (id, first_name) values ('60b00000-0000-0000-0000-0000000000a1', 'Height');
insert into public.companies (id, name) values ('60b00000-0000-0000-0000-0000000000d1', 'Height gym');
insert into public.company_members (company_id, user_id, status) values ('60b00000-0000-0000-0000-0000000000d1', '60b00000-0000-0000-0000-0000000000c1', 'active');
insert into public.company_clients (company_id, athlete_id, status) values ('60b00000-0000-0000-0000-0000000000d1', '60b00000-0000-0000-0000-0000000000a1', 'active');
select set_config('request.jwt.claim.sub', '60b00000-0000-0000-0000-0000000000c1', true);
set local role authenticated;
select save_client_profile('60b00000-0000-0000-0000-0000000000a1', '{"height_cm":178,"sports":[],"equipment":[],"training_days":[]}');
do $$ begin assert (select height_cm from athletes where id = '60b00000-0000-0000-0000-0000000000a1') = 178, 'height is kept'; end $$;
select save_client_profile('60b00000-0000-0000-0000-0000000000a1', '{"sports":[],"equipment":[],"training_days":[]}');
select save_client_profile('60b00000-0000-0000-0000-0000000000a1', '{"height_cm":17,"sports":[],"equipment":[],"training_days":[]}');
do $$ begin assert (select height_cm from athletes where id = '60b00000-0000-0000-0000-0000000000a1') = 178, 'without a good height the old one stays'; end $$;
select set_config('request.jwt.claim.sub', '60b00000-0000-0000-0000-0000000000c2', true);
do $$ begin perform save_client_profile('60b00000-0000-0000-0000-0000000000a1', '{"height_cm":190}'); raise exception 'open'; exception when insufficient_privilege then null; end $$;
rollback;

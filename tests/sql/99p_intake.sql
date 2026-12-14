-- One intake per company: scenarios 7, 9 and 10 of the multi-company brief.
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
 ('c1e00000-0000-0000-0000-0000000000a1', 'iea1@trainbord.test', '{"first_name":"Ivo","role":"coach"}'),
 ('c1e00000-0000-0000-0000-0000000000a2', 'iea2@trainbord.test', '{"first_name":"Ines","role":"coach"}'),
 ('c1e00000-0000-0000-0000-0000000000b1', 'ieb1@trainbord.test', '{"first_name":"Bram","role":"coach"}'),
 ('c1e00000-0000-0000-0000-0000000000c1', 'iec1@trainbord.test', '{"first_name":"Lies","role":"athlete"}');
select private.ensure_coach_company('c1e00000-0000-0000-0000-0000000000a1') as co_a \gset
select private.ensure_coach_company('c1e00000-0000-0000-0000-0000000000b1') as co_b \gset
insert into company_members (company_id, user_id, coach_code) values (:'co_a', 'c1e00000-0000-0000-0000-0000000000a2', private.new_coach_code('Ines'));
select coach_code as code_a1 from company_members where user_id = 'c1e00000-0000-0000-0000-0000000000a1' \gset
select coach_code as code_b1 from company_members where user_id = 'c1e00000-0000-0000-0000-0000000000b1' \gset
select pg_temp.ok((select count(*) from intake_questions where company_id = :'co_a' and coach_id is null) = 21, 'a new company starts with the standard intake (21 questions)');

-- Lies joins A through Ivo, and B through Bram
select pg_temp.act('c1e00000-0000-0000-0000-0000000000c1');
select redeem_code(:'code_a1') is not null as x \gset
select redeem_code(:'code_b1') is not null as x \gset
select id as lies from athletes where user_id = 'c1e00000-0000-0000-0000-0000000000c1' \gset
select pg_temp.ok((intake_status(:'co_a'))->>'required_left' = '9', 'at A: 9 required questions to answer');

-- scenario 9: Ines (A) adds an extra question; it is for the clients she follows, not for Lies yet
select pg_temp.act('c1e00000-0000-0000-0000-0000000000a2');
insert into intake_questions (template_id, company_id, coach_id, section, label, kind)
select id, company_id, 'c1e00000-0000-0000-0000-0000000000a2', 'Questions from Ines', 'Which swim strokes do you know?', 'text' from intake_templates where company_id = :'co_a';
select pg_temp.fails(format($$insert into intake_questions (template_id, company_id, section, label, kind) select id, company_id, 'x', 'base?', 'text' from intake_templates where company_id = %L$$, :'co_a'), 'a coach who is not admin cannot change the base intake');
select pg_temp.act('c1e00000-0000-0000-0000-0000000000c1');
select pg_temp.ok((select count(*) from intake_questions where company_id = :'co_a') = 21, 'scenario 9: Ines''s question is not asked of a client she does not follow');
select pg_temp.act('c1e00000-0000-0000-0000-0000000000a2');
insert into coach_athletes (coach_id, athlete_id, company_id, status) values ('c1e00000-0000-0000-0000-0000000000a2', :'lies', :'co_a', 'active');
select pg_temp.act('c1e00000-0000-0000-0000-0000000000c1');
select pg_temp.ok((select count(*) from intake_questions where company_id = :'co_a') = 22, 'scenario 9: once Ines follows her, Lies gets her extra question');

-- scenario 10: she answers; answered questions are not asked again, a changed answer stays one answer
insert into intake_responses (company_id, athlete_id, question_id, value)
select :'co_a', :'lies', id, case kind when 'yesno' then 'false'::jsonb when 'scale' then '3'::jsonb else '"x"'::jsonb end
  from intake_questions where company_id = :'co_a' and required;
select pg_temp.ok((intake_status(:'co_a'))->>'required_left' = '0', 'scenario 10: nothing required left at A');
insert into intake_responses (company_id, athlete_id, question_id, value)
select :'co_a', :'lies', id, '"run 10 km"' from intake_questions where company_id = :'co_a' and position = 10
on conflict (company_id, athlete_id, question_id) do update set value = excluded.value;
select pg_temp.ok((select count(*) from intake_responses where athlete_id = :'lies' and company_id = :'co_a') = 9, 'scenario 10: still one answer per question');
select pg_temp.ok((intake_status(:'co_b'))->>'required_left' = '9', 'B''s intake is separate: still to do there');
select pg_temp.fails(format($$insert into intake_responses (company_id, athlete_id, question_id, value) select %L, %L, id, '"x"' from intake_questions where company_id = %L limit 1$$, :'co_b', :'lies', :'co_a'), 'an answer cannot be filed under another company');

-- scenario 7: B sees nothing of A's intake; A's other coach sees it
select pg_temp.act('c1e00000-0000-0000-0000-0000000000b1');
select pg_temp.ok((select count(*) from intake_responses) = 0, 'scenario 7: B does not see A''s intake answers');
select pg_temp.ok((select count(*) from intake_questions where company_id = :'co_a') = 0, 'nor A''s questions');
select pg_temp.ok((intake_status(:'co_a', :'lies'))->>'total' = '0', 'B gets no intake status for A');
select pg_temp.act('c1e00000-0000-0000-0000-0000000000a2');
select pg_temp.ok((select count(*) from intake_responses where athlete_id = :'lies') = 9, 'every coach of A sees her answers');
select pg_temp.ok((intake_status(:'co_a', :'lies'))->>'required_left' = '0', 'and her intake status');

-- a question switched off keeps its answers, and is not asked any more
select pg_temp.act('c1e00000-0000-0000-0000-0000000000a1');
update intake_questions set active = false where company_id = :'co_a' and position = 10;
select pg_temp.act('c1e00000-0000-0000-0000-0000000000c1');
select pg_temp.ok((select count(*) from intake_questions where company_id = :'co_a' and position = 10) = 0, 'a switched-off question is not asked');
select pg_temp.ok((select count(*) from intake_responses where company_id = :'co_a') = 9, 'its answer is kept');
reset role;

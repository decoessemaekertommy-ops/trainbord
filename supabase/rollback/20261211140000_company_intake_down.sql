-- Rollback of 20261211140000_company_intake.sql (intake per company).
-- Lost: intake questions, extra questions of coaches and the answers. health_screenings, where the old answers came from, is untouched.
begin;
drop trigger if exists company_intake on public.companies;
drop table if exists public.intake_responses, public.intake_questions, public.intake_templates;
drop function if exists public.intake_status(uuid, uuid), private.question_for(uuid, uuid), private.on_company_created(), private.ensure_intake_template(uuid);
drop function if exists private.check_intake_response(), private.check_intake_question();
do $$ begin if to_regclass('supabase_migrations.schema_migrations') is not null then delete from supabase_migrations.schema_migrations where version = '20261211140000'; end if; end $$;
commit;

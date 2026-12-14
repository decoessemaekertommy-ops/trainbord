-- Rollback of 20261212130000_guardian_consent.sql (minors). Run the later down scripts first, if any.
-- Lost: birth dates and parents' agreements. Nothing else changes.
begin;
do $$ declare t text; begin
  foreach t in array array['body_metrics', 'check_ins', 'health_daily', 'health_screenings', 'health_workouts', 'readiness', 'intake_responses', 'coach_assessments'] loop
    if to_regclass('public.' || t) is not null then execute format('drop trigger if exists guard_minor_health on public.%I', t); end if;
  end loop;
end $$;
drop trigger if exists guard_minor_client on public.company_clients;
drop trigger if exists guard_birth_date on public.profiles;
drop function if exists public.client_guardian_status(uuid), public.withdraw_guardian_consent(text), public.give_guardian_consent(text, text, text, boolean),
  public.guardian_request_info(text), public.request_guardian_consent(), public.my_guardian_status(),
  private.guardian_row(text), private.guard_minor_client(), private.guard_minor_health(), private.health_allowed(uuid),
  private.guardian_ok(uuid, boolean), private.guard_birth_date(), private.age_of(uuid);
drop table if exists public.guardian_consents;
alter table public.profiles drop column if exists birth_date;
do $$ begin if to_regclass('supabase_migrations.schema_migrations') is not null then delete from supabase_migrations.schema_migrations where version = '20261212130000'; end if; end $$;
commit;

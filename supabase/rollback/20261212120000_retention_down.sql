-- Rollback of 20261212120000_retention.sql: stops the nightly wiping. Nothing already wiped comes back.
begin;
do $$ begin
  if to_regclass('cron.job') is not null then
    if exists (select 1 from cron.job where jobname = 'trainbord-retention') then perform cron.unschedule('trainbord-retention'); end if;
  end if;
end $$;
drop function if exists private.apply_retention(timestamptz);
drop trigger if exists stamp_deactivated on public.companies;
drop function if exists private.stamp_deactivated();
alter table public.companies drop column if exists deactivated_at;
do $$ begin if to_regclass('supabase_migrations.schema_migrations') is not null then delete from supabase_migrations.schema_migrations where version = '20261212120000'; end if; end $$;
commit;

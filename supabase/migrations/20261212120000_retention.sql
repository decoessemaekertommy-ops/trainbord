-- Retention (decided 2026-12-12):
--   a company deactivated for 12 months: its data is wiped. What clients did themselves stays theirs: completed sessions
--   and measurements are kept in their own account, without the company. Planned sessions, notes, assessments,
--   intake answers, passes, classes, codes, team and client lists go. Profiles a coach made for people who never
--   made an account, and who are not with anyone else, go too.
--   attempts to use a code (code_redemptions, kept against abuse): wiped after 6 months.
-- Runs every night (pg_cron). Activating a company again within the 12 months keeps everything.

alter table public.companies add column deactivated_at timestamptz;
update public.companies set deactivated_at = now() where status = 'inactive' and deactivated_at is null;   -- a full 12 months from today

create or replace function private.stamp_deactivated() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.status is distinct from old.status then
    new.deactivated_at := case when new.status = 'inactive' then now() end;
  end if;
  return new;
end $$;
create trigger stamp_deactivated before update of status on public.companies for each row execute function private.stamp_deactivated();

create or replace function private.apply_retention(p_now timestamptz default now()) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare c record; n_companies int := 0; n_codes int; orphans uuid[];
begin
  perform set_config('trainbord.internal', 'on', true);
  for c in select id from public.companies where status = 'inactive' and deactivated_at < p_now - interval '12 months' loop
    -- profiles that only existed for this company: no account, made by a coach, not with any other company
    select coalesce(array_agg(a.id), '{}') into orphans
      from public.company_clients cc join public.athletes a on a.id = cc.athlete_id
     where cc.company_id = c.id and a.user_id is null
       and not exists (select 1 from public.company_clients o where o.athlete_id = a.id and o.company_id <> c.id)
       and not exists (select 1 from public.coach_athletes l where l.athlete_id = a.id and l.company_id is distinct from c.id);
    -- the person's own: completed sessions and measurements stay in their account, without the company
    update public.workouts set company_id = null where company_id = c.id and status = 'completed';
    update public.test_results set company_id = null where company_id = c.id;
    delete from public.workouts where company_id = c.id;              -- planned and skipped sessions
    delete from public.plan_assignments where company_id = c.id
       and not exists (select 1 from public.workouts w where w.assignment_id = plan_assignments.id);
    delete from public.workout_videos where company_id = c.id;
    delete from public.companies where id = c.id;                     -- cascades: team, clients, links, notes, intake, …
    delete from public.athletes where id = any(orphans);
    n_companies := n_companies + 1;
  end loop;
  delete from public.code_redemptions where created_at < p_now - interval '6 months';
  get diagnostics n_codes = row_count;
  perform set_config('trainbord.internal', 'off', true);
  return jsonb_build_object('companies', n_companies, 'code_attempts', n_codes);
end $$;
revoke all on function private.apply_retention(timestamptz) from public, anon, authenticated;

do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('trainbord-retention', '41 3 * * *', 'select private.apply_retention()');
  end if;
end $$;

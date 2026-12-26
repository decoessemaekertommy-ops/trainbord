-- undo 20261226170000_coached_program_view.sql
create or replace function private.can_read_workout(p_workout uuid) returns boolean
language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.workouts w where w.id = p_workout
                 and private.can_read_workout_row(w.athlete_id, w.coach_id, w.company_id))
$$;
create or replace function private.can_write_workout(p_workout uuid) returns boolean
language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.workouts w where w.id = p_workout
                 and (private.is_self(w.athlete_id) or private.coaches_row(w.company_id, w.athlete_id)))
$$;
create or replace function private.can_see_plan(p_plan uuid) returns boolean
language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.plans p where p.id = p_plan
                   and (p.owner_id = (select auth.uid()) or (p.is_public and p.archived_at is null)
                        or (p.company_id is not null and private.is_company_coach(p.company_id))))
      or exists (select 1 from public.plan_assignments pa
                 where pa.plan_id = p_plan and pa.status = 'active' and private.can_see_athlete(pa.athlete_id))
$$;
create or replace function private.plan_week_open(p_plan uuid, p_week integer) returns boolean
language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.plans p where p.id = p_plan and (
           p.owner_id = (select auth.uid())
           or (p.company_id is not null and private.is_company_coach(p.company_id))
           or (p.is_public and p.archived_at is null and (coalesce(p_week, 1) <= 1 or private.has_premium()))))
      or exists (select 1 from public.plan_assignments pa
                 where pa.plan_id = p_plan and pa.status = 'active' and private.can_see_athlete(pa.athlete_id)
                   and (coalesce(p_week, 1) <= 1 or private.assignment_full(pa.id)))
$$;
do $$
declare d text; n text;
begin
  d := pg_get_functiondef('public.export_my_data()'::regprocedure);
  n := replace(d, 'join public.workouts w on w.id = e.workout_id where w.athlete_id = aid and not private.session_hidden(w.id))', 'join public.workouts w on w.id = e.workout_id where w.athlete_id = aid)');
  if n = d then raise exception 'export_my_data changed'; end if;
  execute n;
  select pg_get_functiondef(p.oid) into d from pg_proc p where p.proname = 'import_health' and p.pronamespace = 'public'::regnamespace;
  n := replace(d, 'ended_at = en, updated_at = now() where id = hit and not private.session_hidden(hit);', 'ended_at = en, updated_at = now() where id = hit;');
  if n = d then raise exception 'import_health changed'; end if;
  execute n;
  -- a lighter workout also goes into the session when the coach starts it
  d := pg_get_functiondef('public.apply_next_adjust(uuid)'::regprocedure);
  n := replace(d, 'or not (private.is_self(ath) or exists (select 1 from public.workouts w where w.id = p_workout and private.coaches_row(w.company_id, w.athlete_id))) then', 'or not private.is_self(ath) then');
  if n = d then raise exception 'apply_next_adjust changed'; end if;
  execute n;
end $$;
drop trigger if exists guard_coached_status on public.workouts;
drop trigger if exists guard_show_program on public.company_clients;
drop function if exists private.guard_coached_status(), private.guard_show_program(), public.my_coached_programs(), public.hidden_content(public.workouts), private.session_hidden(uuid), private.program_hidden(uuid, uuid);
alter table public.company_clients drop column if exists show_program;

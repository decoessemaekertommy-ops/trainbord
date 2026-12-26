-- Clients who train with a coach do not see their program or the workouts the coach will give them; they see them once
-- done. A workout the coach gives them to do alone (format 'self') stays open. The coach can open it all per client.
alter table public.company_clients add column if not exists show_program boolean not null default false;
comment on column public.company_clients.show_program is 'The client may see the program and the sessions with the coach beforehand';

-- true when the signed-in person is this client, and their coach keeps the program to themselves
create or replace function private.program_hidden(p_company uuid, p_athlete uuid) returns boolean
language sql stable security definer set search_path to '' as $$
  select p_company is not null and private.is_self(p_athlete) and not private.is_company_coach(p_company)
     and not exists (select 1 from public.company_clients c where c.company_id = p_company and c.athlete_id = p_athlete and c.show_program)
$$;
create or replace function private.session_hidden(p_workout uuid) returns boolean
language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.workouts w where w.id = p_workout and w.format <> 'self' and w.purpose is null
                    and w.status <> 'completed' and private.program_hidden(w.company_id, w.athlete_id))
$$;
revoke all on function private.program_hidden(uuid, uuid), private.session_hidden(uuid) from public, anon;
grant execute on function private.program_hidden(uuid, uuid), private.session_hidden(uuid) to authenticated;

-- a column the app can ask for with a session: is its content closed for me?
create or replace function public.hidden_content(w public.workouts) returns boolean
language sql stable security definer set search_path to '' as $$
  select w.format <> 'self' and w.purpose is null and w.status <> 'completed' and private.program_hidden(w.company_id, w.athlete_id)
$$;
revoke all on function public.hidden_content(public.workouts) from public, anon;
grant execute on function public.hidden_content(public.workouts) to authenticated;

-- exercises, sets, run data and the program workout behind a session all go through these two
create or replace function private.can_read_workout(p_workout uuid) returns boolean
language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.workouts w where w.id = p_workout
                 and private.can_read_workout_row(w.athlete_id, w.coach_id, w.company_id))
     and not private.session_hidden(p_workout)
$$;
create or replace function private.can_write_workout(p_workout uuid) returns boolean
language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.workouts w where w.id = p_workout
                 and (private.is_self(w.athlete_id) or private.coaches_row(w.company_id, w.athlete_id)))
     and not private.session_hidden(p_workout)
$$;

create or replace function private.can_see_plan(p_plan uuid) returns boolean
language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.plans p where p.id = p_plan
                   and (p.owner_id = (select auth.uid()) or (p.is_public and p.archived_at is null)
                        or (p.company_id is not null and private.is_company_coach(p.company_id))))
      or exists (select 1 from public.plan_assignments pa
                 where pa.plan_id = p_plan and pa.status = 'active' and private.can_see_athlete(pa.athlete_id)
                   and not private.program_hidden(pa.company_id, pa.athlete_id))
$$;
create or replace function private.plan_week_open(p_plan uuid, p_week integer) returns boolean
language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.plans p where p.id = p_plan and (
           p.owner_id = (select auth.uid())
           or (p.company_id is not null and private.is_company_coach(p.company_id))
           or (p.is_public and p.archived_at is null and (coalesce(p_week, 1) <= 1 or private.has_premium()))))
      or exists (select 1 from public.plan_assignments pa
                 where pa.plan_id = p_plan and pa.status = 'active' and private.can_see_athlete(pa.athlete_id)
                   and not private.program_hidden(pa.company_id, pa.athlete_id)
                   and (coalesce(p_week, 1) <= 1 or private.assignment_full(pa.id)))
$$;

-- the client cannot open it themselves: not with the switch, and not by marking the session as done
create or replace function private.guard_show_program() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  if new.show_program is distinct from old.show_program and (select auth.uid()) is not null
     and current_setting('trainbord.internal', true) is distinct from 'on' and not private.is_company_coach(old.company_id) then
    raise exception 'Only the coach decides what the client sees of the program' using errcode = '42501';
  end if;
  return new;
end $$;
drop trigger if exists guard_show_program on public.company_clients;
create trigger guard_show_program before update of show_program on public.company_clients for each row execute function private.guard_show_program();

create or replace function private.guard_coached_status() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  if (select auth.uid()) is null or current_setting('trainbord.system', true) = 'on' then return new; end if;
  if old.format <> 'self' and old.purpose is null and private.program_hidden(old.company_id, old.athlete_id)
     and (new.status is distinct from old.status or new.purpose is distinct from old.purpose or new.company_id is distinct from old.company_id) then
    raise exception 'Your coach starts and finishes this session' using errcode = '42501';
  end if;
  return new;
end $$;
drop trigger if exists guard_coached_status on public.workouts;
create trigger guard_coached_status before update on public.workouts for each row execute function private.guard_coached_status();

-- a watch that recorded the session does not finish it for the coach; the export leaves out what is still closed
do $$
declare d text; n text;
begin
  d := pg_get_functiondef('public.export_my_data()'::regprocedure);
  n := replace(d, 'join public.workouts w on w.id = e.workout_id where w.athlete_id = aid)', 'join public.workouts w on w.id = e.workout_id where w.athlete_id = aid and not private.session_hidden(w.id))');
  if n = d then raise exception 'export_my_data changed'; end if;
  execute n;
  select pg_get_functiondef(p.oid) into d from pg_proc p where p.proname = 'import_health' and p.pronamespace = 'public'::regnamespace;
  n := replace(d, 'ended_at = en, updated_at = now() where id = hit;', 'ended_at = en, updated_at = now() where id = hit and not private.session_hidden(hit);');
  if n = d then raise exception 'import_health changed'; end if;
  execute n;
  -- a lighter workout also goes into the session when the coach starts it
  d := pg_get_functiondef('public.apply_next_adjust(uuid)'::regprocedure);
  n := replace(d, 'or not private.is_self(ath) then', 'or not (private.is_self(ath) or exists (select 1 from public.workouts w where w.id = p_workout and private.coaches_row(w.company_id, w.athlete_id))) then');
  if n = d then raise exception 'apply_next_adjust changed'; end if;
  execute n;
end $$;

-- what a client does see of a closed program: where they are in it, not what is in it
create or replace function public.my_coached_programs() returns jsonb
language sql stable security definer set search_path to '' as $$
  select jsonb_build_object(
    'closed', exists (select 1 from public.athletes a join public.company_clients c on c.athlete_id = a.id
                       where a.user_id = (select auth.uid()) and c.status <> 'ended' and private.program_hidden(c.company_id, a.id)),
    'programs', coalesce((select jsonb_agg(jsonb_build_object('id', pa.id, 'start_date', pa.start_date,
        'weeks', coalesce(p.duration_weeks, (select max(pw.week) from public.plan_workouts pw where pw.plan_id = p.id)),
        'phases', (select coalesce(jsonb_agg(jsonb_build_object('week', x.week, 'phase', x.phase) order by x.week), '[]') from
                     (select pw.week, max(pw.phase) phase from public.plan_workouts pw where pw.plan_id = p.id and pw.week is not null and pw.phase is not null group by pw.week) x),
        'total', (select count(*) from public.plan_workouts pw where pw.plan_id = p.id),
        'done', (select count(distinct w.plan_workout_id) from public.workouts w where w.assignment_id = pa.id and w.status = 'completed')) order by pa.start_date desc)
      from public.athletes a join public.plan_assignments pa on pa.athlete_id = a.id and pa.status = 'active' join public.plans p on p.id = pa.plan_id
     where a.user_id = (select auth.uid()) and private.program_hidden(pa.company_id, a.id)), '[]'))
$$;
revoke all on function public.my_coached_programs() from public, anon;
grant execute on function public.my_coached_programs() to authenticated;

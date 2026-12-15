-- Saved workouts, mine and the team's.
--   Two kinds of saved workouts exist: one made by the generator ("Save": a plan_workout without a program) and
--   one built by hand ("Build your own": own_workouts). Both stay the coach's own until they share them with a
--   company they coach in (company_id). Colleague coaches there can read them, and plan a generator workout for
--   their clients; only the maker edits or deletes. Nothing existing changes: company_id starts empty everywhere.

-- 1. columns
alter table public.plan_workouts add column company_id uuid references public.companies (id) on delete set null;
alter table public.plan_workouts add constraint plan_workouts_share_standalone check (company_id is null or plan_id is null);
create index plan_workouts_company on public.plan_workouts (company_id) where company_id is not null;

alter table public.own_workouts add column company_id uuid references public.companies (id) on delete set null;
create index own_workouts_company on public.own_workouts (company_id) where company_id is not null;

-- 2. only the maker, as a coach of that company, may share with it
create or replace function private.check_owner_company() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.company_id is not null and (tg_op = 'INSERT' or new.company_id is distinct from old.company_id)
     and (select auth.uid()) is not null and current_setting('trainbord.internal', true) is distinct from 'on'
     and not (new.owner_id = (select auth.uid()) and private.is_company_coach(new.company_id)) then
    raise exception 'not_your_company' using errcode = '42501';
  end if;
  return new;
end $$;
revoke all on function private.check_owner_company() from public, anon;
create trigger check_plan_workout_company before insert or update of company_id on public.plan_workouts
  for each row execute function private.check_owner_company();
create trigger check_own_workout_company before insert or update of company_id on public.own_workouts
  for each row execute function private.check_owner_company();

-- 3. reading: colleague coaches see what was shared with their company (items follow through pi_select)
drop policy pw_select on public.plan_workouts;
create policy pw_select on public.plan_workouts for select to authenticated using (
  owner_id = (select auth.uid()) or (plan_id is not null and private.plan_week_open(plan_id, week))
  or (plan_id is null and company_id is not null and private.is_company_coach(company_id))
  or exists (select 1 from public.workouts w where w.plan_workout_id = plan_workouts.id and private.can_read_workout(w.id)));

drop policy ow_own on public.own_workouts;
create policy ow_select on public.own_workouts for select to authenticated using (
  owner_id = (select auth.uid()) or (company_id is not null and private.is_company_coach(company_id)));
create policy ow_insert on public.own_workouts for insert to authenticated with check (owner_id = (select auth.uid()));
create policy ow_update on public.own_workouts for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy ow_delete on public.own_workouts for delete to authenticated using (owner_id = (select auth.uid()));

-- 4. the list: mine and my team's, with who made it (one call, no names of other users exposed beyond colleagues)
create or replace function public.saved_workouts() returns table (
  id uuid, source text, title text, kind text, minutes int, owner_id uuid, owner_name text, company_id uuid, mine boolean, updated_at timestamptz, items int
) language sql stable security definer set search_path = '' as $$
  with me as (select (select auth.uid()) as uid)
  select pw.id, 'generator', pw.title, pw.kind::text, pw.est_minutes::int, pw.owner_id,
         nullif(trim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')), ''), pw.company_id, pw.owner_id = me.uid,
         pw.created_at, (select count(*)::int from public.plan_items i where i.plan_workout_id = pw.id)
    from public.plan_workouts pw cross join me left join public.profiles p on p.id = pw.owner_id
   where pw.plan_id is null and me.uid is not null
     and (pw.owner_id = me.uid or (pw.company_id is not null and private.is_company_coach(pw.company_id)))
  union all
  select o.id, 'own', o.title, o.kind, o.minutes::int, o.owner_id,
         nullif(trim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')), ''), o.company_id, o.owner_id = me.uid,
         o.updated_at, coalesce(jsonb_array_length(o.data -> 'blocks'), 0)
    from public.own_workouts o cross join me left join public.profiles p on p.id = o.owner_id
   where me.uid is not null and (o.owner_id = me.uid or (o.company_id is not null and private.is_company_coach(o.company_id)))
  order by 10 desc
  limit 300
$$;
revoke all on function public.saved_workouts() from public, anon;
grant execute on function public.saved_workouts() to authenticated;

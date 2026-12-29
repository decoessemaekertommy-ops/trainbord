-- Delete a program you made yourself. What clients already trained stays: a program somebody followed is put away
-- (nobody sees it in a list any more) instead of wiped, so their history keeps its link. The public catalogue is not touched here.
create or replace function public.delete_own_program(p_plan uuid) returns text
language plpgsql security definer set search_path to '' as $$
declare p public.plans;
begin
  select * into p from public.plans where id = p_plan and owner_id = (select auth.uid()) for update;
  if not found then raise exception 'program_not_yours' using errcode = '42501'; end if;
  if p.is_public then raise exception 'program_is_public' using errcode = 'P0001'; end if;
  if exists (select 1 from public.plan_assignments a where a.plan_id = p_plan)
     or exists (select 1 from public.workouts w join public.plan_workouts pw on pw.id = w.plan_workout_id where pw.plan_id = p_plan) then
    update public.plan_assignments set status = 'cancelled' where plan_id = p_plan and status = 'active';
    update public.plans set archived_at = now(), company_id = null where id = p_plan;
    return 'put_away';
  end if;
  delete from public.plans where id = p_plan;
  return 'deleted';
end $$;
revoke all on function public.delete_own_program(uuid) from public, anon;
grant execute on function public.delete_own_program(uuid) to authenticated;

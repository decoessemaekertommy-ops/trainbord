-- Program search and filters: what a program is for (goal) and how many sessions a week it has.
-- sessions_per_week is kept up to date from plan_workouts (the busiest week counts).
alter table public.plans
  add column goal text not null default '' check (goal in ('', 'strength', 'muscle', 'running', 'hyrox', 'fat_loss', 'core_mobility', 'team_sport')),
  add column sessions_per_week smallint not null default 0 check (sessions_per_week between 0 and 14);

create or replace function private.plan_sessions(p_plan uuid) returns void language sql security definer set search_path = '' as $$
  update public.plans p set sessions_per_week = coalesce((
    select max(n) from (select count(*) as n from public.plan_workouts w where w.plan_id = p_plan and w.week is not null group by w.week) c), 0)
  where p.id = p_plan
$$;
create or replace function private.plan_sessions_trigger() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op in ('INSERT', 'UPDATE') and new.plan_id is not null then perform private.plan_sessions(new.plan_id); end if;
  if tg_op in ('DELETE', 'UPDATE') and old.plan_id is not null and (tg_op = 'DELETE' or old.plan_id is distinct from new.plan_id) then perform private.plan_sessions(old.plan_id); end if;
  return null;
end $$;
create trigger plan_sessions after insert or update of plan_id, week or delete on public.plan_workouts
  for each row execute function private.plan_sessions_trigger();

-- backfill
select private.plan_sessions(id) from public.plans;
update public.plans set goal = case
  when kind = 'run' then 'running'
  when title ilike '%hyrox%' then 'hyrox'
  when title ilike '%spieropbouw%' or title ilike '%hypertrof%' then 'muscle'
  when title ilike '%afvallen%' then 'fat_loss'
  when title ilike '%core%' or kind = 'mobility' then 'core_mobility'
  when title ilike '%ploegsport%' or title ilike '%pre-season%' then 'team_sport'
  when kind = 'strength' then 'strength'
  else '' end
where goal = '';

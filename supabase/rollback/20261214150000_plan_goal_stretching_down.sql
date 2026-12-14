-- Rollback of 20261214150000_plan_goal_stretching.sql: stretching programs go back to "Core & mobility" first.
begin;
update public.plans set goal = 'core_mobility' where goal = 'stretching';
alter table public.plans drop constraint plans_goal_check;
alter table public.plans add constraint plans_goal_check
  check (goal in ('', 'strength', 'muscle', 'running', 'hyrox', 'fat_loss', 'core_mobility', 'team_sport', 'swimming', 'cycling', 'triathlon', 'speed'));
commit;

-- Hides the posture programs (who follows one keeps it) and moves them under core & mobility. The exercises stay: programs use them.
update public.plans set archived_at = now(), goal = 'core_mobility' where goal = 'posture';
alter table public.plans drop constraint plans_goal_check;
alter table public.plans add constraint plans_goal_check
  check (goal in ('', 'strength', 'muscle', 'running', 'hyrox', 'fat_loss', 'core_mobility', 'team_sport', 'swimming', 'cycling', 'triathlon', 'speed', 'stretching', 'boxing'));

-- A program goal for getting faster and jumping higher: sprinting, jumping, agility.
alter table public.plans drop constraint plans_goal_check;
alter table public.plans add constraint plans_goal_check
  check (goal in ('', 'strength', 'muscle', 'running', 'hyrox', 'fat_loss', 'core_mobility', 'team_sport', 'swimming', 'cycling', 'triathlon', 'speed'));

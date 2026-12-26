-- undo 20261226200000_athletic_build.sql (stops when someone already follows one of these programs)
delete from public.plans where is_public and goal = 'athletic';
alter table public.plans drop constraint plans_goal_check;
alter table public.plans add constraint plans_goal_check check (goal = any (array['', 'strength', 'muscle', 'running', 'hyrox', 'fat_loss', 'core_mobility', 'team_sport', 'swimming', 'cycling', 'triathlon', 'speed', 'stretching', 'boxing', 'posture']));

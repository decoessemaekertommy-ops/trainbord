-- Undo 20261215110000_boxing. Rows that use boxing keep everything but the word: sessions and classes become
-- group training, programs lose their goal, profiles lose the sport.
update public.workouts set format = 'group' where format = 'boxing';
update public.group_classes set format = 'group' where format = 'boxing';
update public.plans set goal = '' where goal = 'boxing';
update public.athletes set sports = array_remove(sports, 'boxing') where 'boxing' = any(sports);
create or replace function private.class_title(p_format text, p_title text) returns text
language sql immutable set search_path = '' as $$
  select coalesce(nullif(btrim(p_title), ''),
    case p_format when 'spinning' then 'Spinning' when 'swissjump' then 'Swiss Jump' else 'Group training' end)
$$;
alter table public.group_classes drop constraint group_classes_format_check;
alter table public.group_classes add constraint group_classes_format_check check (format in ('group', 'spinning', 'swissjump'));
alter table public.workouts drop constraint workouts_format_check;
alter table public.workouts add constraint workouts_format_check
  check (format in ('pt', 'duo', 'group', 'jumpless', 'spinning', 'swissjump', 'self'));
alter table public.plans drop constraint plans_goal_check;
alter table public.plans add constraint plans_goal_check
  check (goal in ('', 'strength', 'muscle', 'running', 'hyrox', 'fat_loss', 'core_mobility', 'team_sport', 'swimming', 'cycling', 'triathlon', 'speed', 'stretching'));
alter table public.athletes drop constraint athletes_sports_check;
alter table public.athletes add constraint athletes_sports_check
  check (sports <@ array['strength', 'running', 'hyrox', 'cycling', 'swimming', 'triathlon', 'team_sport', 'fitness', 'other']::text[] and cardinality(sports) <= 9);
alter table public.athletes drop constraint athletes_sport_check;
alter table public.athletes add constraint athletes_sport_check
  check (sport = any (array['', 'strength', 'running', 'hyrox', 'cycling', 'swimming', 'triathlon', 'team_sport', 'fitness', 'other']));

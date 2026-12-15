-- Boxing (boxfit: on pads, a bag or shadow, never against each other): a sport on the profile, a program goal,
-- and a kind of session and group class. Only lists of allowed values grow; nothing existing changes.
alter table public.athletes drop constraint athletes_sport_check;
alter table public.athletes add constraint athletes_sport_check
  check (sport = any (array['', 'strength', 'running', 'hyrox', 'cycling', 'swimming', 'triathlon', 'team_sport', 'boxing', 'fitness', 'other']));
alter table public.athletes drop constraint athletes_sports_check;
alter table public.athletes add constraint athletes_sports_check
  check (sports <@ array['strength', 'running', 'hyrox', 'cycling', 'swimming', 'triathlon', 'team_sport', 'boxing', 'fitness', 'other']::text[] and cardinality(sports) <= 10);

alter table public.plans drop constraint plans_goal_check;
alter table public.plans add constraint plans_goal_check
  check (goal in ('', 'strength', 'muscle', 'running', 'hyrox', 'fat_loss', 'core_mobility', 'team_sport', 'swimming', 'cycling', 'triathlon', 'speed', 'stretching', 'boxing'));

alter table public.workouts drop constraint workouts_format_check;
alter table public.workouts add constraint workouts_format_check
  check (format in ('pt', 'duo', 'group', 'jumpless', 'spinning', 'swissjump', 'boxing', 'self'));
alter table public.group_classes drop constraint group_classes_format_check;
alter table public.group_classes add constraint group_classes_format_check
  check (format in ('group', 'spinning', 'swissjump', 'boxing'));

create or replace function private.class_title(p_format text, p_title text) returns text
language sql immutable set search_path = '' as $$
  select coalesce(nullif(btrim(p_title), ''),
    case p_format when 'spinning' then 'Spinning' when 'swissjump' then 'Swiss Jump' when 'boxing' then 'Boxing' else 'Group training' end)
$$;

-- Sport profile of an athlete: what they train for, at which level, on which days and with what.
-- Owned by the athlete (same rules as the rest of athletes: the athlete edits it, a coach only while
-- the athlete has no account yet). Used by the coach's athlete page and later by the AI assistant.
alter table public.athletes
  add column sport           text not null default '' check (sport in ('', 'strength', 'running', 'hyrox', 'cycling', 'swimming', 'triathlon', 'team_sport', 'fitness', 'other')),
  add column level           text not null default '' check (level in ('', 'beginner', 'intermediate', 'advanced')),
  add column goal            text not null default '' check (char_length(goal) <= 300),
  add column training_days   smallint[] not null default '{}' check (training_days <@ '{1,2,3,4,5,6,7}'::smallint[]),
  add column session_minutes smallint check (session_minutes is null or session_minutes between 10 and 300),
  add column equipment       text[] not null default '{}' check (cardinality(equipment) <= 12),
  add column limitations     text not null default '' check (char_length(limitations) <= 500);

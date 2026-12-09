-- Technique videos: the athlete films an exercise, the coach watches it and writes feedback.
-- Files live in a private bucket under <athlete_id>/<workout_id>/<file>; only the athlete and their coach can read them.
create table public.workout_videos (
  id            uuid primary key default gen_random_uuid(),
  workout_id    uuid not null references public.workouts(id) on delete cascade,
  athlete_id    uuid not null references public.athletes(id) on delete cascade,
  path          text not null unique check (char_length(path) <= 300),
  exercise_name text not null default '' check (char_length(exercise_name) <= 120),
  note          text not null default '' check (char_length(note) <= 500),     -- from the athlete
  coach_comment text not null default '' check (char_length(coach_comment) <= 2000),
  commented_at  timestamptz,
  created_by    uuid default auth.uid() references auth.users(id) on delete set null,
  created_at    timestamptz not null default now()
);
create index on public.workout_videos (workout_id);
create index on public.workout_videos (athlete_id, created_at desc);
create index on public.workout_videos (created_by);
alter table public.workout_videos enable row level security;
create policy wv_select on public.workout_videos for select to authenticated using (private.can_see_athlete(athlete_id));
create policy wv_insert on public.workout_videos for insert to authenticated with check (private.can_see_athlete(athlete_id));
create policy wv_update on public.workout_videos for update to authenticated
  using (private.can_see_athlete(athlete_id)) with check (private.can_see_athlete(athlete_id));
create policy wv_delete on public.workout_videos for delete to authenticated using (private.can_see_athlete(athlete_id));
grant select, insert, update, delete on public.workout_videos to authenticated;

-- the video belongs to the session's athlete and sits in their folder; the athlete writes the note, the coach the feedback
create or replace function private.workout_video_guard() returns trigger language plpgsql set search_path = '' as $$
begin
  if not exists (select 1 from public.workouts w where w.id = new.workout_id and w.athlete_id = new.athlete_id) then
    raise exception 'This session belongs to another athlete';
  end if;
  if split_part(new.path, '/', 1) <> new.athlete_id::text or split_part(new.path, '/', 2) <> new.workout_id::text then
    raise exception 'The video is not in this session''s folder';
  end if;
  if tg_op = 'UPDATE' then
    if new.path <> old.path or new.workout_id <> old.workout_id or new.athlete_id <> old.athlete_id then raise exception 'A video cannot be moved'; end if;
    if new.coach_comment is distinct from old.coach_comment then
      if not private.is_coach_of(new.athlete_id) then raise exception 'Only the coach writes feedback'; end if;
      new.commented_at := now();
    end if;
    if new.note is distinct from old.note and not private.is_self(new.athlete_id) then raise exception 'Only the athlete writes the note'; end if;
  elsif new.coach_comment <> '' then
    raise exception 'Feedback comes after the upload';
  end if;
  return new;
end $$;
create trigger workout_video_guard before insert or update on public.workout_videos for each row execute function private.workout_video_guard();

-- training_maxes: tm_write was "for all", so every read checked two policies. Reading keeps tm_select
-- (can_see_athlete already covers the athlete and their coach); writing gets one policy per action, same rule as before.
drop policy tm_write on public.training_maxes;
create policy tm_insert on public.training_maxes for insert to authenticated
  with check (private.is_self(athlete_id) or private.is_coach_of(athlete_id));
create policy tm_update on public.training_maxes for update to authenticated
  using (private.is_self(athlete_id) or private.is_coach_of(athlete_id))
  with check (private.is_self(athlete_id) or private.is_coach_of(athlete_id));
create policy tm_delete on public.training_maxes for delete to authenticated
  using (private.is_self(athlete_id) or private.is_coach_of(athlete_id));

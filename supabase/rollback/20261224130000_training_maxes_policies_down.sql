drop policy if exists tm_insert on public.training_maxes;
drop policy if exists tm_update on public.training_maxes;
drop policy if exists tm_delete on public.training_maxes;
create policy tm_write on public.training_maxes for all to authenticated
  using (private.is_self(athlete_id) or private.is_coach_of(athlete_id))
  with check (private.is_self(athlete_id) or private.is_coach_of(athlete_id));

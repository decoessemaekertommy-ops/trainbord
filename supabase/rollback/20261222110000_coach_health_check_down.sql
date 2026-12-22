-- Rolls back 20261222110000_coach_health_check: only the client fills in the health check again.
-- Answers a coach entered stay; who entered them is no longer kept.
drop trigger if exists screening_by on public.health_screenings;
drop function if exists private.screening_by();
drop policy if exists hs_insert on public.health_screenings;
drop policy if exists hs_update on public.health_screenings;
create policy hs_insert on public.health_screenings for insert to authenticated with check (private.is_self(athlete_id));
create policy hs_update on public.health_screenings for update to authenticated
  using (private.is_self(athlete_id)) with check (private.is_self(athlete_id));
alter table public.health_screenings drop column if exists client_agreed, drop column if exists entered_by;

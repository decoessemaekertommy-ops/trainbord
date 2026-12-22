-- The health check (PAR-Q topics) filled in together with the coach at the intake, often before the client has the app.
-- The coach may now add and change the answers of their own client, but only when they confirm the client agreed
-- that these health answers are kept. Who filled it in is kept too; when the client later changes it, it is theirs.
alter table public.health_screenings
  add column entered_by text not null default 'self' check (entered_by in ('self', 'coach')),
  add column client_agreed boolean not null default false;

drop policy hs_insert on public.health_screenings;
drop policy hs_update on public.health_screenings;
create policy hs_insert on public.health_screenings for insert to authenticated
  with check (private.is_self(athlete_id) or private.is_coach_of(athlete_id));
create policy hs_update on public.health_screenings for update to authenticated
  using (private.is_self(athlete_id) or private.is_coach_of(athlete_id))
  with check (private.is_self(athlete_id) or private.is_coach_of(athlete_id));

-- whoever writes decides entered_by, not what the app sends; a coach needs the client's agreement
create or replace function private.screening_by() returns trigger language plpgsql set search_path = '' as $$
begin
  -- the server itself (no signed-in person, or an internal step) changes rows without a coach's say
  if current_setting('trainbord.internal', true) = 'on' or (select auth.uid()) is null then return new; end if;
  if private.is_self(new.athlete_id) then
    new.entered_by := 'self';
  else
    new.entered_by := 'coach';
    if not new.client_agreed then
      raise exception 'client_agreement_needed: confirm that the client agreed these health answers are kept.' using errcode = 'P0001';
    end if;
  end if;
  return new;
end $$;
create trigger screening_by before insert or update on public.health_screenings
  for each row execute function private.screening_by();

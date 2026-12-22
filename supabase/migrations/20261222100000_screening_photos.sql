-- Photos with the posture and movement screening: one or two per view (from behind, the front, the side, the overhead
-- squat from three sides, the single-leg squat), to compare later screenings with the first.
-- The files are in the private 'test-photos' bucket at <athlete_id>/<assessment_id>/<view>-<file>; this keeps their paths.
alter table public.coach_assessments add column photos text[] not null default '{}'
  check (cardinality(photos) <= 20);
-- a photo of an assessment is always in that athlete's and that assessment's folder, so the storage rules guard it;
-- only the screening has photos
create or replace function private.assessment_photos() returns trigger language plpgsql set search_path = '' as $$
declare p text;
begin
  if cardinality(new.photos) > 0 and new.kind <> 'screening' then
    raise exception 'Only a screening has photos';
  end if;
  foreach p in array new.photos loop
    if p !~ ('^' || new.athlete_id::text || '/' || new.id::text || '/[a-z_]{2,12}-[A-Za-z0-9._-]{1,80}$') then
      raise exception 'A photo of this screening must be in its own folder';
    end if;
  end loop;
  return new;
end $$;
create trigger assessment_photos before insert or update of photos, athlete_id, kind on public.coach_assessments
  for each row execute function private.assessment_photos();

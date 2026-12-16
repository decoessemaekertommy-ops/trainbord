-- Photos with a test result (how far the client reaches, how they stand), to look back on later.
-- The files are in the private 'test-photos' bucket at <athlete_id>/<result_id>/<file>; this keeps their paths.
alter table public.test_results add column photos text[] not null default '{}'
  check (cardinality(photos) <= 4);
-- a photo of a result is always in that athlete's and that result's folder, so the storage rules guard it
create or replace function private.test_result_photos() returns trigger language plpgsql set search_path = '' as $$
declare p text;
begin
  foreach p in array new.photos loop
    if p !~ ('^' || new.athlete_id::text || '/' || new.id::text || '/[A-Za-z0-9._-]{1,80}$') then
      raise exception 'A photo of this result must be in its own folder';
    end if;
  end loop;
  return new;
end $$;
create trigger test_result_photos before insert or update of photos, athlete_id on public.test_results
  for each row execute function private.test_result_photos();

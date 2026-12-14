-- More than one sport per person (strength and running, Hyrox and cycling …). `sport` stays: the first one chosen,
-- for everything that reads one main sport; a trigger keeps it equal to sports[1].
alter table public.athletes add column sports text[] not null default '{}'
  check (sports <@ array['strength', 'running', 'hyrox', 'cycling', 'swimming', 'triathlon', 'team_sport', 'fitness', 'other']::text[] and cardinality(sports) <= 9);
update public.athletes set sports = array[sport] where sport <> '' and sports = '{}';

create or replace function private.sync_main_sport() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' or new.sports is distinct from old.sports then
    new.sport := coalesce(new.sports[1], '');
  elsif new.sport is distinct from old.sport then   -- an older app writes only sport
    new.sports := case when new.sport = '' then '{}' else array[new.sport] || array_remove(old.sports, new.sport) end;
  end if;
  return new;
end $$;
create trigger sync_main_sport before insert or update of sport, sports on public.athletes
  for each row execute function private.sync_main_sport();

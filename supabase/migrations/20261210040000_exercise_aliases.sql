-- The explanation of an exercise for every name used in programs. Programs say "Back squat" or "Plank 40 s";
-- the library says "Squat met langhalter" and "Plank". A checked list links the two; there is no guessing by similarity,
-- because a wrong explanation is worse than none. Readable by everyone signed in; filled by the seed (service role).
create table public.exercise_aliases (
  alias       text primary key check (alias = lower(btrim(alias)) and char_length(alias) between 1 and 120),
  exercise_id uuid not null references public.exercises(id) on delete cascade
);
create index on public.exercise_aliases (exercise_id);
alter table public.exercise_aliases enable row level security;
create policy ea_select on public.exercise_aliases for select to authenticated using (true);
grant select on public.exercise_aliases to authenticated;

-- "Copenhagen plank 20 s" -> "copenhagen plank"; "4× 1 km lopen" -> "lopen"; "Back squat of goblet squat" -> "back squat"
create or replace function private.exercise_key(p_name text) returns text language sql immutable set search_path = '' as $$
  select btrim(split_part(btrim(regexp_replace(regexp_replace(lower(coalesce(p_name, '')),
    '\(.*?\)|\{[ms]\}|\m\d+\s*(×|x)\s*|\m\d+([.,]\d+)?\s*(s|sec|min|m|km|cal|kcal)\M', ' ', 'g'), '\s+', ' ', 'g')), ' of ', 1))
$$;

-- the library exercise for a name: exact (Dutch or English), the checked list, then both again on the cleaned name
create or replace function public.find_exercise(p_name text) returns uuid language sql stable set search_path = '' as $$
  with k as (select lower(btrim(p_name)) raw, private.exercise_key(p_name) key)
  select coalesce(
    (select e.id from public.exercises e, k where (e.owner_id is null or e.owner_id = (select auth.uid()))
       and (lower(e.name) = k.raw or lower(e.names->>'en') = k.raw) order by e.owner_id nulls last limit 1),
    (select a.exercise_id from public.exercise_aliases a, k where a.alias = k.raw),
    (select e.id from public.exercises e, k where k.key <> '' and (e.owner_id is null or e.owner_id = (select auth.uid()))
       and (lower(e.name) = k.key or lower(e.names->>'en') = k.key) order by e.owner_id nulls last limit 1),
    (select a.exercise_id from public.exercise_aliases a, k where a.alias = k.key))
$$;
revoke all on function public.find_exercise(text) from public, anon;
grant execute on function public.find_exercise(text) to authenticated;

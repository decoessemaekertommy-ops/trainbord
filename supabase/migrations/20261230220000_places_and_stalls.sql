-- Where somebody trains (at home, in the gym) and what material is there. The one used last is the current one.
create table public.training_places (
  id uuid primary key default gen_random_uuid(),
  athlete_id uuid not null references public.athletes (id) on delete cascade,
  name text not null check (name = btrim(name) and char_length(name) between 1 and 40),
  gear text[] not null default '{}' check (cardinality(gear) <= 12 and gear <@ array['gym','barbell','dumbbells','kettlebell','bands','pull_up_bar','bench','box','medicine_ball','trx','fitball']::text[]),
  used_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index on public.training_places (athlete_id);
alter table public.training_places enable row level security;
revoke all on public.training_places from public, anon, authenticated;
grant select, delete on public.training_places to authenticated;
grant insert (athlete_id, name, gear) on public.training_places to authenticated;
grant update (name, gear, used_at) on public.training_places to authenticated;
create policy tp_select on public.training_places for select to authenticated using (private.is_self(athlete_id) or private.is_coach_of(athlete_id));
create policy tp_insert on public.training_places for insert to authenticated with check (private.is_self(athlete_id) or private.is_coach_of(athlete_id));
create policy tp_update on public.training_places for update to authenticated using (private.is_self(athlete_id) or private.is_coach_of(athlete_id)) with check (private.is_self(athlete_id) or private.is_coach_of(athlete_id));
create policy tp_delete on public.training_places for delete to authenticated using (private.is_self(athlete_id) or private.is_coach_of(athlete_id));

create function private.few_places() returns trigger language plpgsql security definer set search_path to '' as $$
begin
  if (select count(*) from public.training_places p where p.athlete_id = new.athlete_id) >= 6 then raise exception 'At most 6 places' using errcode = 'check_violation'; end if;
  return new;
end $$;
revoke all on function private.few_places() from public, anon, authenticated;
create trigger few_places before insert on public.training_places for each row execute function private.few_places();

-- Lifts that stopped moving: three weeks or more, and at least three workouts, without a better estimated 1RM than before.
-- Only within the program somebody follows now: a new one starts lighter on purpose. Only of who the caller may see.
create function public.stalled_lifts(p_athletes uuid[]) returns table (athlete_id uuid, exercise_name text, best_kg numeric, best_reps integer, since date, workouts integer, rpe numeric)
language sql stable security definer set search_path to '' as $$
  with who as (select x.id from (select distinct unnest(p_athletes[1:200]) as id) x where private.is_self(x.id) or private.is_coach_of(x.id)),
  sets as (
    select w.athlete_id, w.id as wid, w.assignment_id, w.rpe, coalesce(w.ended_at, w.scheduled_at) as at, we.exercise_name, s.e1rm_kg, s.load_kg, s.reps
    from who join public.workouts w on w.athlete_id = who.id
    join public.workout_exercises we on we.workout_id = w.id
    join public.workout_sets s on s.workout_exercise_id = we.id
    where w.status = 'completed' and coalesce(w.ended_at, w.scheduled_at) between now() - interval '120 days' and now() + interval '1 day'
      and s.completed and s.kind <> 'warmup' and s.e1rm_kg > 0
      and we.exercise_name !~* '\m(jumps?|bounds?|hops?)\M|sprong'),
  latest as (select distinct on (x.athlete_id, x.exercise_name) x.athlete_id, x.exercise_name, x.assignment_id, x.at from sets x order by x.athlete_id, x.exercise_name, x.at desc),
  days as (
    select distinct on (x.athlete_id, x.exercise_name, x.wid) x.athlete_id, x.exercise_name, x.wid, x.at, x.rpe, x.e1rm_kg, x.load_kg, x.reps
    from sets x join latest l on l.athlete_id = x.athlete_id and l.exercise_name = x.exercise_name and l.assignment_id is not distinct from x.assignment_id
    order by x.athlete_id, x.exercise_name, x.wid, x.e1rm_kg desc),
  top as (select d.athlete_id, d.exercise_name, max(d.e1rm_kg) as m, max(d.at) as last_at from days d group by 1, 2),
  best as (
    select distinct on (d.athlete_id, d.exercise_name) d.athlete_id, d.exercise_name, d.at, d.load_kg, d.reps, t.last_at
    from days d join top t on t.athlete_id = d.athlete_id and t.exercise_name = d.exercise_name and d.e1rm_kg >= t.m * 0.995 order by d.athlete_id, d.exercise_name, d.at)
  select b.athlete_id, b.exercise_name, b.load_kg, b.reps::integer, (b.at at time zone 'Europe/Brussels')::date, count(d.wid)::integer, round(avg(d.rpe), 1)
  from best b join days d on d.athlete_id = b.athlete_id and d.exercise_name = b.exercise_name and d.at > b.at
  where b.last_at - b.at >= interval '20 days 12 hours' and b.last_at > now() - interval '14 days'
  group by b.athlete_id, b.exercise_name, b.load_kg, b.reps, b.at
  having count(d.wid) >= 3
  order by b.athlete_id, b.at
$$;
revoke all on function public.stalled_lifts(uuid[]) from public, anon;
grant execute on function public.stalled_lifts(uuid[]) to authenticated;

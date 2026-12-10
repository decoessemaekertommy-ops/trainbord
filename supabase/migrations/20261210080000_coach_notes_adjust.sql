-- "Make the next workout lighter" from a flag. (Coach notes use the existing coach_notes table.)

-- an adjustment the coach asked for, applied to the next program workout the athlete opens or plans
alter table public.plan_assignments add column next_adjust jsonb
  check (next_adjust is null or (jsonb_typeof(next_adjust) = 'object' and pg_column_size(next_adjust) < 4000));

/** One target made lighter: one set less (at least 1), 10% less weight, 10 points less of the 1RM, 1 RPE lower. */
create or replace function private.lighter_target(t jsonb) returns jsonb language sql immutable set search_path = '' as $$
  select t
    || case when (t->>'sets')::numeric >= 2 then jsonb_build_object('sets', (t->>'sets')::int - 1) else '{}' end
    || case when (t->>'load_kg')::numeric > 0 then jsonb_build_object('load_kg', round((t->>'load_kg')::numeric * 0.9 * 2) / 2) else '{}' end
    || case when (t->>'load_pct_1rm')::numeric > 0 then jsonb_build_object('load_pct_1rm', greatest(40, (t->>'load_pct_1rm')::numeric - 10)) else '{}' end
    || case when (t->>'rpe')::numeric > 0 then jsonb_build_object('rpe', greatest(5, (t->>'rpe')::numeric - 1)) else '{}' end
$$;

/**
 * The coach makes this athlete's next workout lighter. A workout already in the calendar (planned, not started)
 * is changed right away; otherwise the athlete's program remembers it for the next workout they plan or start.
 * Returns 'workout' or 'program', or raises when there is neither.
 */
create or replace function public.lighten_next(p_athlete uuid, p_note text default '') returns text
language plpgsql security invoker set search_path = '' as $$
declare w uuid; n int;
begin
  if not private.is_coach_of(p_athlete) then raise exception 'not your athlete' using errcode = '42501'; end if;
  if char_length(coalesce(p_note, '')) > 1000 then raise exception 'note too long'; end if;
  select id into w from public.workouts
   where athlete_id = p_athlete and status = 'planned' and started_at is null and coach_id = (select auth.uid())
     and scheduled_at >= now() - interval '1 day'
   order by scheduled_at limit 1;
  if w is not null then
    update public.workout_exercises set target = private.lighter_target(target) where workout_id = w;
    update public.workouts set coach_feedback = coalesce(nullif(p_note, ''), 'Lighter session: one set less and a bit less weight. Listen to your body.') where id = w;
    return 'workout';
  end if;
  update public.plan_assignments set next_adjust = jsonb_build_object('lighter', true, 'note', coalesce(p_note, ''))
   where athlete_id = p_athlete and status = 'active' and assigned_by = (select auth.uid());
  get diagnostics n = row_count;
  if n = 0 then raise exception 'no planned workout and no program of yours to adjust'; end if;
  return 'program';
end $$;
revoke all on function public.lighten_next(uuid, text) from public, anon;
grant execute on function public.lighten_next(uuid, text) to authenticated;

/** Called right after an athlete creates a program session: applies and clears what the coach asked for. */
create or replace function public.apply_next_adjust(p_workout uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare a uuid; adj jsonb; ath uuid;
begin
  select w.assignment_id, w.athlete_id into a, ath from public.workouts w where w.id = p_workout and w.status in ('planned', 'in_progress');
  if a is null or not private.is_self(ath) then return false; end if;
  select next_adjust into adj from public.plan_assignments where id = a for update;
  if adj is null then return false; end if;
  if (adj->>'lighter')::boolean then
    update public.workout_exercises set target = private.lighter_target(target) where workout_id = p_workout;
  end if;
  update public.workouts set coach_feedback = coalesce(nullif(adj->>'note', ''), 'Lighter session: one set less and a bit less weight. Listen to your body.') where id = p_workout;
  update public.plan_assignments set next_adjust = null where id = a;
  return true;
end $$;
revoke all on function public.apply_next_adjust(uuid) from public, anon;
grant execute on function public.apply_next_adjust(uuid) to authenticated;

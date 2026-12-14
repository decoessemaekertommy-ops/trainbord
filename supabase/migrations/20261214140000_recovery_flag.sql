-- What the last follow-up review says about recovery, for the person themselves: only "tired or not" and why,
-- never the coach's notes. Feeds the recovery advice and the nutrition hints in the app until the next review.
-- coach_assessments stay closed to the person (policy ca_all); this function reads one row server-side.
create or replace function public.my_recovery_flag()
returns table (held_on date, tired boolean, reasons text[])
language sql stable security definer set search_path = '' as $$
  with r as (
    select a.held_on, a.answers
    from public.coach_assessments a
    where a.athlete_id = private.my_athlete_id() and a.kind = 'review' and a.held_on >= current_date - 56
    order by a.held_on desc
    limit 1
  ),
  f as (
    select held_on,
      array_remove(array[
        case when (answers->>'recovery') ~ '^[0-9]+$' and (answers->>'recovery')::int <= 2 then 'slow recovery' end,
        case when (answers->>'energy') ~ '^[0-9]+$' and (answers->>'energy')::int <= 2 then 'low energy' end,
        case when (answers->>'sleep') ~ '^[0-9]+$' and (answers->>'sleep')::int <= 2 then 'bad sleep' end
      ], null) as reasons
    from r
  )
  select held_on, cardinality(reasons) > 0, reasons from f
$$;
revoke all on function public.my_recovery_flag() from public, anon;
grant execute on function public.my_recovery_flag() to authenticated;

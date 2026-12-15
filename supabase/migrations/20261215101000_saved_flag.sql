-- A session planned straight from the generator is stored as a workout without a program too, but it was not
-- "saved" by the coach: keep those out of Saved workouts. Existing rows count as saved (nothing changes for them).
alter table public.plan_workouts add column saved boolean not null default true;

create or replace function public.saved_workouts() returns table (
  id uuid, source text, title text, kind text, minutes int, owner_id uuid, owner_name text, company_id uuid, mine boolean, updated_at timestamptz, items int
) language sql stable security definer set search_path = '' as $$
  with me as (select (select auth.uid()) as uid)
  select pw.id, 'generator', pw.title, pw.kind::text, pw.est_minutes::int, pw.owner_id,
         nullif(trim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')), ''), pw.company_id, pw.owner_id = me.uid,
         pw.created_at, (select count(*)::int from public.plan_items i where i.plan_workout_id = pw.id)
    from public.plan_workouts pw cross join me left join public.profiles p on p.id = pw.owner_id
   where pw.plan_id is null and pw.saved and me.uid is not null
     and (pw.owner_id = me.uid or (pw.company_id is not null and private.is_company_coach(pw.company_id)))
  union all
  select o.id, 'own', o.title, o.kind, o.minutes::int, o.owner_id,
         nullif(trim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')), ''), o.company_id, o.owner_id = me.uid,
         o.updated_at, coalesce(jsonb_array_length(o.data -> 'blocks'), 0)
    from public.own_workouts o cross join me left join public.profiles p on p.id = o.owner_id
   where me.uid is not null and (o.owner_id = me.uid or (o.company_id is not null and private.is_company_coach(o.company_id)))
  order by 10 desc
  limit 300
$$;
grant execute on function public.saved_workouts() to authenticated;

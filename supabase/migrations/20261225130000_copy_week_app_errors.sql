-- Copy a week of a program to other weeks, all at once or not at all. Runs with the coach's own rights (only their own programs);
-- weeks that already have workouts are left alone. Returns the weeks that were filled.
create or replace function public.copy_week(p_plan uuid, p_from int, p_first int, p_last int) returns int[]
language plpgsql set search_path = '' as $$
declare w record; n int; new_w uuid; filled int[] := '{}'; me uuid := (select auth.uid());
begin
  if me is null or not exists (select 1 from public.plans p where p.id = p_plan and p.owner_id = me) then
    raise exception 'plan_not_found' using errcode = 'P0002';
  end if;
  if p_first is null or p_last is null or p_first < 1 or p_last > 104 or p_last < p_first then raise exception 'bad_weeks' using errcode = '22023'; end if;
  for n in p_first..p_last loop
    continue when n = p_from or exists (select 1 from public.plan_workouts x where x.plan_id = p_plan and x.week = n);
    for w in select * from public.plan_workouts x where x.plan_id = p_plan and x.week = p_from order by x.day nulls first, x.position loop
      insert into public.plan_workouts (owner_id, plan_id, title, kind, week, day, position, est_minutes, notes, phase)
      values (me, p_plan, w.title, w.kind, n, w.day, w.position, w.est_minutes, w.notes, w.phase) returning id into new_w;
      insert into public.plan_items (plan_workout_id, position, exercise_id, exercise_name, group_label, sets, reps_min, reps_max,
                                     load_kg, load_pct_1rm, rpe, rest_s, duration_s, distance_m, pace_s_per_km, notes, tempo)
      select new_w, i.position, i.exercise_id, i.exercise_name, i.group_label, i.sets, i.reps_min, i.reps_max,
             i.load_kg, i.load_pct_1rm, i.rpe, i.rest_s, i.duration_s, i.distance_m, i.pace_s_per_km, i.notes, i.tempo
      from public.plan_items i where i.plan_workout_id = w.id;
      if filled is null or not n = any(filled) then filled := filled || n; end if;
    end loop;
  end loop;
  if cardinality(filled) > 0 then
    update public.plans set duration_weeks = greatest(coalesce(duration_weeks, 0), (select max(x) from unnest(filled) x)) where id = p_plan;
  end if;
  return filled;
end $$;
revoke all on function public.copy_week(uuid, int, int, int) from public, anon;
grant execute on function public.copy_week(uuid, int, int, int) to authenticated;

-- When the app breaks for someone, the platform admin hears it. Technical text only: no names, no answers, no ids; kept for 90 days.
create table public.app_errors (
  id      uuid primary key default gen_random_uuid(),
  at      timestamptz not null default now(),
  user_id uuid references auth.users(id) on delete cascade,   -- only to count how many people it happens to
  message text not null check (char_length(message) <= 300),
  place   text not null default '' check (char_length(place) <= 600),
  page    text not null default '' check (char_length(page) <= 120),
  device  text not null default '' check (char_length(device) <= 200)
);
create index on public.app_errors (at desc);
create index on public.app_errors (user_id);
alter table public.app_errors enable row level security;
revoke all on public.app_errors from anon, authenticated;

create or replace function public.log_app_error(p_message text, p_place text, p_page text, p_device text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid()); a record;
  clean constant text := '[0-9a-f]{8}-[0-9a-f-]{27}|[^\s@"]+@[^\s@"]+\.[a-z]{2,}';
  m text := left(regexp_replace(coalesce(p_message, ''), clean, '…', 'gi'), 300);
begin
  if me is null or btrim(m) = '' then return; end if;
  if (select count(*) from public.app_errors e where e.user_id = me and e.at > now() - interval '1 hour') >= 20 then return; end if;
  if not exists (select 1 from public.app_errors e where e.message = m and e.at > now() - interval '7 days') then
    for a in select user_id from public.platform_admins loop
      perform private.notify(a.user_id, 'app_error', 'Trainbord: fout in de app', left(split_part(coalesce(p_page, ''), '?', 1) || ' · ' || m, 200), '/app/admin');
    end loop;
  end if;
  insert into public.app_errors (user_id, message, place, page, device)
  values (me, m, left(regexp_replace(coalesce(p_place, ''), clean, '…', 'gi'), 600), left(split_part(coalesce(p_page, ''), '?', 1), 120), left(coalesce(p_device, ''), 200));
  delete from public.app_errors where at < now() - interval '90 days';
end $$;
revoke all on function public.log_app_error(text, text, text, text) from public, anon;
grant execute on function public.log_app_error(text, text, text, text) to authenticated;

create or replace function public.admin_app_errors()
returns table (message text, page text, place text, device text, times bigint, people bigint, last_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_platform_admin() then raise exception 'not_platform_admin' using errcode = '42501'; end if;
  return query
    select e.message, (array_agg(e.page order by e.at desc))[1], (array_agg(e.place order by e.at desc))[1], (array_agg(e.device order by e.at desc))[1],
           count(*), count(distinct e.user_id), max(e.at)
    from public.app_errors e where e.at > now() - interval '30 days' group by e.message order by max(e.at) desc limit 50;
end $$;
revoke all on function public.admin_app_errors() from public, anon;
grant execute on function public.admin_app_errors() to authenticated;

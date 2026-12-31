-- 1. "Something is not right": a tester tells us what went wrong, from the screen where it happened.
create table public.problem_reports (
  id uuid primary key default gen_random_uuid(), at timestamptz not null default now(),
  user_id uuid not null references auth.users(id) on delete cascade,
  message text not null check (char_length(message) between 3 and 1000), page text not null default '' check (char_length(page) <= 120),
  device text not null default '' check (char_length(device) <= 200), done_at timestamptz);
alter table public.problem_reports enable row level security;   -- no policies: only through the functions below
revoke all on public.problem_reports from anon, authenticated;
create index problem_reports_user on public.problem_reports (user_id, at);

create function public.report_problem(p_message text, p_page text, p_device text) returns void language plpgsql security definer set search_path to '' as $$
declare me uuid := (select auth.uid()); a record; m text := left(btrim(coalesce(p_message, '')), 1000); pg text := left(split_part(coalesce(p_page, ''), '?', 1), 120);
begin
  if me is null then raise exception 'not signed in' using errcode = '42501'; end if;
  if char_length(m) < 3 then raise exception 'Write in a few words what is not right.' using errcode = '22023'; end if;
  if (select count(*) from public.problem_reports r where r.user_id = me and r.at > now() - interval '1 hour') >= 10 then raise exception 'You already sent a lot of reports. Try again in an hour.' using errcode = '22023'; end if;
  insert into public.problem_reports (user_id, message, page, device) values (me, m, pg, left(coalesce(p_device, ''), 200));
  for a in select user_id from public.platform_admins loop
    perform private.notify(a.user_id, 'problem', case (select locale from public.profiles where id = a.user_id) when 'en' then 'Something is not right' when 'fr' then 'Quelque chose ne va pas' else 'Er klopt iets niet' end, left(pg || ' · ' || m, 200), '/app/admin#problems');
  end loop;
  delete from public.problem_reports where at < now() - interval '180 days';
end $$;
create function public.admin_problem_reports() returns table (id uuid, at timestamptz, who text, email text, message text, page text, device text, done_at timestamptz)
language plpgsql stable security definer set search_path to '' as $$
begin
  if not private.is_platform_admin() then raise exception 'not_platform_admin' using errcode = '42501'; end if;
  return query select r.id, r.at, btrim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')), u.email::text, r.message, r.page, r.device, r.done_at
    from public.problem_reports r join auth.users u on u.id = r.user_id left join public.profiles p on p.id = r.user_id order by (r.done_at is not null), r.at desc limit 100;
end $$;
create function public.admin_problem_done(p_id uuid, p_done boolean) returns void language plpgsql security definer set search_path to '' as $$
begin
  if not private.is_platform_admin() then raise exception 'not_platform_admin' using errcode = '42501'; end if;
  update public.problem_reports set done_at = case when p_done then now() end where id = p_id;
end $$;

-- 2. Own videos with the exercises: everybody may watch them, only the platform admin adds or removes them.
create function public.admin_set_exercise_video(p_exercise uuid, p_video text, p_poster text) returns void language plpgsql security definer set search_path to '' as $$
begin
  if not private.is_platform_admin() then raise exception 'not_platform_admin' using errcode = '42501'; end if;
  if (p_video is null) <> (p_poster is null) or p_video !~ ('^exercise-videos/' || p_exercise || '/[0-9a-f-]{36}\.mp4$') or p_poster !~ ('^exercise-videos/' || p_exercise || '/[0-9a-f-]{36}\.jpg$') then raise exception 'bad path' using errcode = '22023'; end if;
  update public.exercises set media = case when p_video is null then '{}'::jsonb else jsonb_build_object('video', p_video, 'poster', p_poster) end where id = p_exercise and owner_id is null;
  if not found then raise exception 'not found' using errcode = 'P0002'; end if;
end $$;
-- the exercises that come back in the most ready-made programs first; or what is searched for
create function public.admin_video_exercises(p_q text default '') returns table (id uuid, name text, media jsonb, plans bigint)
language plpgsql stable security definer set search_path to '' as $$
declare q text := lower(btrim(coalesce(p_q, '')));
begin
  if not private.is_platform_admin() then raise exception 'not_platform_admin' using errcode = '42501'; end if;
  return query
  with n as (select lower(btrim(i.exercise_name)) nm, w.plan_id from public.plan_items i join public.plan_workouts w on w.id = i.plan_workout_id join public.plans p on p.id = w.plan_id
             where p.is_public and p.archived_at is null and i.sets is not null group by 1, 2),
  k as (select distinct n.nm from n),
  m as (select k.nm, coalesce((select e.id from public.exercises e where e.owner_id is null and lower(e.name) = k.nm limit 1), (select a.exercise_id from public.exercise_aliases a where a.alias = k.nm limit 1)) ex from k),
  c as (select m.ex, count(distinct n.plan_id) plans from n join m on m.nm = n.nm where m.ex is not null group by 1)
  select e.id, e.name, e.media, coalesce(c.plans, 0) from public.exercises e left join c on c.ex = e.id
  where e.owner_id is null and not e.hidden and case when q = '' then c.plans > 0 else position(q in lower(e.name)) > 0 or position(q in lower(coalesce(e.names->>'en', ''))) > 0 end
  order by coalesce(c.plans, 0) desc, e.name limit 60;
end $$;

-- 3. Sunday evening: a look back at the week, for who trained lately or has something planned.
create function private.week_reviews(p_now timestamptz default now()) returns integer language plpgsql security definer set search_path to '' as $$
declare r record; n int := 0; mon timestamptz := date_trunc('week', p_now at time zone 'Europe/Brussels') at time zone 'Europe/Brussels';
begin
  for r in
    select a.user_id, coalesce(p.locale, 'nl') loc,
      (select count(*) from public.workouts w where w.athlete_id = a.id and w.purpose is null and w.status = 'completed' and coalesce(w.started_at, w.scheduled_at) >= mon and coalesce(w.started_at, w.scheduled_at) <= p_now) done
    from public.athletes a join public.profiles p on p.id = a.user_id
    where a.user_id is not null
      and exists (select 1 from public.workouts w where w.athlete_id = a.id and w.purpose is null and w.status = 'completed' and coalesce(w.started_at, w.scheduled_at) between p_now - interval '14 days' and p_now)
      and not exists (select 1 from public.athlete_pauses x where x.athlete_id = a.id and x.ended_at is null and (p_now at time zone 'Europe/Brussels')::date >= x.from_day and (p_now at time zone 'Europe/Brussels')::date < x.back_on)
      and not exists (select 1 from public.notifications x where x.user_id = a.user_id and x.kind = 'my_week' and x.created_at > p_now - interval '3 days')
  loop
    perform private.notify(r.user_id, 'my_week', case r.loc when 'fr' then 'Ta semaine en un coup d’œil' when 'en' then 'Your week at a glance' else 'Je week in beeld' end,
      case when r.done = 0 then case r.loc when 'fr' then 'Pas d’entraînement cette semaine. Regarde ce qui t’attend la semaine prochaine.' when 'en' then 'No training this week. See what is coming next week.' else 'Deze week geen training. Bekijk wat er volgende week klaarstaat.' end
      else r.done || case r.loc when 'fr' then case when r.done = 1 then ' entraînement' else ' entraînements' end || ' cette semaine. Regarde tes progrès.' when 'en' then case when r.done = 1 then ' training' else ' trainings' end || ' this week. See where you got better.'
        else case when r.done = 1 then ' training' else ' trainingen' end || ' deze week. Bekijk waar je vooruitging.' end end, '/app/week');
    n := n + 1;
  end loop;
  return n;
end $$;

revoke all on function public.report_problem(text, text, text), public.admin_problem_reports(), public.admin_problem_done(uuid, boolean), public.admin_set_exercise_video(uuid, text, text), public.admin_video_exercises(text) from public, anon;
revoke all on function private.week_reviews(timestamptz) from public, anon, authenticated;
grant execute on function public.report_problem(text, text, text), public.admin_problem_reports(), public.admin_problem_done(uuid, boolean), public.admin_set_exercise_video(uuid, text, text), public.admin_video_exercises(text) to authenticated;
select cron.schedule('trainbord-week', '0 17 * * 0', 'select private.week_reviews()');

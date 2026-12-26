-- Homework a coach gives between trainings, the days the client did it, and a short message from the coach after a training.
create table public.client_tasks (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  athlete_id uuid not null references public.athletes(id) on delete cascade,
  coach_id uuid default auth.uid() references auth.users(id) on delete set null,
  title text not null check (char_length(title) between 1 and 120),
  note text not null default '' check (char_length(note) <= 1000),
  items jsonb not null default '[]' check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) <= 12 and pg_column_size(items) <= 6000),
  per_week smallint not null default 5 check (per_week between 1 and 7),
  until date,
  ended_at timestamptz,
  created_at timestamptz not null default now()
);
create index client_tasks_athlete on public.client_tasks (athlete_id) where ended_at is null;
create index client_tasks_company on public.client_tasks (company_id);
create index client_tasks_coach on public.client_tasks (coach_id);
create table public.client_task_days (
  task_id uuid not null references public.client_tasks(id) on delete cascade,
  athlete_id uuid not null references public.athletes(id) on delete cascade,
  day date not null,
  created_at timestamptz not null default now(),
  primary key (task_id, day)
);
create index client_task_days_athlete on public.client_task_days (athlete_id);
alter table public.client_tasks enable row level security;
alter table public.client_task_days enable row level security;
revoke all on public.client_tasks, public.client_task_days from anon, authenticated;
grant select, insert, delete on public.client_tasks to authenticated;
grant update (title, note, items, per_week, until, ended_at) on public.client_tasks to authenticated;
grant select, insert, delete on public.client_task_days to authenticated;

create policy ct_select on public.client_tasks for select to authenticated using (private.is_self(athlete_id) or private.coaches_row(company_id, athlete_id));
create policy ct_insert on public.client_tasks for insert to authenticated with check (coach_id = (select auth.uid()) and private.coaches_row(company_id, athlete_id));
create policy ct_update on public.client_tasks for update to authenticated using (private.coaches_row(company_id, athlete_id)) with check (private.coaches_row(company_id, athlete_id));
create policy ct_delete on public.client_tasks for delete to authenticated using (private.coaches_row(company_id, athlete_id));
-- only the client ticks a day, on their own running task, today or the week before
create policy ctd_select on public.client_task_days for select to authenticated using (exists (select 1 from public.client_tasks t where t.id = task_id));
create policy ctd_insert on public.client_task_days for insert to authenticated with check (private.is_self(athlete_id)
  and day between current_date - 7 and current_date + 1
  and exists (select 1 from public.client_tasks t where t.id = task_id and t.athlete_id = client_task_days.athlete_id and t.ended_at is null));
create policy ctd_delete on public.client_task_days for delete to authenticated using (private.is_self(athlete_id) and day >= current_date - 7);
create trigger fill_company before insert on public.client_tasks for each row execute function private.fill_company('coach_id');

alter table public.workouts add column coach_message text not null default '' check (char_length(coach_message) <= 500);
comment on column public.workouts.coach_message is 'From the coach after the training; only a coach of the client writes it';

create or replace function private.guard_coach_message() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  if (select auth.uid()) is null or current_setting('trainbord.system', true) = 'on' then return new; end if;
  if new.coach_message is distinct from (case when tg_op = 'UPDATE' then old.coach_message else '' end) and not private.coaches_row(new.company_id, new.athlete_id) then
    raise exception 'Only the coach writes this message' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger guard_coach_message before insert or update of coach_message on public.workouts for each row execute function private.guard_coach_message();

-- the client hears about both, in their own language
create or replace function private.coach_says() returns trigger
language plpgsql security definer set search_path to '' as $$
declare u uuid; lang text; who text;
begin
  select a.user_id, coalesce(p.locale, 'nl') into u, lang from public.athletes a left join public.profiles p on p.id = a.user_id where a.id = new.athlete_id;
  if u is null or u = (select auth.uid()) then return null; end if;
  select nullif(trim(first_name), '') into who from public.profiles where id = (select auth.uid());
  who := coalesce(who, case lang when 'fr' then 'Ton coach' when 'en' then 'Your coach' else 'Je coach' end);
  if tg_table_name = 'client_tasks' then
    perform private.notify(u, 'task', case lang when 'fr' then 'Un devoir de ' || who when 'en' then 'Homework from ' || who else 'Huistaak van ' || who end, to_jsonb(new) ->> 'title', '/app');
  elsif (to_jsonb(new) ->> 'coach_message') <> '' then
    perform private.notify(u, 'coach_message', case lang when 'fr' then 'Un mot de ' || who when 'en' then 'A message from ' || who else 'Een boodschap van ' || who end, to_jsonb(new) ->> 'coach_message', '/app/workout?id=' || new.id);
  end if;
  return null;
end $$;
create trigger task_notice after insert on public.client_tasks for each row execute function private.coach_says();
create trigger message_notice after update of coach_message on public.workouts for each row when (new.coach_message is distinct from old.coach_message) execute function private.coach_says();

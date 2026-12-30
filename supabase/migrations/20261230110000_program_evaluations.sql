-- A short look back after every part of a program somebody follows on their own: how it felt, once per part.
create table public.program_evaluations (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.plan_assignments (id) on delete cascade,
  athlete_id uuid not null references public.athletes (id) on delete cascade,
  week smallint not null check (week between 1 and 104),
  feel text not null check (feel in ('easy', 'good', 'hard')),
  created_at timestamptz not null default now(),
  unique (assignment_id, week)
);
create index on public.program_evaluations (athlete_id);
alter table public.program_evaluations enable row level security;
revoke all on public.program_evaluations from public, anon, authenticated;
grant select on public.program_evaluations to authenticated;
grant insert (assignment_id, athlete_id, week, feel) on public.program_evaluations to authenticated;
create policy pe_select on public.program_evaluations for select to authenticated using (private.is_self(athlete_id));
create policy pe_insert on public.program_evaluations for insert to authenticated with check (
  private.is_self(athlete_id)
  and exists (select 1 from public.plan_assignments a where a.id = assignment_id and a.athlete_id = program_evaluations.athlete_id));

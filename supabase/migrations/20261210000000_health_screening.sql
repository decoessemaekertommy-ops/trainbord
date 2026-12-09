-- Health screening at intake: a few yes/no questions on the topics of the usual pre-exercise screening (PAR-Q).
-- A "yes" means: talk to a doctor before starting or training harder. It is never a diagnosis.
-- One row per athlete; the athlete fills it in, their coach reads it. Health data: the athlete's consent covers it (profiles.health_consent_at).
create table public.health_screenings (
  athlete_id   uuid primary key references public.athletes(id) on delete cascade,
  answers      jsonb not null check (jsonb_typeof(answers) = 'object'),
  any_yes      boolean not null default false,
  doctor_ok    boolean not null default false,   -- the athlete says a doctor said they may train
  note         text not null default '' check (char_length(note) <= 500),
  completed_at timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
alter table public.health_screenings enable row level security;
create policy hs_select on public.health_screenings for select to authenticated
  using (private.is_self(athlete_id) or private.is_coach_of(athlete_id));
create policy hs_insert on public.health_screenings for insert to authenticated with check (private.is_self(athlete_id));
create policy hs_update on public.health_screenings for update to authenticated
  using (private.is_self(athlete_id)) with check (private.is_self(athlete_id));
create policy hs_delete on public.health_screenings for delete to authenticated using (private.is_self(athlete_id));
grant select, insert, update, delete on public.health_screenings to authenticated;

-- any_yes follows the answers, whatever the client sends; only true/false answers
create or replace function private.screening_yes() returns trigger language plpgsql set search_path = '' as $$
begin
  if exists (select 1 from jsonb_each(new.answers) e where jsonb_typeof(e.value) <> 'boolean') then
    raise exception 'answers are yes or no';
  end if;
  new.any_yes := exists (select 1 from jsonb_each(new.answers) e where e.value = 'true'::jsonb);
  if not new.any_yes then new.doctor_ok := false; end if;
  new.completed_at := case when tg_op = 'INSERT' then now() else new.completed_at end;
  return new;
end $$;
create trigger screening_yes before insert or update on public.health_screenings for each row execute function private.screening_yes();
create trigger touch before update on public.health_screenings for each row execute function private.touch_updated_at();

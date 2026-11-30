create table if not exists public.trainer_profiles (
  trainer_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  first_name text not null default '' check (char_length(first_name) <= 60),
  last_name text not null default '' check (char_length(last_name) <= 60),
  phone text not null default '' check (char_length(phone) <= 30),
  business text not null default '' check (char_length(business) <= 100),
  vat text not null default '' check (char_length(vat) <= 20),
  city text not null default '' check (char_length(city) <= 60),
  specialties text[] not null default '{}',
  mats jsonb not null default '{}'::jsonb,
  onboarded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.trainer_profiles enable row level security;
create policy tp_sel on public.trainer_profiles for select to authenticated using (trainer_id = (select auth.uid()));
create policy tp_ins on public.trainer_profiles for insert to authenticated with check (trainer_id = (select auth.uid()));
create policy tp_upd on public.trainer_profiles for update to authenticated using (trainer_id = (select auth.uid())) with check (trainer_id = (select auth.uid()));
create policy tp_del on public.trainer_profiles for delete to authenticated using (trainer_id = (select auth.uid()));
create or replace function public.tp_touch() returns trigger language plpgsql set search_path = '' as $$ begin new.updated_at = now(); return new; end $$;
create trigger tp_touch before update on public.trainer_profiles for each row execute function public.tp_touch();

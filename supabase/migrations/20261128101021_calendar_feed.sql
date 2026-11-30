create table if not exists public.cal_feeds (
  trainer_id uuid primary key references auth.users(id) on delete cascade,
  token text not null unique,
  duration_min integer not null default 60 check (duration_min between 15 and 240),
  created_at timestamptz not null default now()
);
alter table public.cal_feeds enable row level security;
create policy cal_feeds_own_select on public.cal_feeds for select to authenticated using (trainer_id = (select auth.uid()));
create policy cal_feeds_own_delete on public.cal_feeds for delete to authenticated using (trainer_id = (select auth.uid()));
create policy cal_feeds_own_update on public.cal_feeds for update to authenticated using (trainer_id = (select auth.uid())) with check (trainer_id = (select auth.uid()));

-- maakt een nieuwe (of vervangt de) agendasleutel; oude links werken daarna niet meer
create or replace function public.reset_cal_feed() returns text
language plpgsql security definer set search_path = '' as $$
declare t text := encode(extensions.gen_random_bytes(24), 'hex'); u uuid := auth.uid();
begin
  if u is null then raise exception 'niet ingelogd'; end if;
  insert into public.cal_feeds(trainer_id, token) values (u, t)
  on conflict (trainer_id) do update set token = excluded.token, created_at = now();
  return t;
end $$;
revoke all on function public.reset_cal_feed() from public, anon;
grant execute on function public.reset_cal_feed() to authenticated;

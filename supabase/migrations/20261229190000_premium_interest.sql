-- "Tell me when Premium is here": one row per person who asked, which they can take back. Nobody else reads the rows;
-- the platform admin sees only how many there are.
create table public.premium_interest (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.premium_interest enable row level security;
revoke all on public.premium_interest from public, anon, authenticated;
grant select, delete on public.premium_interest to authenticated;
grant insert (user_id) on public.premium_interest to authenticated;
create policy pi_select on public.premium_interest for select to authenticated using (user_id = (select auth.uid()));
create policy pi_insert on public.premium_interest for insert to authenticated with check (user_id = (select auth.uid()));
create policy pi_delete on public.premium_interest for delete to authenticated using (user_id = (select auth.uid()));

create or replace function public.admin_premium_interest() returns integer
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_platform_admin() then raise exception 'not_platform_admin' using errcode = '42501'; end if;
  return (select count(*)::int from public.premium_interest);
end $$;
revoke all on function public.admin_premium_interest() from public, anon;
grant execute on function public.admin_premium_interest() to authenticated;

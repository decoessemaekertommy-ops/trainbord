-- Keep a program of the catalogue for later, without starting it. Only the person sees their own list, and only programs
-- they may see can be on it.
create table public.saved_plans (
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  plan_id    uuid not null references public.plans (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, plan_id)
);
create index saved_plans_plan on public.saved_plans (plan_id);
alter table public.saved_plans enable row level security;
create policy sp_select on public.saved_plans for select to authenticated using (user_id = (select auth.uid()));
create policy sp_insert on public.saved_plans for insert to authenticated with check (user_id = (select auth.uid()) and private.can_see_plan(plan_id));
create policy sp_delete on public.saved_plans for delete to authenticated using (user_id = (select auth.uid()));
revoke all on public.saved_plans from anon, authenticated;
grant select, insert, delete on public.saved_plans to authenticated;

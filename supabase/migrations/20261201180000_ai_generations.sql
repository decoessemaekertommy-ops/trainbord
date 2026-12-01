-- AI program drafts. Only the ai-program edge function (service role) writes here; it also uses the rows
-- for its rate limit. Users read their own drafts. A draft is never a program until a person saves it.
create table public.ai_generations (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users(id) on delete cascade,
  athlete_id     uuid references public.athletes(id) on delete set null,
  request        jsonb not null default '{}'::jsonb,
  status         text not null default 'pending' check (status in ('pending', 'ok', 'error')),
  draft          jsonb,
  error          text check (error is null or char_length(error) <= 500),
  model          text not null default '',
  input_tokens   int,
  output_tokens  int,
  saved_plan_id  uuid references public.plans(id) on delete set null,
  created_at     timestamptz not null default now()
);
create index on public.ai_generations (user_id, created_at desc);
create index on public.ai_generations (athlete_id);
create index on public.ai_generations (saved_plan_id);

alter table public.ai_generations enable row level security;
create policy ai_select on public.ai_generations for select to authenticated
  using (user_id = (select auth.uid()));
-- the only thing a user may change: link a draft to the program they saved from it
create policy ai_link_plan on public.ai_generations for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and (saved_plan_id is null
    or exists (select 1 from public.plans p where p.id = saved_plan_id and p.owner_id = (select auth.uid()))));
revoke insert, delete on public.ai_generations from authenticated, anon;
revoke update on public.ai_generations from authenticated, anon;
grant select on public.ai_generations to authenticated;
grant update (saved_plan_id) on public.ai_generations to authenticated;

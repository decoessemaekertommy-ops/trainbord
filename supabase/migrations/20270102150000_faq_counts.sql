-- How often a question on the question page was opened, so the most read ones come first. Only a count per question: no name, no
-- account, no day. The questions themselves are in the app (packages/core/src/faq-data.ts).
create table public.faq_counts (
  key   text primary key check (key ~ '^[a-z0-9]{2,30}$'),
  times bigint not null default 0 check (times >= 0)
);
alter table public.faq_counts enable row level security;
revoke all on public.faq_counts from anon, authenticated;
grant select on public.faq_counts to authenticated;
create policy "everyone who is signed in sees the counts" on public.faq_counts for select to authenticated using (true);

create function public.faq_opened(p_key text) returns void
language plpgsql security definer set search_path to '' as $$
begin
  if (select auth.uid()) is null or coalesce(p_key, '') !~ '^[a-z0-9]{2,30}$' then return; end if;
  if not public.rate_ok((select auth.uid()), 'faq', 60, 60) then return; end if;   -- nobody pushes a question up alone
  update public.faq_counts set times = times + 1 where key = p_key;
  if not found and (select count(*) from public.faq_counts) < 1000 then   -- a new question gets its own row, made-up ones cannot fill the table
    insert into public.faq_counts (key, times) values (p_key, 1) on conflict (key) do update set times = public.faq_counts.times + 1;
  end if;
end $$;
revoke execute on function public.faq_opened(text) from public, anon;
grant execute on function public.faq_opened(text) to authenticated;

-- A company can show only its own name in the app, and choose whether Bella sits in the corner of the screen.
-- Who may change it stays the same: only the company's admin (the existing update policy), and only these columns.
alter table public.companies
  add column only_own boolean not null default false,
  add column bella_on boolean not null default true;
grant update (only_own, bella_on) on public.companies to authenticated;

-- Questions Bella (the help bot) could not answer, so better answers can be written. No name and no account with it, only the day;
-- the app leaves out e-mail addresses, numbers and anything about pain or health before it sends one. Kept for 90 days.
create table public.bella_questions (
  id       uuid primary key default gen_random_uuid(),
  day      date not null default current_date,
  lang     text not null check (lang in ('nl', 'en', 'fr')),
  who      text not null check (who in ('c', 'a', 's')),
  question text not null check (char_length(question) between 3 and 200),
  answer   text check (char_length(answer) <= 40),     -- the answer that did not help; empty when there was none
  times    int not null default 1
);
create unique index bella_questions_once on public.bella_questions (day, lang, who, lower(question), coalesce(answer, ''));
alter table public.bella_questions enable row level security;   -- no policies: only through the functions below
revoke all on public.bella_questions from anon, authenticated;

create function public.bella_missed(p_question text, p_lang text, p_who text, p_answer text default null) returns void
language plpgsql security definer set search_path to '' as $$
declare q text := left(btrim(regexp_replace(regexp_replace(coalesce(p_question, ''), '\S+@\S+|\+?\d[\d\s./-]{6,}\d', '…', 'g'), '\s+', ' ', 'g')), 200);
begin
  if (select auth.uid()) is null or char_length(q) < 3 or p_lang not in ('nl', 'en', 'fr') or p_who not in ('c', 'a', 's') or char_length(coalesce(p_answer, '')) > 40 then return; end if;
  if not public.rate_ok((select auth.uid()), 'bella', 30, 60) then return; end if;   -- counts for a day at most, without the question
  insert into public.bella_questions (lang, who, question, answer) values (p_lang, p_who, q, nullif(p_answer, ''))
  on conflict (day, lang, who, lower(question), coalesce(answer, '')) do update set times = public.bella_questions.times + 1;
end $$;
revoke execute on function public.bella_missed(text, text, text, text) from public, anon;
grant execute on function public.bella_missed(text, text, text, text) to authenticated;

create function public.admin_bella_questions() returns table (question text, answer text, lang text, who text, times bigint, last_day date)
language sql stable security definer set search_path to '' as $$
  select min(b.question), b.answer, b.lang, b.who, sum(b.times), max(b.day) from public.bella_questions b
  where private.is_platform_admin() and b.day > current_date - 90
  group by lower(b.question), b.answer, b.lang, b.who order by sum(b.times) desc, max(b.day) desc limit 100
$$;
revoke execute on function public.admin_bella_questions() from public, anon;
grant execute on function public.admin_bella_questions() to authenticated;

select cron.schedule('trainbord-bella', '47 3 * * *', 'delete from public.bella_questions where day <= current_date - 90');

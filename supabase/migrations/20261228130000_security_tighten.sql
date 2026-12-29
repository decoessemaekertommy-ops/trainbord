-- Security round 2026-12-28. Nothing here was open (row level security already covered every table); this adds a second lock.

-- 1. Without an account: only the news. New tables and functions no longer start out open to visitors.
revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;
grant select on public.news_items, public.news_sources to anon;
revoke execute on function public.touch_updated_at(), public.check_session_clients(), public.tp_touch() from public, anon;
revoke truncate, references, trigger on all tables in schema public from authenticated;
alter default privileges in schema public revoke all on tables from anon;
alter default privileges in schema public revoke all on sequences from anon;
alter default privileges in schema public revoke execute on functions from anon;
alter default privileges revoke execute on functions from public;
alter default privileges in schema private grant execute on functions to authenticated, service_role;   -- the policies call these
alter default privileges in schema public revoke truncate, references, trigger on tables from authenticated;
alter table if exists private.backup_catalog_60min enable row level security;
alter table if exists private.backup_sixty enable row level security;
alter table if exists private.backup_sixty2 enable row level security;

-- 2. Only what a screen needs. A client saw the whole profile row of the coach (birth date, consent dates) and the business
-- details (phone, VAT) when asking the API directly. Now everybody reads only their own row, and names come from a function.
drop policy profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated using (id = (select auth.uid()));
drop policy coach_profiles_select on public.coach_profiles;
create policy coach_profiles_select on public.coach_profiles for select to authenticated using (user_id = (select auth.uid()));
-- clients do not need the team list with the join code of every coach
drop policy cm_select on public.company_members;
create policy cm_select on public.company_members for select to authenticated
  using (user_id = (select auth.uid()) or private.is_company_coach(company_id) or private.is_platform_admin());
revoke select on public.invite_codes from authenticated;
do $$ begin execute (select 'grant select (' || string_agg(quote_ident(column_name), ', ') || ') on public.invite_codes to authenticated'
  from information_schema.columns where table_schema = 'public' and table_name = 'invite_codes' and column_name <> 'code_hash'); end $$;

create function public.people_names(p_ids uuid[]) returns table (id uuid, first_name text, last_name text)
language sql stable security definer set search_path to '' as $$
  select p.id, p.first_name, p.last_name from public.profiles p
  where p.id = any(p_ids[1:200]) and (p.id = (select auth.uid())
    or exists (select 1 from public.athletes a where a.user_id = p.id and private.is_coach_of(a.id))
    or exists (select 1 from public.company_members m where m.user_id = p.id and m.status = 'active' and (private.is_company_coach(m.company_id)
      or exists (select 1 from public.company_clients cc where cc.company_id = m.company_id and private.is_self(cc.athlete_id) and cc.status <> 'ended'))))
$$;
revoke execute on function public.people_names(uuid[]) from public, anon;
grant execute on function public.people_names(uuid[]) to authenticated;

-- 3. Field tampering: whose row it is and when it was made never change through the API, whatever is sent along.
create function private.keep_identity() returns trigger language plpgsql set search_path to '' as $$
begin
  if current_user <> 'authenticated' then return new; end if;   -- the app's own functions may move rows
  return jsonb_populate_record(new, (select jsonb_object_agg(k.key, k.value) from jsonb_each(to_jsonb(old)) k where k.key = any(tg_argv)));
end $$;
do $$ declare t record; begin
  for t in select c.relname, string_agg(quote_literal(a.attname), ', ') cols from pg_class c join pg_attribute a on a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped
    where c.relnamespace = 'public'::regnamespace and c.relkind = 'r' and a.attname in ('id', 'created_at', 'created_by', 'athlete_id', 'owner_id', 'user_id', 'trainer_id', 'sender_id')
      and exists (select 1 from pg_policy p where p.polrelid = c.oid and p.polcmd in ('w', '*')) group by c.relname
  loop execute format('create trigger aa_keep_identity before update on public.%I for each row execute function private.keep_identity(%s)', t.relname, t.cols); end loop;
end $$;

-- 4. Messages: the time and "read" are set here, and nobody floods a conversation.
create function private.guard_new_message() returns trigger language plpgsql set search_path to '' as $$
begin
  if current_user <> 'authenticated' then return new; end if;
  new.created_at := now(); new.read_at := null;
  if (select count(*) from public.messages m where m.sender_id = (select auth.uid()) and m.created_at > now() - interval '1 minute') >= 20 then
    raise exception 'Too many messages in a short time. Wait a minute.' using errcode = 'P0001';
  end if;
  return new;
end $$;
create index if not exists messages_sender_time on public.messages (sender_id, created_at desc);
create trigger aa_guard_new before insert on public.messages for each row execute function private.guard_new_message();

-- 5. A counter for the edge functions: how often may one person ask something.
create table private.rate_hits (user_id uuid not null references auth.users on delete cascade, what text not null, at timestamptz not null default now());
alter table private.rate_hits enable row level security;
create index rate_hits_idx on private.rate_hits (user_id, what, at desc);
create function public.rate_ok(p_user uuid, p_what text, p_max int, p_minutes int) returns boolean language plpgsql security definer set search_path to '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(p_user::text || p_what, 0));
  delete from private.rate_hits where at < now() - interval '1 day';
  if (select count(*) from private.rate_hits where user_id = p_user and what = p_what and at > now() - make_interval(mins => p_minutes)) >= p_max then return false; end if;
  insert into private.rate_hits (user_id, what) values (p_user, left(p_what, 40));
  return true;
end $$;
revoke execute on function public.rate_ok(uuid, text, int, int) from public, anon, authenticated;
grant execute on function public.rate_ok(uuid, text, int, int) to service_role;

-- 6. The last fields without a size limit.
alter table public.clients add constraint clients_goals_size check (pg_column_size(goals) <= 8000);
alter table public.coach_athletes add constraint coach_athletes_lists_size check (pg_column_size(goals) <= 8000 and pg_column_size(tags) <= 8000);
alter table public.coach_profiles add constraint coach_profiles_spec_size check (pg_column_size(specialties) <= 8000);
alter table public.trainer_profiles add constraint trainer_profiles_size check (pg_column_size(specialties) <= 8000 and pg_column_size(mats) <= 20000);
alter table public.custom_exercises add constraint custom_exercises_cat_size check (char_length(category) <= 80);
alter table public.exercises add constraint exercises_lists_size check (pg_column_size(equipment) <= 8000 and pg_column_size(primary_muscles) <= 8000 and pg_column_size(secondary_muscles) <= 8000);
alter table public.saved_workouts add constraint saved_workouts_size check (char_length(mode) <= 40 and pg_column_size(options) <= 200000 and pg_column_size(people) <= 200000);
alter table public.training_maxes add constraint training_maxes_key_size check (char_length(exercise_key) <= 200);

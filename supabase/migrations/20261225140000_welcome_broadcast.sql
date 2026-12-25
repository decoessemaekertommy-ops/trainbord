-- 1. A welcome message the coach wrote, sent once when a client with an account is connected. Empty = off.
-- 2. One message to several clients at once: each gets it in their own conversation, nobody sees who else got it.
-- 3. A new message gives the other person a notice (without its text: it can show on a locked screen).
alter table public.trainer_profiles add column welcome_message text not null default '' check (char_length(welcome_message) <= 2000);
alter table public.coach_athletes add column welcomed_at timestamptz;

create or replace function private.fill_name(p_body text, p_first text) returns text
language sql immutable set search_path = '' as $$
  select left(btrim(case when coalesce(btrim(p_first), '') in ('', 'Athlete') then regexp_replace(p_body, ' ?\{(naam|name|prénom)\}', '', 'gi')
    else replace(regexp_replace(p_body, '\{(naam|name|prénom)\}', '{naam}', 'gi'), '{naam}', btrim(p_first)) end), 4000)
$$;
revoke all on function private.fill_name(text, text) from public, anon, authenticated;

create or replace function private.send_welcome() returns trigger
language plpgsql security definer set search_path = '' as $$
declare a public.athletes; txt text;
begin
  if new.status <> 'active' or new.welcomed_at is not null then return null; end if;
  if tg_op = 'UPDATE' and old.status = 'active' and old.athlete_id = new.athlete_id then return null; end if;
  -- connecting must never fail because of a greeting
  begin
    select * into a from public.athletes where id = new.athlete_id;
    if a.user_id is null or a.user_id = new.coach_id then return null; end if;
    select private.fill_name(t.welcome_message, a.first_name) into txt from public.trainer_profiles t where t.trainer_id = new.coach_id;
    if coalesce(txt, '') = '' then return null; end if;
    insert into public.messages (coach_athlete_id, sender_id, body) values (new.id, new.coach_id, txt);
    update public.coach_athletes set welcomed_at = now() where id = new.id;
  exception when others then raise warning 'send_welcome: %', sqlerrm;
  end;
  return null;
end $$;
revoke all on function private.send_welcome() from public, anon, authenticated;
create trigger zz_welcome after insert or update of status, athlete_id on public.coach_athletes for each row execute function private.send_welcome();

create or replace function private.message_notice() returns trigger
language plpgsql security definer set search_path = '' as $$
declare l record; who uuid; link text; n text; lang text;
begin
  begin
    select ca.coach_id, a.user_id, a.first_name into l from public.coach_athletes ca join public.athletes a on a.id = ca.athlete_id where ca.id = new.coach_athlete_id;
    if new.sender_id is not distinct from l.user_id then who := l.coach_id; link := '/app/messages?c=' || new.coach_athlete_id; n := l.first_name;
    else who := l.user_id; link := '/app'; select p.first_name into n from public.profiles p where p.id = new.sender_id; end if;
    if who is null or who = new.sender_id then return null; end if;
    -- a few messages in a row are one notice
    if exists (select 1 from public.notifications x where x.user_id = who and x.kind = 'message' and x.url = link and x.read_at is null and x.created_at > now() - interval '10 minutes') then return null; end if;
    select coalesce(p.locale, 'nl') into lang from public.profiles p where p.id = who;
    perform private.notify(who, 'message',
      case lang when 'fr' then 'Nouveau message' when 'en' then 'New message' else 'Nieuw bericht' end
        || case when coalesce(btrim(n), '') = '' then '' else case lang when 'fr' then ' de ' when 'en' then ' from ' else ' van ' end || btrim(n) end,
      case lang when 'fr' then 'Ouvrez Trainbord pour le lire.' when 'en' then 'Open Trainbord to read it.' else 'Open Trainbord om het te lezen.' end, link);
  exception when others then raise warning 'message_notice: %', sqlerrm;
  end;
  return null;
end $$;
revoke all on function private.message_notice() from public, anon, authenticated;
create trigger zz_notice after insert on public.messages for each row execute function private.message_notice();

-- what was already read in the app no longer needs a push
create or replace function public.due_notifications() returns table (user_id uuid, kind text, title text, body text, url text)
language sql set search_path = '' as $$
  update public.notifications n set pushed_at = now()
  where n.pushed_at is null and n.read_at is null and n.created_at > now() - interval '1 day'
  returning n.user_id, n.kind, n.title, n.body, n.url
$$;

-- Returns the conversations that have the message. Sending the same text again within ten minutes (a lost answer, a double tap) does not double it.
create or replace function public.broadcast_message(p_links uuid[], p_body text) returns uuid[]
language plpgsql security definer set search_path = '' as $$
declare me uuid := (select auth.uid()); l record; txt text; done uuid[] := '{}';
begin
  if me is null then raise exception 'not signed in' using errcode = '42501'; end if;
  if char_length(btrim(coalesce(p_body, ''))) not between 1 and 3000 then raise exception 'bad_message' using errcode = '22023'; end if;
  if coalesce(cardinality(p_links), 0) not between 1 and 200 then raise exception 'bad_recipients' using errcode = '22023'; end if;
  for l in select ca.id, a.first_name from public.coach_athletes ca join public.athletes a on a.id = ca.athlete_id
           where ca.id = any(p_links) and ca.coach_id = me and ca.status in ('active', 'paused') and a.user_id is not null and a.user_id <> me loop
    txt := private.fill_name(p_body, l.first_name);
    continue when txt = '';
    if not exists (select 1 from public.messages m where m.coach_athlete_id = l.id and m.sender_id = me and m.body = txt and m.created_at > now() - interval '10 minutes') then
      insert into public.messages (coach_athlete_id, sender_id, body) values (l.id, me, txt);
    end if;
    done := done || l.id;
  end loop;
  return done;
end $$;
revoke all on function public.broadcast_message(uuid[], text) from public, anon;
grant execute on function public.broadcast_message(uuid[], text) to authenticated;

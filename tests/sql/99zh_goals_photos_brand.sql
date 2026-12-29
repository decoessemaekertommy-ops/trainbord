-- Goals, progress photos, voice messages and a company's logo: who may see and change what.
\set ON_ERROR_STOP on
\set QUIET on
create or replace function pg_temp.act(u uuid) returns void language plpgsql as $$
begin perform set_config('role', 'authenticated', false); perform set_config('request.jwt.claim.sub', u::text, false); end $$;
create or replace function pg_temp.ok(cond boolean, label text) returns void language plpgsql as $$
begin if cond is not true then raise exception 'FAIL: %', label; end if; raise notice 'ok  %', label; end $$;
create or replace function pg_temp.fails(q text, label text) returns void language plpgsql as $$
begin begin execute q; exception when others then raise notice 'ok  %', label; return; end; raise exception 'FAIL: % (it worked)', label; end $$;
create or replace function pg_temp.touched(q text) returns bigint language plpgsql as $$
declare n bigint; begin execute q; get diagnostics n = row_count; return n; end $$;
reset role;
insert into auth.users (id, email, raw_user_meta_data) values
 ('5d500000-0000-0000-0000-0000000000a1', 'gp1@trainbord.test', '{"first_name":"Coa","role":"coach"}'),
 ('5d500000-0000-0000-0000-0000000000a2', 'gp2@trainbord.test', '{"first_name":"Adult"}'),
 ('5d500000-0000-0000-0000-0000000000a3', 'gp3@trainbord.test', '{"first_name":"Kid"}'),
 ('5d500000-0000-0000-0000-0000000000b1', 'gp4@trainbord.test', '{"first_name":"Other","role":"coach"}');
update public.profiles set birth_date = '1990-01-01' where id = '5d500000-0000-0000-0000-0000000000a2';
update public.profiles set birth_date = '2012-06-01' where id = '5d500000-0000-0000-0000-0000000000a3';
insert into public.athletes (user_id, created_by, first_name) select i, i, 'x' from unnest(array['5d500000-0000-0000-0000-0000000000a2', '5d500000-0000-0000-0000-0000000000a3']::uuid[]) i
  where not exists (select 1 from public.athletes a where a.user_id = i);
select id as a from public.athletes where user_id = '5d500000-0000-0000-0000-0000000000a2' \gset
select id as kid from public.athletes where user_id = '5d500000-0000-0000-0000-0000000000a3' \gset
update public.athletes set height_cm = 180 where id = :'a';
select private.ensure_coach_company('5d500000-0000-0000-0000-0000000000a1') as co \gset
insert into public.coach_athletes (coach_id, athlete_id, company_id, status) values ('5d500000-0000-0000-0000-0000000000a1', :'a', :'co', 'active') returning id as lk \gset

select pg_temp.act('5d500000-0000-0000-0000-0000000000a2');
insert into client_goals (athlete_id, kind, exercise_name, start_value, target, due) values (:'a', 'lift', 'Back squat', 80, 100, current_date + 100) returning id as g \gset
select pg_temp.ok(pg_temp.touched(format($q$update client_goals set reached_on = current_date where id = '%s'$q$, :'g')) = 1, 'a person sets a goal and ticks it off');
select pg_temp.fails(format($q$insert into client_goals (athlete_id, kind, start_value, target, due) values ('%s', 'weight', 80, 55, current_date + 700)$q$, :'a'), 'a weight goal under a healthy weight is refused');
select pg_temp.fails(format($q$insert into client_goals (athlete_id, kind, start_value, target, due) values ('%s', 'weight', 80, 70, current_date + 20)$q$, :'a'), 'a weight goal that is too fast is refused');
insert into client_goals (athlete_id, kind, start_value, target, due) values (:'a', 'weight', 80, 76, current_date + 90);
select pg_temp.fails(format($q$insert into client_goals (athlete_id, kind, exercise_name, target, due) values ('%s', 'lift', 'x', 1, current_date + 9)$q$, :'kid'), 'nobody sets a goal for a stranger');
insert into progress_photos (athlete_id, pose, path) values (:'a', 'front', :'a' || '/x1.jpg');
insert into progress_photos (athlete_id, pose, path, shared) values (:'a', 'side', :'a' || '/x2.jpg', true);
select pg_temp.fails(format($q$insert into progress_photos (athlete_id, pose, path) values ('%s', 'front', '%s/x.jpg')$q$, :'a', :'kid'), 'a photo in somebody else''s folder is refused');
insert into messages (coach_athlete_id, sender_id, body, attachments) values (:'lk', '5d500000-0000-0000-0000-0000000000a2', 'v', jsonb_build_array(jsonb_build_object('type', 'voice', 'path', :'lk' || '/5d500000-0000-0000-0000-0000000000a2/a.webm', 'seconds', 12)));
select pg_temp.fails(format($q$insert into messages (coach_athlete_id, sender_id, body, attachments) values ('%1$s', '5d500000-0000-0000-0000-0000000000a2', 'v', '[{"type":"voice","path":"%1$s/5d500000-0000-0000-0000-0000000000a1/a.webm","seconds":12}]')$q$, :'lk'), 'a recording from another person''s folder is refused');
select pg_temp.fails(format($q$insert into messages (coach_athlete_id, sender_id, body, attachments) values ('%1$s', '5d500000-0000-0000-0000-0000000000a2', 'v', '[{"type":"link","url":"https://x.example"}]')$q$, :'lk'), 'another kind of attachment is refused');
select pg_temp.ok(pg_temp.touched(format($q$update companies set accent = '#112233' where id = '%s'$q$, :'co')) = 0, 'a client does not change the company colour');
select pg_temp.ok(pg_temp.touched(format($q$update companies set only_own = true, bella_on = false where id = '%s'$q$, :'co')) = 0, 'nor the name on top of the app');
select pg_temp.ok((my_year(2026) ->> 'sessions')::int = 0 and jsonb_array_length(my_year(2026) -> 'months') = 12, 'an empty year is an empty year');

select pg_temp.act('5d500000-0000-0000-0000-0000000000a3');
select pg_temp.fails(format($q$insert into progress_photos (athlete_id, pose, path) values ('%1$s', 'front', '%1$s/y.jpg')$q$, :'kid'), 'no progress photos under 18');
select pg_temp.fails(format($q$insert into client_goals (athlete_id, kind, start_value, target, due) values ('%s', 'weight', 60, 59, current_date + 90)$q$, :'kid'), 'no weight goal under 18 without a parent');
select pg_temp.ok((select count(*) from progress_photos) = 0 and (select count(*) from client_goals) = 0, 'a stranger sees no photos and no goals');

select pg_temp.act('5d500000-0000-0000-0000-0000000000a1');
select pg_temp.ok((select count(*) from progress_photos) = 1, 'the coach sees only the shared photo');
select pg_temp.ok(pg_temp.touched('update progress_photos set shared = true') = 0, 'the coach cannot share a photo themself');
select pg_temp.ok(pg_temp.touched('delete from progress_photos') = 0, 'the coach cannot delete a photo');
select pg_temp.ok((select count(*) from client_goals) = 2, 'the coach sees the goals');
select pg_temp.ok(pg_temp.touched(format($q$update companies set accent = '#112233', logo = 'data:image/png;base64,AAAA' where id = '%s'$q$, :'co')) = 1, 'the admin sets logo and colour');
select pg_temp.ok(pg_temp.touched(format($q$update companies set only_own = true, bella_on = false where id = '%s'$q$, :'co')) = 1, 'the admin shows only their own name');
select pg_temp.fails(format($q$update companies set status = 'active' where id = '%s'$q$, :'co'), 'but not the status of the company');
select pg_temp.fails(format($q$update companies set logo = 'data:image/svg+xml;base64,AAAA' where id = '%s'$q$, :'co'), 'a logo with code in it (svg) is refused');
select pg_temp.fails(format($q$update companies set accent = 'red;}' where id = '%s'$q$, :'co'), 'a colour is only a colour');

select pg_temp.act('5d500000-0000-0000-0000-0000000000b1');
select pg_temp.ok((select count(*) from progress_photos) = 0 and (select count(*) from client_goals) = 0, 'a coach of another company sees nothing');
select pg_temp.ok(pg_temp.touched(format($q$update companies set accent = '#445566' where id = '%s'$q$, :'co')) = 0, 'and does not change their colour');

-- the files themselves (Storage does not exist here: a stand-in table with the same rules)
reset role;
create schema if not exists storage;
create table if not exists storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table if not exists storage.objects (id uuid default gen_random_uuid(), bucket_id text, name text);
alter table storage.objects enable row level security;
grant usage on schema storage to authenticated; grant select, insert, delete on storage.objects to authenticated;
\ir ../../supabase/migrations/20261229160100_goals_photos_storage.sql
select pg_temp.act('5d500000-0000-0000-0000-0000000000a2');
insert into storage.objects (bucket_id, name) values ('progress-photos', :'a' || '/x1.jpg'), ('progress-photos', :'a' || '/x2.jpg'), ('voice-messages', :'lk' || '/5d500000-0000-0000-0000-0000000000a2/a.webm');
select pg_temp.fails(format($q$insert into storage.objects (bucket_id, name) values ('voice-messages', '%s/5d500000-0000-0000-0000-0000000000a1/a.webm')$q$, :'lk'), 'no recording in the folder of the other');
select pg_temp.act('5d500000-0000-0000-0000-0000000000a1');
select pg_temp.ok((select count(*) from storage.objects where bucket_id = 'progress-photos') = 1, 'the coach opens only the shared photo file');
select pg_temp.ok((select count(*) from storage.objects where bucket_id = 'voice-messages') = 1, 'the coach hears the recording');
select pg_temp.act('5d500000-0000-0000-0000-0000000000a3');
select pg_temp.fails(format($q$insert into storage.objects (bucket_id, name) values ('progress-photos', '%s/z.jpg')$q$, :'kid'), 'no photo file under 18');
select pg_temp.fails(format($q$insert into storage.objects (bucket_id, name) values ('voice-messages', '%s/5d500000-0000-0000-0000-0000000000a3/z.webm')$q$, :'lk'), 'a stranger does not record in this conversation');
select pg_temp.ok((select count(*) from storage.objects) = 0, 'a stranger opens no files');
reset role;

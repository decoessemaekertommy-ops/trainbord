-- The private bucket for technique videos (Supabase Storage only; not in the local test database).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('technique-videos', 'technique-videos', false, 52428800, array['video/mp4', 'video/quicktime', 'video/webm'])
on conflict (id) do nothing;
-- <athlete_id>/<workout_id>/<file>: whoever may see the athlete may read, add and delete their videos
create or replace function private.video_athlete(p_name text) returns uuid language sql immutable set search_path = '' as $$
  select case when split_part(p_name, '/', 1) ~ '^[0-9a-f-]{36}$' then split_part(p_name, '/', 1)::uuid end
$$;
create policy tv_select on storage.objects for select to authenticated
  using (bucket_id = 'technique-videos' and private.can_see_athlete(private.video_athlete(name)));
create policy tv_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'technique-videos' and private.can_see_athlete(private.video_athlete(name)));
create policy tv_delete on storage.objects for delete to authenticated
  using (bucket_id = 'technique-videos' and private.can_see_athlete(private.video_athlete(name)));

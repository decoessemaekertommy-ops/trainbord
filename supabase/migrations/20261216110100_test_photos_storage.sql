-- The private bucket for photos with test results (Supabase Storage only; not in the local test database).
-- Images only, at most 10 MB; the app makes them smaller before uploading.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('test-photos', 'test-photos', false, 10485760, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
-- <athlete_id>/<result_id>/<file>: whoever may see the athlete may read, add and delete their test photos
create policy tp_select on storage.objects for select to authenticated
  using (bucket_id = 'test-photos' and private.can_see_athlete(private.video_athlete(name)));
create policy tp_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'test-photos' and private.can_see_athlete(private.video_athlete(name)));
create policy tp_delete on storage.objects for delete to authenticated
  using (bucket_id = 'test-photos' and private.can_see_athlete(private.video_athlete(name)));

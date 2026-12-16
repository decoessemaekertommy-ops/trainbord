-- Rolls back 20261216110000_test_photos. Drops the photo paths of test results; the files stay in storage.
drop trigger if exists test_result_photos on public.test_results;
drop function if exists private.test_result_photos();
alter table public.test_results drop column if exists photos;

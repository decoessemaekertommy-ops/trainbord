-- News is readable for everyone and written only by the server.
\set ON_ERROR_STOP on
\set QUIET on
create or replace function pg_temp.ok(cond boolean, label text) returns void language plpgsql as $$
begin if cond is not true then raise exception 'FAIL: %', label; end if; raise notice 'ok  %', label; end $$;
create or replace function pg_temp.fails(q text, label text) returns void language plpgsql as $$
begin
  begin execute q; exception when others then raise notice 'ok  % (%)', label, sqlerrm; return; end;
  raise exception 'FAIL: % (no error)', label;
end $$;
reset role;
insert into news_items (source_id, url, title, published_at, category, lang)
  values ('sporza', 'https://sporza.be/test-1', 'Testbericht', now(), 'local', 'nl');
set role anon;
select pg_temp.ok((select count(*) from news_items where url = 'https://sporza.be/test-1') = 1, 'a visitor without an account reads the news');
select pg_temp.ok((select count(*) from news_sources) > 20, 'and sees the sources');
select pg_temp.fails($$insert into news_items (source_id, url, title, published_at, category, lang) values ('sporza', 'https://x.be/a', 'x', now(), 'local', 'nl')$$, 'a visitor cannot add news');
reset role;
set role authenticated;
select pg_temp.fails($$update news_items set title = 'Fake' where url = 'https://sporza.be/test-1'$$ || '; select 1/(select count(*) from news_items where title = ''Fake'')', 'a signed-in user cannot change news');
reset role;
select pg_temp.fails($$insert into news_items (source_id, url, title, published_at, category, lang) values ('sporza', 'javascript:alert(1)', 'x', now(), 'local', 'nl')$$, 'only web links are stored');
delete from news_items where url = 'https://sporza.be/test-1';
reset role;
insert into news_items (source_id, url, title, published_at, category, lang) values
  ('sporza', 'https://sporza.be/m1', 'Voetbal 1', now(), 'local', 'nl'),
  ('sporza', 'https://sporza.be/m2', 'Voetbal 2', now() - interval '1 minute', 'local', 'nl'),
  ('runnersworld', 'https://www.runnersworld.com/m3', 'Run', now() - interval '1 day', 'running', 'en'),
  ('runnersworld', 'https://www.runnersworld.com/m4', 'No picture', now(), 'running', 'en');
update news_items set image_url = 'https://img.test/x.jpg' where url like 'https://%/m_' and title <> 'No picture';
set role anon;
select pg_temp.ok((select array_agg(title) from news_mix(null, 0, 2)) @> array['Voetbal 1', 'Run'], 'All mixes topics: the newest of each topic comes first');
select pg_temp.ok((select count(*) from news_mix('en', 0, 10)) = 1, 'and filters on language');
select pg_temp.ok(not exists (select 1 from news_mix(null, 0, 60) where title = 'No picture'), 'articles without a picture are left out');
reset role;
delete from news_items where url like 'https://%/m_';

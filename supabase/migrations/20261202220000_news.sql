-- News: fitness and sports headlines from RSS feeds, refreshed by the `news` edge function every few hours.
-- Only the title, a short intro, the picture and the link are kept; the article itself stays on the source's site.
-- Everyone may read them, also visitors without an account. Only the edge function (service role) writes.

create table public.news_sources (
  id          text primary key,
  name        text not null,
  feed_url    text not null,
  site_url    text not null,
  category    text not null check (category in ('running', 'cycling', 'strength', 'science', 'health', 'local')),
  lang        text not null check (lang in ('nl', 'en')),
  active      boolean not null default true,
  last_ok_at  timestamptz,
  last_error  text
);

create table public.news_items (
  id           uuid primary key default gen_random_uuid(),
  source_id    text not null references public.news_sources(id) on delete cascade,
  url          text not null unique check (url ~ '^https?://'),
  title        text not null check (char_length(title) between 1 and 300),
  summary      text not null default '' check (char_length(summary) <= 400),
  image_url    text check (image_url is null or image_url ~ '^https://'),
  published_at timestamptz not null,
  category     text not null,
  lang         text not null,
  created_at   timestamptz not null default now()
);
create index on public.news_items (published_at desc);
create index on public.news_items (category, published_at desc);

alter table public.news_sources enable row level security;
alter table public.news_items enable row level security;
create policy news_sources_read on public.news_sources for select to anon, authenticated using (active);
create policy news_items_read on public.news_items for select to anon, authenticated using (true);
grant select on public.news_sources, public.news_items to anon, authenticated;

insert into public.news_sources (id, name, feed_url, site_url, category, lang) values
  ('runnersworld',   'Runner''s World',     'https://www.runnersworld.com/rss/all.xml/',                       'https://www.runnersworld.com',   'running',  'en'),
  ('irunfar',        'iRunFar',             'https://www.irunfar.com/feed',                                    'https://www.irunfar.com',        'running',  'en'),
  ('letsrun',        'LetsRun',             'https://www.letsrun.com/feed/',                                   'https://www.letsrun.com',        'running',  'en'),
  ('cyclingnews',    'Cyclingnews',         'https://www.cyclingnews.com/feeds.xml',                           'https://www.cyclingnews.com',    'cycling',  'en'),
  ('cyclingweekly',  'Cycling Weekly',      'https://www.cyclingweekly.com/feeds.xml',                         'https://www.cyclingweekly.com',  'cycling',  'en'),
  ('sbs',            'Stronger By Science', 'https://www.strongerbyscience.com/feed/',                         'https://www.strongerbyscience.com', 'strength', 'en'),
  ('muscleandfitness','Muscle & Fitness',   'https://www.muscleandfitness.com/feed/',                          'https://www.muscleandfitness.com', 'strength', 'en'),
  ('hyrox',          'HYROX',               'https://hyrox.com/feed/',                                         'https://hyrox.com',              'strength', 'en'),
  ('sd-health',      'ScienceDaily',        'https://www.sciencedaily.com/rss/top/health.xml',                 'https://www.sciencedaily.com',   'science',  'en'),
  ('sd-fitness',     'ScienceDaily',        'https://www.sciencedaily.com/rss/health_medicine/fitness.xml',    'https://www.sciencedaily.com',   'science',  'en'),
  ('sd-sportsmed',   'ScienceDaily',        'https://www.sciencedaily.com/rss/health_medicine/sports_medicine.xml', 'https://www.sciencedaily.com', 'science', 'en'),
  ('sd-nutrition',   'ScienceDaily',        'https://www.sciencedaily.com/rss/health_medicine/nutrition.xml',  'https://www.sciencedaily.com',   'science',  'en'),
  ('medicalxpress',  'Medical Xpress',      'https://medicalxpress.com/rss-feed/sports-medicine-news/',        'https://medicalxpress.com',      'science',  'en'),
  ('scienceforsport','Science for Sport',   'https://www.scienceforsport.com/feed/',                           'https://www.scienceforsport.com','science',  'en'),
  ('trainingpeaks',  'TrainingPeaks',       'https://www.trainingpeaks.com/feed/',                             'https://www.trainingpeaks.com',  'science',  'en'),
  ('mysportscience', 'mySportScience',      'https://www.mysportscience.com/blog-feed.xml',                    'https://www.mysportscience.com', 'science',  'en'),
  ('bjsm-blog',      'BJSM Blog',           'https://blogs.bmj.com/bjsm/feed/',                                'https://blogs.bmj.com/bjsm',     'health',   'en'),
  ('sleepfoundation','Sleep Foundation',    'https://www.sleepfoundation.org/feed',                            'https://www.sleepfoundation.org','health',   'en'),
  ('sporza',         'Sporza',              'https://sporza.be/nl.rss.xml',                                    'https://sporza.be',              'local',    'nl'),
  ('nos-sport',      'NOS Sport',           'https://feeds.nos.nl/nossportalgemeen',                           'https://nos.nl/sport',           'local',    'nl'),
  ('nos-wielrennen', 'NOS Wielrennen',      'https://feeds.nos.nl/nossportwielrennen',                         'https://nos.nl/sport',           'cycling',  'nl'),
  ('sportnieuws',    'Sportnieuws.nl',      'https://sportnieuws.nl/rss',                                      'https://sportnieuws.nl',         'local',    'nl'),
  ('sportnieuws-wielrennen', 'Sportnieuws.nl', 'https://sportnieuws.nl/rss/wielrennen',                        'https://sportnieuws.nl',         'cycling',  'nl');

-- News shows only articles that come with a picture.
create or replace function public.news_mix(p_lang text default null, p_offset int default 0, p_limit int default 24)
returns table (id uuid, url text, title text, summary text, image_url text, published_at timestamptz, category text, lang text, source_name text)
language sql stable set search_path = '' as $$
  select i.id, i.url, i.title, i.summary, i.image_url, i.published_at, i.category, i.lang, s.name
  from (select n.*, row_number() over (partition by n.category order by n.published_at desc) as r
        from public.news_items n where n.image_url is not null and (p_lang is null or n.lang = p_lang)) i
  join public.news_sources s on s.id = i.source_id
  order by i.r, i.published_at desc
  offset greatest(p_offset, 0) limit least(greatest(p_limit, 1), 60)
$$;

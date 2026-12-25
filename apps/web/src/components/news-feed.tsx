'use client';
import { dateLocale, t as tr, useT } from '@/lib/i18n';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

// News: headlines from fitness and sports sites, fetched every few hours by the server (edge function `news`).
// We show the title, a short intro and the picture; the full article opens on the source's own site.

type Item = { id: string; url: string; title: string; summary: string; image_url: string | null; published_at: string; category: string; lang: string; news_sources: { name: string } | null };
const CATS: [string, string][] = [['', 'All'], ['running', 'Running'], ['cycling', 'Cycling'], ['strength', 'Strength, CrossFit & Hyrox'], ['science', 'Science & nutrition'], ['health', 'Health & recovery'], ['local', 'Belgium & Netherlands']];
const LANGS: [string, string][] = [['', 'All languages'], ['nl', 'Nederlands'], ['en', 'English']];
const PAGE = 24;   // only articles with a picture are shown (news_mix and the topic query both filter)

function ago(iso: string, now: number) {
  const m = Math.round((now - new Date(iso).getTime()) / 60e3);
  if (m < 60) return tr('{a} min ago', { a: Math.max(1, m) });
  if (m < 24 * 60) return tr('{a} h ago', { a: Math.round(m / 60) });
  if (m < 48 * 60) return tr('Yesterday');
  return new Date(iso).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short' });
}

export function NewsFeed() {
  const tx = useT();
  const [cat, setCat] = useState('');
  const [lang, setLang] = useState('');
  const [list, setList] = useState<Item[] | null>(null);
  const [more, setMore] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [now] = useState(() => Date.now());

  async function load(from: number) {
    if (!cat) {   // All: every topic takes turns, so busy sports feeds do not crowd out the rest
      const { data, error } = await supabase.rpc('news_mix', { p_lang: lang || undefined, p_offset: from, p_limit: PAGE });
      return { rows: (data ?? []).map((r) => ({ ...r, news_sources: { name: r.source_name } })) as Item[], error };
    }
    let q = supabase.from('news_items').select('id, url, title, summary, image_url, published_at, category, lang, news_sources(name)')
      .not('image_url', 'is', null)   // only articles with a picture
      .order('published_at', { ascending: false }).range(from, from + PAGE - 1);
    if (cat) q = q.eq('category', cat);
    if (lang) q = q.eq('lang', lang);
    const { data, error } = await q;
    return { rows: (data as Item[] | null) ?? [], error };
  }
  useEffect(() => {
    let live = true;
    load(0).then(({ rows, error }) => {
      if (!live) return;
      setError(error ? tx('The news could not be loaded. Reload the page to try again.') : '');
      setList(rows); setMore(rows.length === PAGE);
    });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cat, lang]);

  async function loadMore() {
    setBusy(true);
    const { rows } = await load(list?.length ?? 0);
    setBusy(false);
    setList((l) => [...(l ?? []), ...rows]); setMore(rows.length === PAGE);
  }

  const [lead, ...rest] = list ?? [];
  return (
    <div>
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={tx('Topic')}>
        {CATS.map(([v, l]) => (
          <button key={v} onClick={() => { setCat(v); setList(null); }} aria-pressed={cat === v}
            className="min-h-10 rounded-md border border-line bg-surface px-3 text-sm hover:border-muted aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-ground">{tx(l)}</button>
        ))}
        <select aria-label={tx('Language')} value={lang} onChange={(e) => { setLang(e.target.value); setList(null); }} className="field ml-auto w-auto min-h-10 py-0 text-sm">
          {LANGS.map(([v, l]) => <option key={v} value={v}>{tx(l)}</option>)}
        </select>
      </div>
      {error && <p role="alert" className="mt-6 text-danger">{error}</p>}
      {list === null ? <p className="mt-8 text-muted">{tx('Loading the news…')}</p>
        : !list.length ? <p className="mt-8 rounded-lg border border-line bg-surface px-5 py-4 text-muted">{tx('No news in this topic yet. New articles come in every few hours.')}</p>
        : (
          <>
            {/* the newest story gets the room */}
            <a href={lead.url} target="_blank" rel="noopener noreferrer"
              className="group mt-6 grid overflow-hidden rounded-lg bg-ink text-ground md:grid-cols-[1.3fr_1fr]">
              {lead.image_url
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={lead.image_url} alt="" width={1600} height={900} decoding="async" loading="eager" referrerPolicy="no-referrer" className="aspect-[16/9] size-full object-cover md:aspect-auto md:max-h-[380px]" />
                : <div className="hidden bg-raised/10 md:block" aria-hidden="true" />}
              <div className="flex flex-col justify-end gap-3 p-6 md:p-8">
                <p className="text-sm text-ground/70"><span className="rounded-sm bg-volt px-1.5 py-0.5 font-semibold text-volt-ink">{lead.news_sources?.name}</span> · {ago(lead.published_at, now)}</p>
                <h2 className="text-[clamp(24px,2.6vw,34px)] group-hover:underline group-hover:underline-offset-4">{tx(lead.title)}</h2>
                {lead.summary && <p className="text-ground/80">{lead.summary}</p>}
              </div>
            </a>
            <ul className="mt-6 grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {rest.map((n) => (
                <li key={n.id}>
                  <a href={n.url} target="_blank" rel="noopener noreferrer" className="group block">
                    {n.image_url
                      // eslint-disable-next-line @next/next/no-img-element
                      ? <img src={n.image_url} alt="" width={1600} height={900} decoding="async" loading="lazy" referrerPolicy="no-referrer" className="aspect-[16/9] w-full rounded-md bg-raised object-cover" />
                      : <div className="grid aspect-[16/9] w-full place-items-center rounded-md bg-raised text-sm font-semibold text-muted" aria-hidden="true">{n.news_sources?.name}</div>}
                    <p className="mt-3 text-sm text-muted">{n.news_sources?.name} · {ago(n.published_at, now)}</p>
                    <h3 className="mt-1 text-lg leading-snug [font-stretch:100%] group-hover:underline group-hover:underline-offset-4">{tx(n.title)}</h3>
                    {n.summary && <p className="mt-1.5 line-clamp-3 text-sm text-muted">{n.summary}</p>}
                  </a>
                </li>
              ))}
            </ul>
            {more && <button onClick={loadMore} disabled={busy} className="btn btn-quiet mt-10">{busy ? tx('Loading…') : tx('More news')}</button>}
          </>
        )}
      <p className="mt-10 text-sm text-muted">{tx('Headlines and short intros from the sites listed; each article opens on the site that wrote it. Updated every three hours.')}</p>
    </div>
  );
}

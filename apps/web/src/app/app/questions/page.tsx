'use client';
// Questions and answers about training, food and recovery: search in your own words, the most read ones on top, and everything by
// category. The texts are in the app (packages/core/src/faq-data.ts), so it works without signal; only the counts come from the
// server. ?q=12 opens one question, so an answer can be linked to.
import { type Faq, faqList, popular, searchFaq } from '@trainbord/core/faq';
import type { BellaWho } from '@trainbord/core/bella';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useDeferredValue, useEffect, useRef, useState } from 'react';
import { askBella } from '@/components/bella';
import { readLasting } from '@/lib/cache';
import { useLang, useT } from '@/lib/i18n';
import { useRole } from '@/lib/role';
import { supabase } from '@/lib/supabase';

export default function Page() {
  const tx = useT();
  return <Suspense fallback={<p className="text-muted">{tx('Loading…')}</p>}><Questions /></Suspense>;
}

type Level = '' | 'Beginner' | 'Gevorderd';
function Questions() {
  const tx = useT(), lang = useLang(), role = useRole(), router = useRouter(), asked = Number(useSearchParams().get('q')) || 0;
  const who: BellaWho = role === 'coach' ? 'c' : readLasting<boolean>('coached') ? 'a' : 's';
  const [times, setTimes] = useState<Record<string, number>>({});
  const [text, setText] = useState(''), [category, setCategory] = useState(''), [level, setLevel] = useState<Level>('');
  const look = useDeferredValue(text), top = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let live = true;
    supabase.from('faq_counts').select('key, times').order('times', { ascending: false }).limit(1000).then(({ data }) => { if (live && data) setTimes(Object.fromEntries(data.map((x) => [x.key, Number(x.times)]))); });   // no signal: a fixed list on top
    return () => { live = false; };
  }, []);
  const all = faqList(lang, who, times), byId = new Map(all.map((f) => [f.id, f]));
  const categories = [...new Set(all.map((f) => f.category))];
  const fits = (f: Faq) => !level || f.difficulty === level;
  const found = searchFaq(all, look, lang).filter(fits);
  const searching = look.trim().length >= 2, one = asked ? byId.get(asked) : undefined, most = popular(all.filter(fits));
  const open = (id: number) => { setText(''); router.push(`/app/questions?q=${id}`, { scroll: false }); window.setTimeout(() => top.current?.scrollIntoView({ block: 'start' }), 60); };
  const list = (items: Faq[], from = '') => <ul className="mt-3 divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface">{items.map((f) => <Item key={`${from}${f.id}`} f={f} byId={byId} onOpen={open} />)}</ul>;

  return (
    <div className="max-w-3xl">
      <title>{tx('Questions and answers')}</title>
      <h1 className="text-[clamp(36px,5vw,56px)] leading-tight">{tx('Questions and answers')}</h1>
      <p className="mt-3 max-w-[62ch] text-muted">{tx('About training, food and recovery. General advice for healthy adults: it does not replace your doctor.')}</p>

      <form role="search" className="mt-6" action={() => { (document.activeElement as HTMLElement | null)?.blur(); }}>
        <label className="sr-only" htmlFor="faq-search">{tx('Search or type your question')}</label>
        <input id="faq-search" type="search" value={text} onChange={(e) => setText(e.target.value)} maxLength={200} autoComplete="off" enterKeyHint="search" placeholder={tx('Search or type your question')} className="field min-h-12 w-full" />
      </form>
      <div role="group" aria-label={tx('Level')} className="mt-3 flex flex-wrap gap-2">
        {([['', 'All levels'], ['Beginner', 'Beginner'], ['Gevorderd', 'Advanced']] as const).map(([k, n]) => (
          <button key={k} type="button" aria-pressed={level === k} onClick={() => setLevel(k)} className="min-h-11 rounded-full border border-line bg-surface px-4 text-sm transition-colors hover:border-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-ground">{tx(n)}</button>
        ))}
      </div>

      <div ref={top} className="scroll-mt-20" />
      {one && !searching && (
        <section aria-label={one.question} className="mt-8 rounded-lg border border-line bg-surface p-5">
          <h2 className="text-[26px] leading-snug">{one.question}</h2>
          <Body f={one} byId={byId} onOpen={open} />
          <Link href="/app/questions" scroll={false} className="mt-4 inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4">{tx('All questions')}</Link>
        </section>
      )}

      {searching ? (
        <section className="mt-8">
          <h2 className="text-[26px]" role="status">{found.length === 1 ? tx('1 answer') : found.length ? tx('{n} answers', { n: found.length }) : tx('No answer found')}</h2>
          {found.length > 0 ? list(found) : <p className="mt-2">{tx('Try other words, or ask Bella.')}</p>}
          <button type="button" onClick={() => askBella(text.trim())} className="btn btn-quiet mt-4 min-h-11">{tx('Ask Bella this question')}</button>
        </section>
      ) : (
        <>
          {most.list.length > 0 && <section className="mt-10"><h2 className="text-[28px]">{most.counted ? tx('Most read') : tx('Good to start with')}</h2>{list(most.list, 'm')}</section>}
          <section className="mt-10">
            <h2 className="text-[28px]">{tx('By category')}</h2>
            <div className="mt-3 space-y-2">
              {categories.map((c) => { const items = all.filter((f) => f.category === c && fits(f)), on = category === c; return items.length > 0 && (
                <div key={c}>
                  <button type="button" aria-expanded={on} onClick={() => setCategory(on ? '' : c)} className="flex min-h-14 w-full items-center justify-between gap-4 rounded-lg border border-line bg-surface px-4 text-left transition-colors hover:border-ink">
                    <span className="text-lg font-semibold">{c}</span><span className="shrink-0 text-sm text-muted">{items.length}</span>
                  </button>
                  {on && list(items)}
                </div>
              ); })}
            </div>
          </section>
        </>
      )}
    </div>
  );
}

const counted = new Set<number>();   // once per visit
/** A question that opens in place; opening it counts, without a name. */
function Item({ f, byId, onOpen }: { f: Faq; byId: Map<number, Faq>; onOpen: (id: number) => void }) {
  const [on, setOn] = useState(false);
  return (
    <li>
      <button type="button" aria-expanded={on} onClick={() => setOn(!on)} className="flex min-h-14 w-full items-center justify-between gap-4 px-4 py-3 text-left hover:bg-raised">
        <span className={on ? 'font-semibold' : ''}>{f.question}</span>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`shrink-0 text-muted transition-transform ${on ? 'rotate-180' : ''}`}><path d="m6 9 6 6 6-6" /></svg>
      </button>
      {on && <div className="px-4 pb-5 pt-2"><Body f={f} byId={byId} onOpen={onOpen} /></div>}
    </li>
  );
}

function Body({ f, byId, onOpen }: { f: Faq; byId: Map<number, Faq>; onOpen: (id: number) => void }) {
  const tx = useT(), next = f.related_questions.map((id) => byId.get(id)).filter((x): x is Faq => !!x);
  useEffect(() => { if (counted.has(f.id)) return; counted.add(f.id); supabase.rpc('faq_opened', { p_key: f.key }).then(() => {}, () => { /* no signal: only a count */ }); }, [f.id, f.key]);
  return (
    <>
      {f.medical && <p className="mt-2 border-l-2 border-danger pl-3 text-[15px]">{tx('This is about your health. Bella cannot examine you: with doubt or lasting trouble, ask your doctor.')}</p>}
      {f.answer.split('\n\n').map((p) => <p key={p} className="mt-3 max-w-[62ch] first:mt-0">{p}</p>)}
      <p className="mt-3 text-sm text-muted">{tx('Level')}: {tx(f.difficulty === 'Beginner' ? 'Beginner' : 'Advanced')}</p>
      {f.link && <Link href={f.link.href} className="btn btn-primary mt-3 min-h-11">{tx('Open {p}', { p: tx(f.link.page) })}</Link>}
      {next.length > 0 && <div className="mt-5"><p className="text-sm text-muted">{tx('Also read')}</p>
        <ul className="mt-2 grid gap-2">{next.map((n) => <li key={n.id}><button type="button" onClick={() => onOpen(n.id)} className="min-h-11 w-full rounded-md border border-line bg-ground px-3 py-2 text-left text-[15px] transition-colors hover:border-ink">{n.question}</button></li>)}</ul></div>}
      {f.sources.length > 0 && <details className="mt-4 text-sm"><summary className="min-h-9 cursor-pointer text-muted">{tx('Sources')}</summary><ul className="space-y-1">{f.sources.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">{s.name}</a></li>)}</ul></details>}
    </>
  );
}

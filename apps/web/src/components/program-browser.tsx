'use client';
// Finding a program: first what you want to do (ten tiles), then the program; how many days a week is a setting of the program.
// Used by the athlete's catalogue and by the coach's own list. The chosen category is in the address, so "back" works.
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { CATEGORIES, type Family, type FamilyPlan, GROUPS, categoryOf, families, familyTitle, shelves } from '@trainbord/core/program-family';
import { GOAL_PHOTO, Photo } from '@/components/photo';
import { LEVELS, goalLabel, levelLabel } from '@/lib/data';
import { useT } from '@/lib/i18n';
import { exProgram, exText } from '@/lib/i18n/exercises';

type P = FamilyPlan & { description: string };
export const words = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const GEN = { program: 'Program generator', run: 'Running generator', tri: 'Triathlon generator', hyroxplan: 'Hyrox generator', combo: 'Running + strength', bike: 'Cycling generator', swim: 'Swimming generator', mobility: 'Mobility generator' } as const;

export function ProgramBrowser<T extends P>({ plans, href, note, every = false, top, apart }: {
  plans: T[]; href: (id: string) => string; note?: (p: T) => string;
  top?: React.ReactNode;   // above the categories, gone once a category or a search is open
  apart?: (p: T) => boolean;   // stands in `top`, so not in a category; searching does find it
  every?: boolean;   // a coach opens each number of days on its own, to edit it
}) {
  const tx = useT(), sp = useSearchParams();
  const cat = CATEGORIES.find((c) => c.key === sp.get('c')), other = sp.get('c') === 'other';
  const [q, setQ] = useState('');
  const [level, setLevel] = useState(0);
  const go = (c: string) => {
    const next = new URLSearchParams(sp.toString());
    if (c) next.set('c', c); else next.delete('c');
    window.history.pushState(null, '', `${window.location.pathname}${next.size ? `?${next}` : ''}`);
    setLevel(0); window.scrollTo(0, 0);
  };
  const known = new Set(CATEGORIES.flatMap((c) => c.goals));
  const inCat = (c: string) => plans.filter((p) => !apart?.(p)).filter((p) => (c === 'other' ? !known.has(p.goal) : CATEGORIES.find((x) => x.key === c)!.goals.includes(p.goal)));
  const asked = words(q).split(/\s+/).filter(Boolean);
  const found = asked.length ? plans.filter((p) => { const hay = words(`${tx(p.title)} ${p.title} ${p.description} ${exProgram(p.description)} ${goalLabel(p.goal)}`); return asked.every((w) => hay.includes(w)); }) : null;
  const pool = found ?? (cat || other ? inCat(cat?.key ?? 'other') : null);
  const all = pool ? families(pool) : [];
  const levels = LEVELS.filter(([l]) => all.some((f) => f.plans.some((p) => p.level === l)));
  const shown = level ? all.filter((f) => f.plans.some((p) => p.level === level)) : all;
  // on their shelves, from the first step to the hardest; what was searched for goes by category
  const parts = found
    ? [...CATEGORIES.map((c) => ({ label: c.label, items: shelves(c.key, shown.filter((f) => categoryOf(f.goal)?.key === c.key)).flatMap((x) => x.items) })), { label: 'Other', items: shown.filter((f) => !categoryOf(f.goal)) }].filter((x) => x.items.length)
    : shelves(cat?.key ?? 'other', shown);

  const card = (f: Family<T>) => {
    const main = level ? f.plans.find((p) => p.level === level)! : f.main;
    const ds = [...new Set(f.plans.map((p) => p.sessions_per_week).filter((n) => n > 0))], ls = f.plans.map((p) => p.level).filter((l): l is number => !!l), ws = [...new Set(f.plans.map((p) => p.duration_weeks).filter((w): w is number => !!w))].sort((a, b) => a - b);
    const lo = Math.min(...ls), hi = Math.max(...ls);
    const meta = [note?.(main), ls.length ? (lo === hi ? levelLabel(lo) : tx('{a} to {b}', { a: levelLabel(lo), b: levelLabel(hi).toLowerCase() })) : '',
      ds.length ? tx('{n}× per week', { n: ds.length > 2 && ds.at(-1)! - ds[0] === ds.length - 1 ? `${ds[0]}–${ds.at(-1)}` : ds.join(' / ') }) : '', ws.length ? tx('{n} weeks', { n: ws.length > 1 ? `${ws[0]}–${ws.at(-1)}` : ws[0] }) : ''].filter(Boolean).join(' · ');
    const title = familyTitle(f, exText(tx(main.title)));
    return (
      <li key={f.key}>
        <Link href={href(main.id)} className="flex items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-raised"><span className="min-w-0"><span className="block font-semibold">{title}</span><span className="mt-0.5 block text-sm text-muted">{meta}</span></span><span aria-hidden="true" className="text-xl text-muted">›</span></Link>
        {every && f.plans.length > 1 && (
          <p className="flex flex-wrap items-center gap-2 px-5 pb-4 text-sm"><span className="text-muted">{tx('Days a week')}</span>
            {f.plans.map((p) => <Link key={p.id} href={href(p.id)} className="flex min-h-10 min-w-10 items-center justify-center rounded-md border border-line px-2 font-semibold hover:border-ink" aria-label={exText(tx(p.title))}>{p.sessions_per_week}</Link>)}</p>
        )}
      </li>
    );
  };

  return (
    <>
      <label className="mt-6 block max-w-md">
        <span className="sr-only">{tx('Search programs')}</span>
        <input type="search" value={q} onChange={(e) => { setQ(e.target.value); setLevel(0); }} placeholder={tx('Search, e.g. marathon, kracht, thuis')} className="field" />
      </label>
      {!pool ? <>{top}{
        [...GROUPS, { label: 'Other', keys: ['other'] }].map((g) => {
          const cats = g.keys.map((k) => CATEGORIES.find((c) => c.key === k) ?? { key: 'other', label: 'Other', photo: '' }).map((c) => ({ ...c, n: families(inCat(c.key)).length })).filter((c) => c.n);
          if (!cats.length) return null;
          return (
            <section key={g.label} className="mt-8">
              <h3 className="font-display text-[24px] font-normal leading-tight">{tx(g.label)}</h3>
              <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {cats.map((c) => {
                  const ph = GOAL_PHOTO[c.photo];
                  return (
                    <li key={c.key}>
                      <button type="button" onClick={() => go(c.key)} className="group block h-full w-full overflow-hidden rounded-lg border border-line bg-surface text-left transition-colors hover:border-muted">
                        <span className="block aspect-[3/2] overflow-hidden bg-raised">{ph && <Photo name={ph.name} alt="" position={ph.position} sizes="(min-width: 1024px) 240px, 50vw" />}</span>
                        <span className="block p-3 sm:p-4"><span className="block font-semibold leading-tight [hyphens:auto]">{tx(c.label)}</span>
                          <span className="mt-1 block text-sm text-muted">{c.n === 1 ? tx('1 program') : tx('{n} programs', { n: c.n })}</span></span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })
      }</> : (
        <>
          <div className="mt-6 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h2 className="text-[28px]">{found ? tx('Search results') : tx(cat?.label ?? 'Other')}</h2>
            {!found && <button type="button" onClick={() => go('')} className="min-h-11 text-sm underline underline-offset-4">{tx('All categories')}</button>}
          </div>
          {all.length > 4 && levels.length > 1 && (
            <div role="group" aria-label={tx('Level')} className="mt-3 flex flex-wrap gap-1.5">
              {([[0, 'Every level'], ...levels] as [number, string][]).map(([v, l]) => (
                <button key={v} type="button" aria-pressed={v === level} onClick={() => setLevel(v)} className="min-h-10 rounded-full border border-line px-3 text-sm hover:border-muted aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface">{tx(l)}</button>
              ))}
            </div>
          )}
          <p className="sr-only" aria-live="polite">{shown.length === 1 ? tx('1 program') : tx('{n} programs', { n: shown.length })}</p>
          {!shown.length && <p className="mt-4">{tx('No program matches.')}</p>}
          {parts.map((x) => (
            <section key={x.label} className="mt-7">
              {x.label && <h3 className="mb-2 font-display text-[22px] font-normal leading-tight">{tx(x.label)}</h3>}
              <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface">{x.items.map((f) => card(f as Family<T>))}</ul>
            </section>
          ))}
          {!found && cat?.generators?.map((g) => (
            <Link key={g} href={`/app/generator?m=${g}`} className="mt-3 flex items-center justify-between gap-4 rounded-lg border border-dashed border-muted bg-surface p-5 first-of-type:mt-6 hover:border-ink">
              <span><span className="block font-semibold">{tx('Rather made to measure?')}</span><span className="mt-1 block text-sm text-muted">{tx(GEN[g])}</span></span><span aria-hidden="true" className="text-xl text-muted">›</span>
            </Link>
          ))}
        </>
      )}
    </>
  );
}

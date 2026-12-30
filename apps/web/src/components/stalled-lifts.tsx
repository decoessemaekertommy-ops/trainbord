'use client';
// Lifts that have not moved for three weeks or more, with something to try. For the coach, and for who trains without one.
import { useEffect, useState } from 'react';
import { stallTip } from '@trainbord/core/places';
import { dateLocale, useT } from '@/lib/i18n';
import { exName } from '@/lib/i18n/exercises';
import { supabase } from '@/lib/supabase';

export type Stalled = { athlete_id: string; exercise_name: string; best_kg: number; best_reps: number; since: string; workouts: number; rpe: number | null };
export async function stalledLifts(athletes: string[]): Promise<Stalled[]> {
  const { data, error } = await supabase.rpc('stalled_lifts', { p_athletes: athletes });
  return error ? [] : (data ?? []).map((r) => ({ ...r, best_kg: Number(r.best_kg), rpe: r.rpe == null ? null : Number(r.rpe) }));
}
export const weeksStill = (s: Stalled) => Math.max(3, Math.floor((Date.now() - Date.parse(s.since)) / 6048e5));

export function StalledLifts({ athleteId }: { athleteId: string }) {
  const tx = useT(), [list, setList] = useState<Stalled[]>([]);
  useEffect(() => {
    let live = true;
    stalledLifts([athleteId]).then((l) => { if (!live) return; setList(l); if (window.location.hash === '#stalled') setTimeout(() => document.getElementById('stalled')?.scrollIntoView(), 80); }).catch(() => { /* the page works without it */ });
    return () => { live = false; };
  }, [athleteId]);
  if (!list.length) return null;
  return (
    <section id="stalled" aria-labelledby="h-stalled" className="mt-10 scroll-mt-20">
      <h2 id="h-stalled" className="text-[26px]">{tx('Standing still')}</h2>
      <p className="text-sm text-muted">{tx('No better set for three weeks or more. That happens to everybody; a small change usually helps.')}</p>
      <ul className="mt-3 divide-y divide-line rounded-lg border border-line bg-surface">
        {list.slice(0, 5).map((s) => (
          <li key={s.exercise_name} className="px-4 py-3">
            <p className="flex items-baseline justify-between gap-4"><span className="font-semibold">{exName(s.exercise_name)}</span><span className="shrink-0 text-sm text-muted">{tx('{n} weeks', { n: weeksStill(s) })}</span></p>
            <p className="text-sm tabular-nums text-muted">{tx('Best set: {a} kg × {b} on {d}. Trained {n} times since.', { a: s.best_kg.toLocaleString(dateLocale()), b: s.best_reps, d: new Date(`${s.since}T12:00`).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'long' }), n: s.workouts })}</p>
            <p className="mt-1">{tx(stallTip(s))}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

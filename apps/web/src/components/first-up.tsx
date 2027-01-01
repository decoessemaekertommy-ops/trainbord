'use client';
// Just started a program: when the first training is, what comes after it, and one button. Gone after the first training.
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { INTRO } from '@trainbord/core/home-workouts';
import { useStartOwn } from '@/app/app/home-workouts';
import { dateLocale, useT } from '@/lib/i18n';
import { exText } from '@/lib/i18n/exercises';
import { inApp } from '@/lib/health';
import { supabase } from '@/lib/supabase';

export const daysOff = (today: string, day: string) => Math.round((Date.parse(`${day}T12:00Z`) - Date.parse(`${today}T12:00Z`)) / 864e5);

/** Beginning before the planned day is fine, unless there was a training yesterday or today: then the body rests first. */
export function useRested(athlete: string | undefined): boolean {
  const [ok, setOk] = useState(false);
  useEffect(() => {
    if (!athlete) return;
    let live = true;
    supabase.from('workouts').select('id', { count: 'exact', head: true }).eq('athlete_id', athlete).eq('status', 'completed').neq('title', INTRO.title).gte('ended_at', new Date(Date.now() - 48 * 36e5).toISOString())
      .then(({ count, error }) => { if (live) setOk(!error && !count); });
    return () => { live = false; };
  }, [athlete]);
  return ok;
}

export function FirstUp({ athlete, intro = false, today, first, then, busy, onStart, onOther }: {
  athlete?: string; intro?: boolean; today: string; first: { title: string; day: string; minutes: number | null }; then: { title: string; day: string }[]; busy: boolean; onStart: () => void; onOther: () => void;
}) {
  const tx = useT(), off = daysOff(today, first.day), rested = useRested(athlete), own = useStartOwn(athlete ?? '');
  const name = (day: string) => new Date(`${day}T12:00`).toLocaleDateString(dateLocale(), { weekday: 'long', day: 'numeric', month: 'long' });
  const now = off <= 0;
  return (
    <section aria-labelledby="h-firstup" className="mt-6 edge-light glow rounded-lg bg-ink p-5 text-ground sm:p-7">
      <p className="text-ground/75">{tx('Your program is ready. This is your first training:')}</p>
      <h2 id="h-firstup" className="mt-2 text-[clamp(32px,5vw,44px)] leading-tight">{now ? tx('Today') : off === 1 ? tx('Tomorrow') : name(first.day)}</h2>
      <p className="mt-1 text-lg">{exText(first.title)}{first.minutes ? ` · ${first.minutes} min` : ''}</p>
      <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
        {(now || rested) && <button type="button" onClick={onStart} disabled={busy} className="btn btn-volt min-h-12 text-lg max-sm:w-full sm:px-10">{busy ? tx('Starting…') : now ? tx('Start now') : tx('Start today already')}</button>}
        <button type="button" onClick={onOther} className={now || rested ? 'min-h-11 text-sm text-ground/80 underline underline-offset-4 hover:text-ground' : 'btn border border-ground/30 text-ground hover:bg-ground/10'}>{tx('Another day')}</button>
      </div>
      {intro && athlete && <p className="mt-5 border-t border-ground/15 pt-4 text-sm text-ground/80">{tx('Little time, or a bit nervous?')} <button type="button" onClick={() => own.start(INTRO)} disabled={!!own.busy} className="min-h-11 font-semibold text-ground underline underline-offset-4">{own.busy ? tx('Starting…') : tx('Start with 10 easy minutes')}</button></p>}
      {own.error && <p role="alert" className="text-sm text-volt">{own.error}</p>}
      {then.length > 0 && (
        <div className="mt-6 border-t border-ground/15 pt-4">
          <p className="text-sm text-ground/70">{tx('After that')}</p>
          <ul className="mt-1">{then.map((t) => <li key={t.day + t.title} className="flex flex-wrap justify-between gap-x-4 py-1"><span className="first-letter:uppercase">{name(t.day)}</span><span className="text-ground/70">{exText(t.title)}</span></li>)}</ul>
        </div>
      )}
      {!now && <p className="mt-4 text-sm text-ground/70">{tx('On the day itself your training is ready on your home screen.')}{!inApp() && <>{' '}<Link href="/app/settings#reminders" className="underline underline-offset-4">{tx('Turn on reminders')}</Link></>}</p>}
    </section>
  );
}

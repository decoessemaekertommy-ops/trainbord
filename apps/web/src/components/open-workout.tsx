'use client';
// A training from an earlier day that was started and never finished. It would stay open for good and hold up the program: go on, round off, or not done.
import Link from 'next/link';
import { useState } from 'react';
import { dateLocale, useT } from '@/lib/i18n';
import { exText } from '@/lib/i18n/exercises';
import { skipSession } from '@/lib/program';
import { supabase } from '@/lib/supabase';

export type OpenWorkout = { id: string; title: string; started: string; minutes: number; sets: number; lastSet: string | null };
export function OpenWorkouts({ list, onChange }: { list: OpenWorkout[]; onChange: () => void }) {
  const tx = useT(), [busy, setBusy] = useState(''), [error, setError] = useState(''), w = list[0];
  if (!w) return null;
  async function act(f: () => Promise<void>) { setBusy(w.id); setError(''); try { await f(); onChange(); } catch { setError(tx('This could not be saved. Check your connection and try again.')); } setBusy(''); }
  const finish = () => act(async () => {
    const start = new Date(w.started).getTime(), end = w.lastSet ? new Date(w.lastSet).getTime() : start + w.minutes * 60e3;   // it ended with the last set, not today
    const { error } = await supabase.from('workouts').update({ status: 'completed', ended_at: new Date(Math.max(start, end)).toISOString() }).eq('id', w.id).eq('status', 'in_progress');
    if (error) throw error;
  });
  return (
    <section aria-labelledby="h-open" className="mt-6 rounded-lg border border-gold bg-surface p-5">
      <h2 id="h-open" className="text-[24px] leading-tight">{tx('This training is still open')}</h2>
      <p className="mt-1"><span className="font-semibold">{exText(w.title)}</span> <span className="text-muted">· {new Date(w.started).toLocaleDateString(dateLocale(), { weekday: 'long', day: 'numeric', month: 'long' })} · {w.sets === 1 ? tx('1 set filled in') : tx('{n} sets filled in', { n: w.sets })}</span></p>
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
        {w.sets > 0 && <button type="button" onClick={finish} disabled={!!busy} className="btn btn-primary max-sm:w-full">{tx('I was done, round it off')}</button>}
        <Link href={`/app/workout?id=${w.id}`} className={`btn max-sm:w-full ${w.sets > 0 ? 'btn-quiet' : 'btn-primary'}`}>{tx('Go on with it')}</Link>
        <button type="button" onClick={() => act(async () => { await skipSession(w.id); })} disabled={!!busy} className="min-h-11 text-sm text-muted underline underline-offset-4 hover:text-ink">{tx('Did not do it')}</button>
      </div>
      {list.length > 1 && <p className="mt-3 text-sm text-muted">{tx('{n} more after this one.', { n: list.length - 1 })}</p>}
      {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
    </section>
  );
}

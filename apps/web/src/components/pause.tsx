'use client';
// Ill, on holiday or no time: the program waits. The database moves the program and the planned sessions by whole weeks and
// makes the first training afterwards a bit lighter. Why somebody takes a break is not asked and not kept.
import { useEffect, useState } from 'react';
import { Modal } from '@/components/modal';
import { isoDay } from '@/lib/data';
import { friendly } from '@/lib/errors';
import { dateLocale, useT } from '@/lib/i18n';
import { myAthleteId } from '@/lib/nutrition';
import { supabase } from '@/lib/supabase';
import { toast } from '@/lib/toast';

const plus = (n: number) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return isoDay(d); };
const long = (day: string) => new Date(`${day}T12:00`).toLocaleDateString(dateLocale(), { weekday: 'long', day: 'numeric', month: 'long' });
export type Break = { back_on: string; weeks: number; from_day: string };

/** The break somebody is in right now; undefined while it loads. */
export function useBreak(v: number): Break | null | undefined {
  const [b, setB] = useState<Break | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    myAthleteId().then((athlete) => supabase.from('athlete_pauses').select('back_on, weeks, from_day').eq('athlete_id', athlete).is('ended_at', null).gt('back_on', isoDay(new Date())).order('created_at', { ascending: false }).limit(1)
      ).then(({ data, error }) => { if (live && !error) setB(data[0] ?? null); }).catch(() => { /* no signal: no card */ });
    return () => { live = false; };
  }, [v]);
  return b;
}

export function BreakCard({ onChange }: { onChange: () => void }) {
  const tx = useT(), [v, setV] = useState(0), b = useBreak(v), [busy, setBusy] = useState(false), [error, setError] = useState('');
  if (!b) return null;
  async function back() {
    setBusy(true); setError('');
    const { error } = await supabase.rpc('end_pause');
    setBusy(false);
    if (error) return setError(friendly(error));
    toast(tx('Welcome back. Your program goes on.')); setV((x) => x + 1); onChange();
  }
  return (
    <section aria-labelledby="h-break" className="mt-6 rounded-lg border border-gold bg-surface p-5">
      <h2 id="h-break" className="text-[26px] leading-tight">{tx('You are taking a break')}</h2>
      <p className="mt-1 text-muted">{tx('Until {d}. Your program waits, and your first training back is a bit lighter.', { d: long(b.back_on) })}</p>
      <button type="button" onClick={back} disabled={busy} className="btn btn-quiet mt-4">{tx('I am back')}</button>
      {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
    </section>
  );
}

export function TakeBreak({ onChange, className = '' }: { onChange: () => void; className?: string }) {
  const tx = useT(), [v, setV] = useState(0), b = useBreak(v), [open, setOpen] = useState(false), [day, setDay] = useState(plus(7)), [busy, setBusy] = useState(false), [error, setError] = useState('');
  if (b !== null) return null;
  const from = plus(1), to = plus(60), ok = day >= from && day <= to;
  async function start() {
    setBusy(true); setError('');
    const { error } = await supabase.rpc('start_pause', { p_back: day });
    setBusy(false);
    if (error) return setError(friendly(error));
    setOpen(false); toast(tx('Your program waits for you.')); setV((x) => x + 1); onChange();
  }
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className || 'text-sm text-muted underline underline-offset-4 hover:text-ink'}>{tx('Take a break')}</button>
      {open && <Modal title={tx('Take a break')} onClose={() => setOpen(false)}>
        <p>{tx('Ill, on holiday or simply no time? Your program moves up by whole weeks, so you miss nothing and are never behind.')}</p>
        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label={tx('Back on')}>
          {([[4, 'A few days'], [7, '1 week'], [14, '2 weeks']] as const).map(([n, l]) => <button key={n} type="button" aria-pressed={day === plus(n)} onClick={() => setDay(plus(n))} className="min-h-11 rounded-md border border-line px-4 text-sm font-semibold aria-pressed:border-ink aria-pressed:bg-raised">{tx(l)}</button>)}
        </div>
        <label className="mt-4 block"><span className="mb-1 block font-semibold">{tx('Back on')}</span><input type="date" value={day} min={from} max={to} onChange={(e) => setDay(e.target.value)} className="field w-full max-w-60" /></label>
        <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-muted">
          <li>{tx('Your first training back is a bit lighter.')}</li>
          <li>{tx('With a coach? They get a notification. Appointments with your coach stay where they are: call those off yourself.')}</li>
          <li>{tx('Training for a race? Its date does not move, so make a new program afterwards.')}</li>
          <li>{tx('Were you ill? Start again once you feel fit, and ask your doctor when in doubt.')}</li>
        </ul>
        <button type="button" onClick={start} disabled={busy || !ok} className="btn btn-primary mt-5 w-full">{busy ? tx('Saving…') : tx('Start my break')}</button>
        {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
      </Modal>}
    </>
  );
}

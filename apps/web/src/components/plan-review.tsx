'use client';
import { useT, dateLocale } from '@/lib/i18n';
// Plan an intake or a follow-up review with a client in the calendar: a PT session marked as such,
// so the coach finds the form from the session and the client sees it coming.
import { useEffect, useState } from 'react';
import { supabase, userId } from '@/lib/supabase';

type Planned = { id: string; scheduled_at: string } | null;

const TITLE = { intake: 'Intake', review: 'Follow-up review', nutrition: 'Nutrition talk' } as const;
const SHORT = { intake: 'Intake', review: 'Review', nutrition: 'Nutrition talk' } as const;

export function PlanReview({ athleteId, name, date, kind = 'review', dark = false, hideDay = false, onPlanned }: {
  athleteId: string; name: string; date: string; kind?: 'intake' | 'review' | 'nutrition'; dark?: boolean; hideDay?: boolean; onPlanned?: () => void;
}) {
  const tx = useT();
  const [planned, setPlanned] = useState<Planned | undefined>(undefined);
  const [time, setTime] = useState('18:00');
  const [picked, setDay] = useState(date);
  const day = hideDay ? date : picked;   // the page shows the date already: use that one
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [v, setV] = useState(0);
  useEffect(() => {
    let live = true;
    supabase.from('workouts').select('id, scheduled_at').eq('athlete_id', athleteId).eq('purpose', kind).eq('status', 'planned')
      .gte('scheduled_at', new Date(Date.now() - 864e5).toISOString()).order('scheduled_at').limit(1)
      .then(({ data }) => { if (live) setPlanned((data?.[0] as Planned) ?? null); });
    return () => { live = false; };
  }, [athleteId, kind, v]);

  async function plan() {
    const at = new Date(`${day}T${time || '18:00'}`);
    if (Number.isNaN(at.getTime()) || at.getTime() < Date.now()) return setError(tx('Choose a moment in the future.'));
    setBusy(true); setError('');
    const { error } = await supabase.from('workouts').insert({
      athlete_id: athleteId, coach_id: await userId(), title: TITLE[kind], kind: 'other', format: 'pt',
      purpose: kind, scheduled_at: at.toISOString(), planned_minutes: kind === 'review' ? 30 : 60, source: 'coach',
    });
    setBusy(false);
    if (error) return setError(tx('It could not be planned. Try again.'));
    setV((x) => x + 1); onPlanned?.();
  }

  const muted = dark ? 'text-ground/75' : 'text-muted';
  if (planned === undefined) return null;
  if (planned) return (
    <p className="text-sm">{tx(SHORT[kind])} {tx('with')}{' '}{name} {tx('planned on')}{' '}
      <b>{new Date(planned.scheduled_at).toLocaleString(dateLocale(), { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</b>.
      <span className={muted}> {tx('Move it in the calendar.')}</span></p>
  );
  return (
    <div className="flex flex-wrap items-end gap-2">
      {!hideDay && <label className="text-sm"><span className="mb-1 block font-semibold">{tx('Day')}</span>
        <input type="date" value={day} onChange={(e) => setDay(e.target.value)} className="field text-ink" /></label>}
      <label className="text-sm"><span className="mb-1 block font-semibold">{tx('Time')}</span>
        <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="field text-ink" /></label>
      <button onClick={plan} disabled={busy} className={dark ? 'btn border border-ground/30 text-ground hover:bg-ground/10' : 'btn btn-quiet'}>{busy ? tx('Planning…') : tx('Plan in calendar')}</button>
      {error && <p role="alert" className={`w-full text-sm ${dark ? 'text-volt' : 'text-danger'}`}>{error}</p>}
    </div>
  );
}

'use client';
// On the client's page, first thing: the workout of today. One tap and the coach is in it, step by step.
// A session that is planned or busy today comes first; otherwise the next workout of the client's program.
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { PHASE_SHORT, type Phase } from '@trainbord/core/phases';
import { friendly } from '@/lib/errors';
import { dateLocale, useT } from '@/lib/i18n';
import { exText } from '@/lib/i18n/exercises';
import { formatLabel } from '@/lib/data';
import { startWithClient } from '@/lib/program';
import { supabase } from '@/lib/supabase';

type Now = { id: string; title: string; format: string; status: string; scheduled_at: string; planned_minutes: number; workout_exercises: { id: string }[] };
export type NextUp = { assignment: { id: string; plan_id: string; start_date: string; minutes?: number | null }; program: string; workout: { id: string; week: number; title: string }; weeks: number | null };

export function TodayWorkout({ athleteId, name, next, onOther }: { athleteId: string; name: string; next: NextUp | null; onOther: () => void }) {
  const tx = useT();
  const router = useRouter();
  const [now, setNow] = useState<Now[] | null>(null);
  const [phase, setPhase] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let live = true;
    const from = new Date(); from.setHours(0, 0, 0, 0);
    const to = new Date(from); to.setDate(to.getDate() + 1);
    supabase.from('workouts').select('id, title, format, status, scheduled_at, planned_minutes, workout_exercises(id)').eq('athlete_id', athleteId).neq('format', 'self').is('purpose', null)
      .in('status', ['planned', 'in_progress']).gte('scheduled_at', from.toISOString()).lt('scheduled_at', to.toISOString()).order('scheduled_at')
      .then(({ data }) => { if (live) setNow((data ?? []) as Now[]); });
    return () => { live = false; };
  }, [athleteId]);
  const plan = next?.assignment.plan_id, week = next?.workout.week;
  useEffect(() => {
    if (!plan) return;
    let live = true;
    supabase.rpc('plan_phases', { p_plan: plan }).then(({ data }) => { if (live) setPhase(data?.find((x) => x.week === week)?.phase ?? null); });
    return () => { live = false; };
  }, [plan, week]);

  async function start() {
    if (!next) return;
    setBusy(true); setError('');
    try { router.push(`/app/workout?id=${await startWithClient(next.assignment, next.workout.id, athleteId)}`); }
    catch (e) { setBusy(false); setError(friendly(e)); }
  }

  if (!now) return null;
  const s = now.find((x) => x.status === 'in_progress') ?? now[0];
  const box = 'mb-8 edge-light glow rounded-lg bg-ink p-5 text-ground sm:p-7';
  if (s) return (
    <section aria-labelledby="h-tw" className={box}>
      <h2 id="h-tw" className="text-sm font-semibold text-gold">{tx('Today\'s workout')}</h2>
      <p className="mt-1 font-display text-[clamp(28px,4vw,38px)] leading-tight">{exText(s.title)}</p>
      <p className="mt-1 text-ground/70">{[new Date(s.scheduled_at).toLocaleTimeString(dateLocale(), { hour: '2-digit', minute: '2-digit' }), tx(formatLabel(s.format)), `${s.planned_minutes} min`, tx(s.workout_exercises.length === 1 ? '1 exercise' : '{n} exercises', { n: s.workout_exercises.length })].join(' · ')}</p>
      <div className="mt-5 flex flex-wrap gap-2">
        <Link href={`/app/workout?id=${s.id}`} className="btn btn-volt min-h-12 px-6">{s.status === 'in_progress' ? tx('Continue') : tx('Open the workout')}</Link>
        <button type="button" onClick={onOther} className="btn border border-ground/30 text-ground hover:bg-ground/10">{tx('Choose another workout')}</button>
      </div>
    </section>
  );
  if (!next) return null;
  return (
    <section aria-labelledby="h-tw" className={box}>
      <h2 id="h-tw" className="text-sm font-semibold text-gold">{tx('Next workout in the program')}</h2>
      <p className="mt-1 font-display text-[clamp(28px,4vw,38px)] leading-tight">{exText(next.workout.title)}</p>
      <p className="mt-1 text-ground/70">{[exText(next.program), next.weeks ? tx('Week {w} of {n}', { w: next.workout.week, n: next.weeks }) : tx('Week {w}', { w: next.workout.week }), phase && `${tx('Phase {n}', { n: phase })}: ${tx(PHASE_SHORT[phase as Phase]).toLowerCase()}`].filter(Boolean).join(' · ')}</p>
      <div className="mt-5 flex flex-wrap gap-2">
        <button type="button" onClick={start} disabled={busy} className="btn btn-volt min-h-12 px-6">{busy ? tx('Starting…') : tx('Start with {n}', { n: name })}</button>
        <button type="button" onClick={onOther} className="btn border border-ground/30 text-ground hover:bg-ground/10">{tx('Choose another workout')}</button>
      </div>
      {error && <p role="alert" className="mt-3 text-sm">{error}</p>}
    </section>
  );
}

/** On the Training tab: does this client see the program beforehand? Off unless the coach turns it on. */
export function ShowProgramSwitch({ athleteId, name }: { athleteId: string; name: string }) {
  const tx = useT();
  const [row, setRow] = useState<{ ids: string[]; on: boolean } | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let live = true;
    supabase.from('company_clients').select('id, show_program').eq('athlete_id', athleteId).neq('status', 'ended')
      .then(({ data }) => { if (live && data?.length) setRow({ ids: data.map((x) => x.id), on: data.every((x) => x.show_program) }); });
    return () => { live = false; };
  }, [athleteId]);
  if (!row) return null;
  async function flip(on: boolean) {
    if (!row) return;
    setRow({ ...row, on }); setError('');
    const { data, error } = await supabase.from('company_clients').update({ show_program: on }).in('id', row.ids).select('id');
    if (error || data?.length !== row.ids.length) { setRow({ ...row, on: !on }); setError(tx('This could not be saved. Check your connection and try again.')); }
  }
  return (
    <div className="mt-6 rounded-lg border border-line bg-surface p-5">
      <label className="flex min-h-11 cursor-pointer items-start gap-3">
        <input type="checkbox" checked={row.on} onChange={(e) => flip(e.target.checked)} className="mt-1 size-5 shrink-0 accent-ink" />
        <span><span className="block font-semibold">{tx('{n} may see the program', { n: name })}</span>
          <span className="block text-sm text-muted">{row.on ? tx('{n} sees every week and can open and start the workouts alone. Good for coaching at a distance.', { n: name })
            : tx('{n} only sees when you train together and which week it is. After a training, everything you logged is there. Workouts you give to do alone stay visible.', { n: name })}</span></span>
      </label>
      {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
    </div>
  );
}

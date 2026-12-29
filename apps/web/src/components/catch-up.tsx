'use client';
import { useT } from '@/lib/i18n';
import { exText } from '@/lib/i18n/exercises';
// Behind on a program: one clear choice instead of a growing list. Plan the missed workouts for me (one a day from
// tomorrow, on days without other training and with enough rest for the same muscles), skip them and go on, or move the whole program a week later.
import { type Busy, loadOf, nextDay, placeAll } from '@trainbord/core/rest';
import { useState } from 'react';
import { type Assignment, type Linked, type PlanWorkout, planProgramWorkout, skipProgramWorkout } from '@/lib/program';
import { shiftProgram } from '@/components/coach-actions';
import { isoDay } from '@/lib/data';
import { friendly } from '@/lib/errors';

export type Missed = { a: Assignment; w: PlanWorkout; existing?: Linked; program: string };

/** The first day after today without training and with enough rest for these muscles; otherwise the first day without training. */
export function restDay(w: { title: string; kind?: string } | null, busy: Busy[], from = new Date()): Date {
  const d = new Date(from); d.setDate(d.getDate() + 1);
  const first = isoDay(d), day = (w && nextDay(busy, loadOf(w), first)) ?? nextDay(busy, [], first, 60) ?? first;
  return new Date(`${day}T18:00`);
}

export function CatchUp({ missed, busy: planned, dark = false, onDone }: { missed: Missed[]; busy: Busy[]; dark?: boolean; onDone: (msg: string) => void }) {
  const tx = useT();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (!missed.length) return null;
  const n = missed.length;
  const programs = [...new Map(missed.map((m) => [m.a.id, m])).values()];

  async function run(what: 'plan' | 'skip' | 'shift') {
    setBusy(true); setError('');
    try {
      if (what === 'plan') {
        const from = new Date(); from.setDate(from.getDate() + 1);
        const days = placeAll(planned, missed.map((m) => loadOf(m.w)), isoDay(from)), fit = days.filter(Boolean).length;
        if (!fit) { setError('There is no day in the next two weeks with enough rest for these workouts. Skip them, or move your program a week later.'); setBusy(false); return; }
        for (let i = 0; i < n; i++) if (days[i]) await planProgramWorkout(missed[i].a, missed[i].w, new Date(`${days[i]}T18:00`), missed[i].existing);
        onDone(`${tx(fit === 1 ? '1 workout planned at 18:00, on the first day with enough rest. Change the time in your calendar.' : '{n} workouts planned at 18:00, on days with enough rest in between. Change a time in your calendar.', { n: fit })}${fit < n ? ` ${tx('{n} did not fit in the next two weeks. Skip those, or move your program a week later.', { n: n - fit })}` : ''}`);
      } else if (what === 'skip') {
        if (!confirm(tx('Mark the missed workouts as not done and go on with the program? Your coach sees they were skipped.'))) { setBusy(false); return; }
        for (const m of missed) await skipProgramWorkout(m.a, m.w, m.existing);
        onDone(tx('Skipped. You go on with the next workout of your program.'));
      } else {
        for (const m of programs) await shiftProgram(m.a.id, m.a.start_date, 1);
        onDone(tx('Your program moved a week later.'));
      }
    } catch (e) { setError(friendly(e)); }
    setBusy(false);
  }

  const wrap = 'max-w-full whitespace-normal py-2 text-left leading-snug ';
  const quiet = wrap + (dark ? 'btn border border-ground/30 text-ground hover:bg-ground/10' : 'btn btn-quiet');
  return (
    <div className={`mt-4 rounded-md p-4 ${dark ? 'bg-ground/10' : 'border border-line bg-surface'}`}>
      <p className="font-semibold">{tx(n === 1 ? 'You missed 1 workout' : 'You missed {n} workouts', { n })}{programs.length === 1 ? ` (${tx(programs[0].program)})` : ''}.</p>
      <p className={`mt-1 text-sm ${dark ? 'text-ground/70' : 'text-muted'}`}>{missed.slice(0, 4).map((m) => exText(m.w.title)).join(', ')}{n > 4 ? ` ${tx('and {n} more', { n: n - 4 })}` : ''}{tx('. What do you want to do?')}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button onClick={() => run('plan')} disabled={busy} className={wrap + (dark ? 'btn btn-volt' : 'btn btn-primary')}>{tx('Catch up: plan them for me')}</button>
        <button onClick={() => run('skip')} disabled={busy} className={quiet}>{tx('Skip them and go on')}</button>
        <button onClick={() => run('shift')} disabled={busy} className={quiet}>{tx('Move my program a week later')}</button>
      </div>
      {error && <p role="alert" className={`mt-2 text-sm ${dark ? 'text-volt' : 'text-danger'}`}>{tx(error)}</p>}
    </div>
  );
}

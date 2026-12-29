'use client';
import { type Busy, loadOf } from '@trainbord/core/rest';
import { RestCheck } from '@/components/rest-check';
import { TextMorph } from '@/components/motion';
import { useT, dateLocale } from '@/lib/i18n';
import { DateField } from '@/components/date-field';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { workoutLabel } from '@/lib/plan-label';
import { Modal } from '@/components/modal';
import { isoDay } from '@/lib/data';
import { planProgramWorkout, startProgramWorkout } from '@/lib/program';
import { friendly } from '@/lib/errors';
import { Todo } from './shared';


export function OwnPlanDialog({ at, todo, todos, busyBut, onClose, onDone }: { at: string; /** the other trainings, without this one */ busyBut: (id: string) => Busy[]; todo?: Todo; todos: Todo[]; onClose: () => void; onDone: () => void }) {
  const tx = useT();
  const router = useRouter();
  const [date, time0] = at.split('T');
  const [pick, setPick] = useState(todo ? todo.pw.id : todos[0]?.pw.id ?? '');
  const [day, setDay] = useState(date);
  const [time, setTime] = useState(time0);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const t = todos.find((x) => x.pw.id === pick);

  async function plan() {
    if (!t) return;
    setBusy(true); setError('');
    try { await planProgramWorkout(t.a, t.pw, new Date(`${day}T${time}`)); onDone(); }
    catch (e) { setBusy(false); setError(friendly(e)); }
  }
  async function startNow() {
    if (!t) return;
    setBusy(true); setError('');
    try { router.push(`/app/workout?id=${await startProgramWorkout(t.a, t.pw)}`); }
    catch (e) { setBusy(false); setError(friendly(e)); }
  }

  return (
    <Modal title={tx('Plan a workout')} onClose={onClose}>
      {!todos.length ? (
        <p className="text-muted">{tx('All workouts of your program are planned or done. PT and duo sessions are planned by your coach; classes you book with the Classes button at the top of your calendar.')}</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="sm:col-span-2"><span className="mb-1.5 block text-sm">{tx('Workout from your program')}</span>
            <select value={pick} onChange={(e) => setPick(e.target.value)} className="field">
              {todos.map((x) => <option key={x.pw.id} value={x.pw.id}>{x.plan} · {workoutLabel(x.pw)}</option>)}
            </select>
          </label>
          {t && <p className="text-sm text-muted sm:col-span-2">{tx('Suggested for')}{' '}{new Date(`${t.day}T12:00`).toLocaleDateString(dateLocale(), { weekday: 'long', day: 'numeric', month: 'long' })}{t.pw.est_minutes ? ` · ± ${t.pw.est_minutes} min` : ''}.</p>}
          <div className="sm:col-span-2"><DateField value={day} onChange={setDay} required />{t && <RestCheck day={day} load={loadOf(t.pw)} busy={busyBut(t.pw.id)} setDay={setDay} />}</div>
          <label><span className="mb-1.5 block text-sm">{tx('Time')}</span><input type="time" required step={60} value={time} onChange={(e) => setTime(e.target.value)} className="field" /></label>
          {error && <p role="alert" className="text-sm text-danger sm:col-span-2">{error}</p>}
          <button onClick={plan} disabled={busy || !t || !day || !time} className="btn btn-primary"><TextMorph>{busy ? tx('Saving…') : tx('Put in my calendar')}</TextMorph></button>
          {t && t.day <= isoDay(new Date()) && <button onClick={startNow} disabled={busy} className="btn btn-quiet">{tx('Start now')}</button>}
        </div>
      )}
    </Modal>
  );
}

export const clampMin = (m: number) => Math.min(600, Math.max(5, Math.round(m) || 60));

/**
 * Planned length in minutes. Typed freely (no browser step check that rejects 50 or 70, no 0 while the field is
 * empty); checked when leaving the field: 5 to 600. The common lengths are one tap away.
 */
export function Duration({ value, onChange }: { value: number; onChange: (m: number) => void }) {
  const tx = useT();
  const [text, setText] = useState(String(value));
  const [seen, setSeen] = useState(value);
  if (value !== seen) { setSeen(value); setText(String(value)); }   // set from outside (a program's length)
  const commit = (t: string) => { const m = clampMin(Number(t.replace(',', '.'))); setText(String(m)); onChange(m); };
  return (
    <div>
      <label><span className="mb-1.5 block text-sm">{tx('Duration (min)')}</span>
        <input type="text" inputMode="numeric" pattern="[0-9]*" value={text} aria-describedby="duration-hint"
          onChange={(e) => { const t = e.target.value.replace(/[^0-9]/g, '').slice(0, 3); setText(t); if (t && Number(t) >= 5 && Number(t) <= 600) onChange(Number(t)); }}
          onBlur={(e) => commit(e.target.value)} className="field" /></label>
      <div className="mt-1.5 flex flex-wrap gap-1" id="duration-hint">
        {[30, 45, 60, 75, 90].map((m) => (
          <button key={m} type="button" aria-pressed={value === m} onClick={() => commit(String(m))}
            className="min-h-8 rounded-full border border-line px-2.5 text-xs hover:border-muted aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface">{m}</button>
        ))}
      </div>
    </div>
  );
}


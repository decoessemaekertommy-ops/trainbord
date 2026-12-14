'use client';
import { useState } from 'react';
import { Modal } from '@/components/modal';
import { isoDay } from '@/lib/data';
import { friendly } from '@/lib/errors';

// The athlete picks when they do a workout: a day and a time of day (morning, noon, evening or an exact time).
// Used for program workouts on the home screen and the program page; the calendar has its own dialog.

const SLOTS: [string, string][] = [['07:00', 'Morning'], ['12:00', 'Noon'], ['18:00', 'Evening'], ['20:00', 'Late evening']];
const hhmm = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

export function PlanTimeDialog({ title, sub, initial, onSave, onClose }:
  { title: string; sub?: string; initial: Date; onSave: (when: Date) => Promise<void>; onClose: () => void }) {
  const [day, setDay] = useState(isoDay(initial));
  const [time, setTime] = useState(hhmm(initial));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [today] = useState(() => isoDay(new Date()));

  async function save() {
    const when = new Date(`${day}T${time}`);
    if (Number.isNaN(when.getTime())) return setError('Choose a day and a time.');
    if (when.getTime() < Date.now() - 5 * 60e3) return setError('That time has already passed. Choose a later time or another day.');
    setBusy(true); setError('');
    try { await onSave(when); }
    catch (e) { setBusy(false); setError(friendly(e)); }
  }

  return (
    <Modal title="When do you train?" onClose={onClose}>
      <p className="font-semibold">{title}</p>
      {sub && <p className="text-sm text-muted">{sub}</p>}
      <label className="mt-4 block"><span className="mb-1.5 block text-sm font-semibold">Day</span>
        <input type="date" value={day} min={today} onChange={(e) => setDay(e.target.value)} className="field w-auto" />
      </label>
      <fieldset className="mt-4">
        <legend className="mb-1.5 text-sm font-semibold">Time</legend>
        <div className="flex flex-wrap gap-2">
          {SLOTS.map(([t, l]) => (
            <button key={t} type="button" aria-pressed={time === t} onClick={() => setTime(t)}
              className="min-h-11 rounded-md border border-line bg-surface px-3 text-sm font-semibold aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-ground">
              {l} <span className="font-normal opacity-75">{t}</span>
            </button>
          ))}
          <label className="flex items-center gap-2 text-sm">or
            <input type="time" step={900} value={time} onChange={(e) => setTime(e.target.value)} aria-label="Exact time" className="field w-auto" />
          </label>
        </div>
      </fieldset>
      {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
      <button onClick={save} disabled={busy || !day || !time} className="btn btn-primary mt-5 w-full">{busy ? 'Saving…' : 'Put in my calendar'}</button>
      <p className="mt-2 text-xs text-muted">You get a reminder on that day if reminders are on. You can move it later in your calendar.</p>
    </Modal>
  );
}

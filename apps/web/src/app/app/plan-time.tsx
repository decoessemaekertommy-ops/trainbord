'use client';
import { TextMorph } from '@/components/motion';
import { useT } from '@/lib/i18n';
import { DateField } from '@/components/date-field';
import type { Busy, Load } from '@trainbord/core/rest';
import { RestCheck } from '@/components/rest-check';
import { useState } from 'react';
import { Modal } from '@/components/modal';
import { isoDay } from '@/lib/data';
import { friendly } from '@/lib/errors';

// The athlete picks when they do a workout: a day and a time of day (morning, noon, evening or an exact time).
// Used for program workouts on the home screen and the program page; the calendar has its own dialog.

const SLOTS: [string, string][] = [['07:00', 'Morning'], ['12:00', 'Noon'], ['18:00', 'Evening'], ['20:00', 'Late evening']];
const hhmm = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

export function PlanTimeDialog({ title, sub, initial, onSave, onClose, client, load = [], busy: planned = [] }:
  { /** a coach picks the day for this client */ client?: string; /** what this workout asks of the body, and the other trainings around it */ load?: Load[]; busy?: Busy[]; title: string; sub?: string; initial: Date; onSave: (when: Date) => Promise<void>; onClose: () => void }) {
  const tx = useT();
  const [day, setDay] = useState(isoDay(initial));
  const [time, setTime] = useState(hhmm(initial));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [today] = useState(() => isoDay(new Date()));

  async function save() {
    const when = new Date(`${day}T${time}`);
    if (Number.isNaN(when.getTime())) return setError(tx('Choose a day and a time.'));
    if (when.getTime() < Date.now() - 5 * 60e3) return setError(tx('That time has already passed. Choose a later time or another day.'));
    setBusy(true); setError('');
    try { await onSave(when); }
    catch (e) { setBusy(false); setError(friendly(e)); }
  }

  return (
    <Modal title={client ? tx('When does {n} train?', { n: client }) : tx('When do you train?')} onClose={onClose}>
      <p className="font-semibold">{tx(title)}</p>
      {sub && <p className="text-sm text-muted">{sub}</p>}
      <div className="mt-4"><DateField label={tx('Day')} value={day} min={today} onChange={setDay} /></div>
      <RestCheck day={day} load={load} busy={planned} setDay={setDay} />
      <fieldset className="mt-4">
        <legend className="mb-1.5 text-sm font-semibold">{tx('Time')}</legend>
        <div className="flex flex-wrap gap-2">
          {SLOTS.map(([t, l]) => (
            <button key={t} type="button" aria-pressed={time === t} onClick={() => setTime(t)}
              className="min-h-11 rounded-md border border-line bg-surface px-3 text-sm font-semibold aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-ground">
              {tx(l)} <span className="font-normal opacity-75">{tx(t)}</span>
            </button>
          ))}
          <label className="flex items-center gap-2 text-sm">{tx('or')}
            <input type="time" step={60} value={time} onChange={(e) => setTime(e.target.value)} aria-label={tx('Exact time')} className="field w-auto" />
          </label>
        </div>
      </fieldset>
      {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
      <button onClick={save} disabled={busy || !day || !time} className="btn btn-primary mt-5 w-full"><TextMorph>{busy ? tx('Saving…') : client ? tx('Put in the calendar of {n}', { n: client }) : tx('Put in my calendar')}</TextMorph></button>
      {!client && <p className="mt-2 text-xs text-muted">{tx('You get a reminder on that day if reminders are on. You can move it later in your calendar.')}</p>}
    </Modal>
  );
}

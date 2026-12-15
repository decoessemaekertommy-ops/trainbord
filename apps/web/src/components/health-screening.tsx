'use client';
import { t as tr, useT, dateLocale } from '@/lib/i18n';
// The health screening of the intake: yes/no questions; a yes sends the athlete to their doctor first, never a diagnosis.
// The athlete fills it in, the coach reads it (read-only).
import { needsParent } from '@/lib/guardian';
import { useState } from 'react';
import { type Answers, SCREENING, anyYes, screeningAdvice, screeningDone } from '@trainbord/core/intake';
import { supabase } from '@/lib/supabase';

export type Screening = { answers: Answers; any_yes: boolean; doctor_ok: boolean; note: string; completed_at: string } | null;

const chip = 'min-h-10 w-16 rounded-full border border-line text-sm hover:border-muted aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface';

/** One line for the coach. */
export function screeningLine(s: Screening): { text: string; warn: boolean } {
  if (!s) return { text: 'Not filled in yet', warn: false };
  const yes = SCREENING.filter((q) => s.answers[q.k]).length;
  if (!yes) return { text: tr('All answers no ({d})', { d: new Date(s.completed_at).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short', year: 'numeric' }) }), warn: false };
  return { text: `${yes} × yes · ${s.doctor_ok ? 'doctor said they may train' : 'no doctor’s OK yet'}`, warn: !s.doctor_ok };
}

export function ScreeningSummary({ s }: { s: Screening }) {
  const tx = useT();
  const l = screeningLine(s);
  return (
    <div>
      <p className={l.warn ? 'font-semibold text-danger' : s ? '' : 'text-muted'}>{tx(l.text)}</p>
      {s && s.any_yes && (
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
          {SCREENING.filter((q) => s.answers[q.k]).map((q) => <li key={q.k}>{q.q}</li>)}
        </ul>
      )}
      {s?.note && <p className="mt-2 text-sm text-muted">{tx('Note:')}{' '}{s.note}</p>}
    </div>
  );
}

export function HealthScreening({ athleteId, initial, onSaved }: { athleteId: string; initial: Screening; onSaved?: (s: Screening) => void }) {
  const tx = useT();
  const [a, setA] = useState<Answers>(initial?.answers ?? {});
  const [doctorOk, setDoctorOk] = useState(initial?.doctor_ok ?? false);
  const [note, setNote] = useState(initial?.note ?? '');
  const [state, setState] = useState('');
  const [saved, setSaved] = useState(!!initial);
  const yes = anyYes(a);

  async function save() {
    if (!screeningDone(a)) return setState(tx('Answer every question with yes or no.'));
    setState('Saving…');
    const row = { athlete_id: athleteId, answers: a, doctor_ok: yes && doctorOk, note: note.trim().slice(0, 500) };
    const { data, error } = await supabase.from('health_screenings').upsert(row, { onConflict: 'athlete_id' }).select('answers, any_yes, doctor_ok, note, completed_at').single();
    if (error || !data) return setState(needsParent(error) ? 'A parent has to agree before this is kept. Ask them in Settings.' : 'Not saved. Try again.');
    setSaved(true); setState('Saved.');
    onSaved?.(data as unknown as Screening);
  }

  return (
    <div>
      <ol className="space-y-4">
        {SCREENING.map((s, i) => (
          <li key={s.k} className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
            <p id={`q-${s.k}`}><span className="figure mr-2 text-muted">{i + 1}</span>{s.q}</p>
            <div className="flex shrink-0 gap-1.5" role="group" aria-labelledby={`q-${s.k}`}>
              <button type="button" aria-pressed={a[s.k] === true} onClick={() => { setA({ ...a, [s.k]: true }); setState(''); }} className={chip}>{tx('Yes')}</button>
              <button type="button" aria-pressed={a[s.k] === false} onClick={() => { setA({ ...a, [s.k]: false }); setState(''); }} className={chip}>{tx('No')}</button>
            </div>
          </li>
        ))}
      </ol>
      {yes && (
        <div className="mt-5 space-y-3 rounded-md bg-raised p-4">
          <label className="flex items-start gap-3">
            <input type="checkbox" checked={doctorOk} onChange={(e) => setDoctorOk(e.target.checked)} className="mt-1 size-4" />
            <span>{tx('I talked to my doctor about this and they said I may train.')}</span>
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-semibold">{tx('Anything your coach should know?')}{' '}<span className="font-normal text-muted">{tx('Optional')}</span></span>
            <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} rows={2} className="field min-h-20 py-2" placeholder={tx('For example: what your doctor advised')} />
          </label>
        </div>
      )}
      {screeningDone(a) && <p className={`mt-4 ${yes && !doctorOk ? 'font-semibold' : ''}`}>{screeningAdvice(a, yes && doctorOk)}</p>}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button onClick={save} className="btn btn-primary">{saved ? tx('Save changes') : tx('Save')}</button>
        <span className="text-sm text-muted" aria-live="polite">{state}</span>
      </div>
      <p className="mt-3 text-xs text-muted">{tx('Only you and your coach see your answers. This is a screening, not a medical check: when in doubt, ask your doctor.')}</p>
    </div>
  );
}

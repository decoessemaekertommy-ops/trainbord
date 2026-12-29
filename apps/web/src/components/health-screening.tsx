'use client';
import { t as tr, useT, dateLocale } from '@/lib/i18n';
// The health screening of the intake: yes/no questions; a yes sends the athlete to their doctor first, never a diagnosis.
// The athlete fills it in, or the coach fills it in together with them at the intake (with their agreement).
import { needsParent } from '@/lib/guardian';
import { useState } from 'react';
import { type Answers, SCREENING, anyYes, screeningAdvice, screeningDone } from '@trainbord/core/intake';
import { supabase } from '@/lib/supabase';

export type Screening = { answers: Answers; any_yes: boolean; doctor_ok: boolean; note: string; completed_at: string; entered_by?: 'self' | 'coach' } | null;
/** The columns to load for a Screening. */
export const SCREENING_COLUMNS = 'answers, any_yes, doctor_ok, note, completed_at, entered_by';

const chip = 'min-h-10 w-16 rounded-full border border-line text-sm hover:border-muted aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface';

/** One line for the coach. */
export function screeningLine(s: Screening): { text: string; warn: boolean } {
  if (!s) return { text: tr('Not filled in yet'), warn: false };
  const yes = SCREENING.filter((q) => s.answers[q.k]).length;
  if (!yes) return { text: tr('All answers no ({d})', { d: new Date(s.completed_at).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short', year: 'numeric' }) }), warn: false };
  return { text: `${yes} × yes · ${s.doctor_ok ? tr('doctor said they may train') : tr('no doctor’s OK yet')}`, warn: !s.doctor_ok };
}

export function ScreeningSummary({ s }: { s: Screening }) {
  const tx = useT();
  const l = screeningLine(s);
  return (
    <div>
      <p className={l.warn ? 'font-semibold text-danger' : s ? '' : 'text-muted'}>{tx(l.text)}</p>
      {s && s.any_yes && (
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
          {SCREENING.filter((q) => s.answers[q.k]).map((q) => <li key={q.k}>{tx(q.q)}</li>)}
        </ul>
      )}
      {s?.note && <p className="mt-2 text-sm text-muted">{tx('Note:')}{' '}{s.note}</p>}
      {s?.entered_by === 'coach' && <p className="mt-1 text-xs text-muted">{tx('Filled in together with the coach at the intake.')}</p>}
    </div>
  );
}

/** `coach`: the coach fills it in with the client at the intake, and confirms the client agreed it is kept. */
export function HealthScreening({ athleteId, initial, onSaved, coach = false, next = false, alone = false }: { athleteId: string; initial: Screening; onSaved?: (s: Screening) => void; coach?: boolean; next?: boolean; /** somebody without a coach */ alone?: boolean }) {
  const tx = useT();
  const [a, setA] = useState<Answers>(initial?.answers ?? {});
  const [doctorOk, setDoctorOk] = useState(initial?.doctor_ok ?? false);
  const [note, setNote] = useState(initial?.note ?? '');
  const [state, setState] = useState('');
  const [saved, setSaved] = useState(!!initial);
  const [agreed, setAgreed] = useState(false);
  const yes = anyYes(a);

  async function save() {
    if (!screeningDone(a)) return setState(tx('Answer every question with yes or no.'));
    if (coach && !agreed) return setState(tx('Tick that the client agreed these answers are kept.'));
    // nothing changed: go on without writing
    if (next && initial && JSON.stringify([initial.answers, initial.doctor_ok, initial.note ?? '']) === JSON.stringify([a, doctorOk, note])) return onSaved?.(initial);
    setState(tx('Saving…'));
    const row = { athlete_id: athleteId, answers: a, doctor_ok: yes && doctorOk, note: note.trim().slice(0, 500), ...(coach ? { client_agreed: true } : {}) };
    const { data, error } = await supabase.from('health_screenings').upsert(row, { onConflict: 'athlete_id' }).select(SCREENING_COLUMNS).single();
    if (error || !data) return setState(needsParent(error) ? tx('A parent has to agree before this is kept. Ask them in Settings.') : tx('Not saved. Try again.'));
    setSaved(true); setState(tx('Saved.'));
    onSaved?.(data as unknown as Screening);
  }

  return (
    <div>
      {coach && <p className="mb-4 max-w-[65ch] text-sm text-muted">{tx('Read each question to the client and tick their answer. A yes is not a diagnosis: it means they talk to their doctor before they start or train harder.')}</p>}
      <ol className="space-y-4">
        {SCREENING.map((s, i) => (
          <li key={s.k} className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
            <p id={`q-${s.k}`}><span className="figure mr-2 text-muted">{i + 1}</span>{tx(s.q)}</p>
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
            <span>{coach ? tx('The client talked to their doctor about this and may train.') : tx('I talked to my doctor about this and they said I may train.')}</span>
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-semibold">{coach || alone ? tx('Note') : tx('Anything your coach should know?')}{' '}<span className="font-normal text-muted">{tx('Optional')}</span></span>
            <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} rows={2} className="field min-h-20 py-2" placeholder={tx('For example: what your doctor advised')} />
          </label>
        </div>
      )}
      {alone && screeningDone(a) && yes && !doctorOk && <p role="alert" className="mt-4 font-semibold">{tx('You answered yes to a question. Talk to your doctor first. Did they say you may train? Tick that above and save, and your program starts.')}</p>}
      {!alone && screeningDone(a) && <p className={`mt-4 ${yes && !doctorOk ? 'font-semibold' : ''}`}>{coach ? tx(coachAdvice(yes, doctorOk)) : tx(screeningAdvice(a, yes && doctorOk))}</p>}
      {coach && (
        <label className="mt-4 flex items-start gap-3 rounded-md border border-line p-3">
          <input type="checkbox" checked={agreed} onChange={(e) => { setAgreed(e.target.checked); setState(''); }} className="mt-1 size-4" />
          <span>{tx('The client agreed that these health answers are kept in Trainbord. Only you and the client see them, and the client can change them later in the app.')}</span>
        </label>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button onClick={save} className="btn btn-primary">{next ? tx('Save and continue') : saved ? tx('Save changes') : tx('Save')}</button>
        <span className="text-sm text-muted" aria-live="polite">{state}</span>
      </div>
      {!coach && <p className="mt-3 text-xs text-muted">{alone ? tx('Only you see your answers. This is a screening, not a medical check: when in doubt, ask your doctor.') : tx('Only you and your coach see your answers. This is a screening, not a medical check: when in doubt, ask your doctor.')}</p>}
    </div>
  );
}

/** What the coach reads after the screening. */
export function coachAdvice(yes: boolean, doctorOk: boolean): string {
  if (!yes) return tr('All no: they can start. Build up gradually and ask again if anything changes.');
  if (doctorOk) return tr('Their doctor said they may train. Note what the doctor advised and keep it in mind in the program.');
  return tr('Ask the client to see their doctor before they start or train harder. Start gently or wait for the doctor’s OK.');
}

/**
 * The health check (PAR-Q topics) in the intake: filled in together with the client when they have not done it
 * themselves in the app; once done, a summary that can be opened to change it.
 */
export function CoachHealthCheck({ athleteId, screening, onSaved }: { athleteId: string; screening: Screening; onSaved: (s: Screening) => void }) {
  const tx = useT();
  const [open, setOpen] = useState(!screening);
  return (
    <div className="mt-3 rounded-md border border-line bg-surface p-4 text-sm">
      <p className="font-semibold">{tx('Health check (PAR-Q)')}</p>
      {screening && !open && (
        <>
          <div className="mt-2"><ScreeningSummary s={screening} /></div>
          <p className="mt-1 text-xs text-muted">{screening.entered_by === 'coach' ? tx('Filled in with you on') : tx('Filled in by them on')}{' '}{new Date(screening.completed_at).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short', year: 'numeric' })}.</p>
          <button type="button" onClick={() => setOpen(true)} className="btn btn-quiet mt-3 min-h-10">{tx('Change together')}</button>
        </>
      )}
      {open && (
        <div className="mt-3">
          {!screening && <p className="mb-3 text-muted">{tx('Not filled in yet. Do it together now, before the first training.')}</p>}
          <HealthScreening athleteId={athleteId} initial={screening} coach onSaved={(s) => { onSaved(s); setOpen(false); }} />
        </div>
      )}
    </div>
  );
}

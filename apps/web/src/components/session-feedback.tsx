'use client';
import { ArcPad } from '@/components/motion';
import { comma, t as tr, useT } from '@/lib/i18n';
// After a session: how hard it was (RPE 1-10), how the athlete felt and whether anything hurt.
// The athlete fills it in; the coach reads it here and in "Needs attention". Pain is a signal to talk, never a diagnosis.
import { Explain } from '@/components/explain';
import { useState } from 'react';
import { FEELING_LABEL, PAIN_AREAS, RPE_LABEL, painAdvice } from '@trainbord/core/feedback';
import { useAlone } from '@/lib/my-coaches';
import { savePatch } from '@/lib/offline-sets';

export type FeedbackValues = { rpe: number | null; feeling: number | null; pain_area: string; pain_level: number | null };

const chip = 'min-h-10 rounded-full border border-line px-3 text-sm hover:border-muted aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface disabled:opacity-50';

/** One line for lists and the coach: "RPE 8 · Felt good · Pain: knee 5/10". */
export function feedbackLine(f: FeedbackValues): string {
  const parts = [f.rpe != null && `RPE ${comma(f.rpe)}`, f.feeling != null && tr('Felt {a}', { a: FEELING_LABEL[f.feeling - 1].toLowerCase() }),
    (f.pain_level ?? 0) > 0 && tr('Pain: {a} {b}/10', { a: f.pain_area.toLowerCase(), b: f.pain_level ?? 0 })];
  return parts.filter(Boolean).join(' · ');
}

export function SessionFeedback({ id, initial, canEdit, asked }: { id: string; initial: FeedbackValues; canEdit: boolean; asked: boolean }) {
  const tx = useT(), alone = useAlone(canEdit);
  const [f, setF] = useState<FeedbackValues>(initial);
  const [saved, setSaved] = useState<FeedbackValues>(initial);
  const [hurt, setHurt] = useState<boolean | null>((initial.pain_level ?? 0) > 0 ? true : initial.rpe != null ? false : null);
  const [state, setState] = useState('');
  const [editing, setEditing] = useState(initial.rpe == null);
  const dirty = JSON.stringify(f) !== JSON.stringify(saved);

  if (!canEdit) {
    const line = feedbackLine(f);
    return (
      <section className="mt-10 rounded-lg border border-line bg-surface p-5" aria-labelledby="h-feedback">
        <h2 id="h-feedback" className="text-xl">{tx('How it went')}</h2>
        <p className={`mt-1 ${(f.pain_level ?? 0) > 0 ? 'font-semibold text-danger' : line ? '' : 'text-muted'}`}>{line || tx('The athlete has not rated this session yet.')}</p>
      </section>
    );
  }
  if (!asked) return null;

  async function save() {
    if (f.rpe == null) return setState(tx('Pick how hard it was first.'));
    if (hurt && (!f.pain_area || !f.pain_level)) return setState(tx('Pick where it hurt and how much.'));
    setState(tx('Saving…'));
    const row = { rpe: f.rpe, feeling: f.feeling, pain_area: hurt ? f.pain_area : '', pain_level: hurt ? f.pain_level : null };
    const res = await savePatch('workouts', id, row);
    if (res !== 'saved' && res !== 'waiting') return setState(tx('Not saved. Try again.'));
    const next = { ...f, ...row };
    setF(next); setSaved(next); setState(res === 'waiting' ? tx('Saved on this phone. It is sent as soon as you are online.') : alone ? tx('Saved') : tx('Saved. Your coach can see it.')); setEditing(false);
  }

  if (!editing) {
    return (
      <section className="mt-10 rounded-lg border border-line bg-surface p-5" aria-labelledby="h-feedback">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="h-feedback" className="text-xl">{tx('How it went')}</h2>
          <button onClick={() => setEditing(true)} className="text-sm underline underline-offset-4">{tx('Change')}</button>
        </div>
        <p className="mt-1">{feedbackLine(saved)}</p>
        {(saved.pain_level ?? 0) > 0 && <p className="mt-2 text-sm text-muted">{tx(painAdvice(saved.pain_level!, alone))}</p>}
        <p className="mt-1 text-sm text-muted" aria-live="polite">{tx(state)}</p>
      </section>
    );
  }

  return (
    <section className="mt-10 rounded-lg border border-line bg-surface p-5" aria-labelledby="h-feedback">
      <h2 id="h-feedback" className="text-xl">{tx('How did it go?')}</h2>
      <p className="text-sm text-muted">{alone ? tx('Takes 20 seconds. Your next weights take it into account.') : tx('Takes 20 seconds. Your coach uses it to adjust your training.')}</p>

      <fieldset className="mt-5">
        <legend className="text-sm font-semibold">{tx('How hard was the whole session?')}{' '}<span className="font-normal text-muted">(RPE)</span><Explain term="rpe" /></legend>
        <div className="mt-3"><ArcPad value={f.rpe == null ? null : Math.round(f.rpe)} onChange={(n) => setF({ ...f, rpe: n })} label={tx('How hard was the whole session?')} say={(n) => tx(RPE_LABEL[n])} hint={tx('Slide along the arc')} /></div>
        <p className="mt-2 text-center text-sm text-muted">{tx('1 is very easy, 10 is everything you had.')}</p>
      </fieldset>

      <fieldset className="mt-4">
        <legend className="text-sm font-semibold">{tx('How did you feel?')}</legend>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {FEELING_LABEL.map((l, i) => (
            <button key={l} type="button" aria-pressed={f.feeling === i + 1} onClick={() => setF({ ...f, feeling: i + 1 })} className={chip}>{tx(l)}</button>
          ))}
        </div>
      </fieldset>

      <fieldset className="mt-4">
        <legend className="text-sm font-semibold">{tx('Did anything hurt?')}</legend>
        <p className="mt-1 text-sm text-muted">{tx('For example a joint, or a sharp pain. Tired or sore muscles are normal and do not count.')}</p>
        <div className="mt-2 flex gap-1.5">
          <button type="button" aria-pressed={hurt === false} onClick={() => { setHurt(false); setF({ ...f, pain_area: '', pain_level: null }); }} className={chip}>{tx('No')}</button>
          <button type="button" aria-pressed={hurt === true} onClick={() => setHurt(true)} className={chip}>{tx('Yes')}</button>
        </div>
        {hurt && (
          <div className="mt-3 space-y-3">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label={tx('Where')}>
              {PAIN_AREAS.map((a) => <button key={a} type="button" aria-pressed={f.pain_area === a} onClick={() => setF({ ...f, pain_area: a })} className={chip}>{tx(a)}</button>)}
            </div>
            <div>
              <p className="text-sm">{tx('How much?')}{' '}<span className="text-muted">{tx('1 is barely, 10 is the worst you can imagine.')}</span></p>
              <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label={tx('How much')}>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                  <button key={n} type="button" aria-pressed={f.pain_level === n} onClick={() => setF({ ...f, pain_level: n })} className={`${chip} w-10 px-0`}>{n}</button>
                ))}
              </div>
            </div>
            {f.pain_level != null && <p className={`text-sm ${f.pain_level >= 7 ? 'font-semibold text-danger' : 'text-muted'}`}>{tx(painAdvice(f.pain_level, alone))}</p>}
          </div>
        )}
      </fieldset>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button onClick={save} disabled={!dirty && saved.rpe != null} className="btn btn-primary">{tx('Save')}</button>
        <span className="text-sm text-muted" aria-live="polite">{tx(state)}</span>
      </div>
    </section>
  );
}

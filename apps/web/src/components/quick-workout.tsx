'use client';
import { TextMorph } from '@/components/motion';
import { exName, exText } from '@/lib/i18n/exercises';
import { t as tr, useT } from '@/lib/i18n';
// "I have 30 minutes and dumbbells": the generator makes a workout on the spot. Start it now or put it in the calendar.
// It becomes a session of the athlete's own, with the exercises to log, like any other.
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { generate, type Session } from '@trainbord/core/generator';
import { FOCUS_LABEL, GOAL_LABEL, PLACE_LABEL, type Place, type Quick, type QuickGoal, quickOptions, quickRows } from '@trainbord/core/quick';
import { Modal } from '@/components/modal';
import { loadData, recent, rememberSession } from '@/lib/generator';
import { usePlaces } from '@/lib/places';
import { supabase } from '@/lib/supabase';

const KIND = (s: Session, goal: QuickGoal) => (goal === 'kracht' ? 'strength' : 'conditioning') as 'strength' | 'conditioning';
const TITLE = (q: Quick) => `${tr(FOCUS_LABEL[q.focus])}: ${tr(GOAL_LABEL[q.goal]).toLowerCase()} ${q.minutes} min`;

function Choice<T extends string | number>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <fieldset className="mt-4">
      <legend className="text-sm font-semibold">{tr(label)}</legend>
      <div className="mt-1.5 flex flex-wrap gap-2">
        {options.map(([v, l]) => (
          <button key={String(v)} type="button" aria-pressed={v === value} onClick={() => onChange(v)}
            className="btn btn-quiet min-h-10 px-3 text-sm aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface">{l}</button>
        ))}
      </div>
    </fieldset>
  );
}

/** Makes one: different from last time. */
export async function makeQuick(q: Quick): Promise<Session> {
  const out = generate({ ...quickOptions(q), recent: recent() }, await loadData(), Math.floor(Math.random() * 1e9));
  rememberSession(out);
  return out;
}

/** Puts it in the training log; the id, or null when it could not be saved (then nothing is left behind). */
export async function saveQuick(athleteId: string, q: Quick, s: Session, at: Date): Promise<string | null> {
  const { data: wo, error } = await supabase.from('workouts').insert({
    athlete_id: athleteId, title: TITLE(q), kind: KIND(s, q.goal), format: 'self', source: 'manual',
    scheduled_at: at.toISOString(), planned_minutes: Math.max(1, Math.round(s.seconds / 60)),
  }).select('id').single();
  if (error || !wo) return null;
  const { error: exErr } = await supabase.from('workout_exercises').insert(quickRows(s).map((r, i) => ({
    workout_id: wo.id, position: i, exercise_name: r.name, group_label: r.group, notes: r.notes, target: r.target,
  })));
  if (!exErr) return wo.id;
  await supabase.from('workouts').delete().eq('id', wo.id);   // no half-made session left behind
  return null;
}

export function QuickWorkout({ athleteId, onClose }: { athleteId: string; onClose: () => void }) {
  const tx = useT();
  const router = useRouter();
  const [picked, setQ] = useState<Quick>({ minutes: 30, place: 'home', focus: 'full', goal: 'kracht' });
  // a place of their own when there is one: the one used last, until they choose something else
  const [places] = usePlaces(athleteId), [at, setAt] = useState<string | null>(null);
  const own = at === null ? places[0] : places.find((p) => p.id === at), q: Quick = { ...picked, gear: own?.gear ?? null };
  const [s, setS] = useState<Session | null>(null);
  const [when, setWhen] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function make() {
    setBusy(true); setError('');
    // only the hand-picked exercises with a cue go first, as there is no coach next to them
    try { setS(await makeQuick(q)); }
    catch { setError(tx('The workout could not be made. Check your connection and try again.')); }
    setBusy(false);
  }

  async function save(at: Date, open: boolean) {
    if (!s) return;
    setBusy(true); setError('');
    const id = await saveQuick(athleteId, q, s, at);
    if (id && open) return router.push(`/app/workout?id=${id}`);
    if (id) { setBusy(false); return onClose(); }
    setBusy(false);
    setError(tx('The workout could not be saved. Check your connection and try again.'));
  }

  const set = <K extends keyof Quick>(k: K) => (v: Quick[K]) => { setQ((x) => ({ ...x, [k]: v })); setS(null); };

  return (
    <Modal title={tx('Quick workout')} onClose={onClose}>
      <p className="text-muted">{tx('Say how much time you have and where you train. You get a complete workout with warm-up and cool-down.')}</p>
      <Choice label={tx("Time per workout")} value={q.minutes} onChange={set('minutes')} options={[[20, '20 min'], [30, '30 min'], [45, '45 min'], [60, '60 min']]} />
      <Choice label={tx("Where")} value={own?.id ?? q.place} onChange={(v) => { if (v in PLACE_LABEL) { setAt(''); set('place')(v as Place); } else { setAt(v); setS(null); } }} options={[...[...places].sort((a, b) => a.name.localeCompare(b.name)).map((p): [string, string] => [p.id, p.name]), ...(Object.keys(PLACE_LABEL) as Place[]).filter((k) => !places.length || (k === 'gym' ? !places.some((p) => p.gear.includes('gym')) : k !== 'home_db')).map((k): [string, string] => [k, tx(PLACE_LABEL[k])])]} />
      <Choice label={tx("Focus")} value={q.focus} onChange={set('focus')} options={(Object.keys(FOCUS_LABEL) as Quick['focus'][]).map((k) => [k, tx(FOCUS_LABEL[k])])} />
      <Choice label={tx("Kind")} value={q.goal} onChange={set('goal')} options={(Object.keys(GOAL_LABEL) as QuickGoal[]).map((k) => [k, tx(GOAL_LABEL[k])])} />

      {!s ? (
        <button onClick={make} disabled={busy} className="btn btn-primary mt-6">{busy ? tx('Making…') : tx('Make my workout')}</button>
      ) : (
        <div className="mt-6 border-t border-line pt-4">
          <p className="text-lg font-semibold">{TITLE(q)}</p>
          <p className="text-sm text-muted">{tx('About')}{' '}{Math.round(s.seconds / 60)} {tx('min · warm-up,')}{' '}{s.blocks.length === 1 ? tx('one block') : tx('{n} blocks', { n: s.blocks.length })}{tx(', cool-down')}</p>
          {s.blocks.map((b, bi) => (
            <div key={bi} className="mt-3">
              <p className="text-sm font-semibold">{b.title ? exText(b.title) : `${tx('Block')} ${String.fromCharCode(65 + bi)}`}</p>
              <p className="text-sm text-muted">{exText(b.how)}</p>
              <ul className="mt-1 list-disc pl-5 text-sm">{b.items.map((it) => <li key={it.name}>{exName(it.name)}{it.reps ? ` · ${exText(`${it.reps} herhalingen`)}` : it.dose ? ` · ${exText(it.dose)}` : ''}</li>)}</ul>
            </div>
          ))}
          <div className="mt-5 flex flex-wrap gap-2">
            <button onClick={() => save(new Date(), true)} disabled={busy} className="btn btn-primary"><TextMorph>{busy ? tx('Saving…') : tx('Start now')}</TextMorph></button>
            <button onClick={make} disabled={busy} className="btn btn-quiet">{tx('Another one')}</button>
          </div>
          <div className="mt-4 flex flex-wrap items-end gap-2">
            <label className="block text-sm"><span className="mb-1 block font-semibold">{tx('Or plan it for later')}</span>
              <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} className="field min-h-10" /></label>
            <button onClick={() => save(new Date(when), false)} disabled={busy || !when || new Date(when) < new Date()} className="btn btn-quiet min-h-10">{tx('Put in my calendar')}</button>
          </div>
        </div>
      )}
      {error && <p role="alert" className="mt-3 text-sm text-danger">{tx(error)}</p>}
    </Modal>
  );
}

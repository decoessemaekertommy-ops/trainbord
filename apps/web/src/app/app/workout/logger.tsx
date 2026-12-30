'use client';
import { RingTick, TextMorph } from '@/components/motion';
import { exName } from '@/lib/i18n/exercises';
import { comma, useT } from '@/lib/i18n';
import { saveSet } from '@/lib/offline-sets';
import { useState } from 'react';
import type { Suggestion } from '@trainbord/core/progression';
import { type Target, clock, isBodyweight, isCardio, parseClock } from '@trainbord/core/workout';
import { isBarbell, warmupSets } from '@trainbord/core/lifting';
import { Plates, readBar } from '@/components/plates';

// Logging under one exercise: a row per set (kg, reps, tick) with the suggested weight filled in,
// or a single "Done" for time and distance work. Every tick is saved straight away.

export type LoggedSet = { id: string; position: number; kind: string; reps: number | null; load_kg: number | null; duration_s: number | null; distance_m: number | null; completed: boolean };
type Row = { id?: string; warm?: boolean; position: number; kg: string; reps: string; completed: boolean; saving?: boolean };

const kgText = (n: number | null | undefined) => (n == null ? '' : comma(n));
const parse = (v: string) => { const n = Number(v.replace(',', '.').trim()); return v.trim() === '' || Number.isNaN(n) ? null : n; };

/** The buttons you rarely need, behind one word. */
export function More({ children }: { children: React.ReactNode }) {
  const tx = useT();
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-2 print:hidden">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="min-h-10 text-sm text-muted underline underline-offset-4 hover:text-ink">{open ? tx('Less') : tx('More options')}</button>
      {open && <div className="flex flex-wrap gap-2 pb-1">{children}</div>}
    </div>
  );
}
export const moreBtn = 'btn btn-quiet min-h-10 px-3 text-sm';

export function SetLogger({ workoutId, exId, name, target, sets, suggestion, last, onLogged, onRest, onNext, onOneRm, more, focus = false }: {
  workoutId: string; exId: string; name: string; target: Target; sets: LoggedSet[]; suggestion: Suggestion | null;
  last?: string; focus?: boolean; more?: React.ReactNode;   // focus: one set at a time, in large figures; more: extra buttons for behind "More"
  onLogged: (allDone: boolean) => void; onRest?: (seconds: number) => void; onNext?: (set: number) => void;   // onNext: in a superset, on to the next exercise instead of resting
  onOneRm: (exercise: string, kg: number) => Promise<string | null>;
}) {
  const tx = useT();
  const repsTarget = target.reps_max ?? target.reps_min ?? null;
  const [rows, setRows] = useState<Row[]>(() => {
    const logged = [...sets].filter((s) => s.kind !== 'warmup').sort((a, b) => a.position - b.position)
      .map((s) => ({ id: s.id, position: s.position, kg: kgText(s.load_kg), reps: s.reps == null ? '' : String(s.reps), completed: s.completed }));
    const n = Math.max(target.sets ?? 1, logged.length);
    return Array.from({ length: n }, (_, i) => logged[i] ?? { position: (logged.at(-1)?.position ?? -1) + 1 + i - logged.length, kg: kgText(suggestion?.kg), reps: '', completed: false });
  });
  // lighter sets before the real ones: kept apart (kind warmup), so they never count for records, kilos or next time's weight
  const [warm, setWarm] = useState<Row[]>(() => sets.filter((s) => s.kind === 'warmup').sort((a, b) => a.position - b.position)
    .map((s) => ({ id: s.id, warm: true, position: s.position, kg: kgText(s.load_kg), reps: String(s.reps ?? ''), completed: s.completed })));
  const [error, setError] = useState('');
  const [oneRm, setOneRm] = useState('');

  // push-ups and the like: only reps, unless they used weight before or want to add some
  const [weight, setWeight] = useState(() => !isBodyweight(name) || suggestion?.kg != null || !!target.load_kg || sets.some((s) => (s.load_kg ?? 0) > 0));

  /** A weight typed in one set goes to the sets after it, as long as those were not changed themselves. */
  const typeKg = (i: number, kg: string) => setRows((r) => {
    const was = r[i].kg;
    let same = true;
    return r.map((x, j) => {
      if (j === i) return { ...x, kg };
      if (j < i || x.completed) return x;
      same = same && x.kg === was;
      return same ? { ...x, kg } : x;
    });
  });
  const patch = (i: number, p: Partial<Row>) => setRows((r) => r.map((x, j) => (j === i ? { ...x, ...p } : x)));

  async function tick(i: number) {
    const r = rows[i];
    const done = !r.completed;
    const kg = parse(r.kg), reps = parse(r.reps) ?? (done ? repsTarget : null);
    if (done && reps == null) return setError(tx('Fill in the reps first.'));
    patch(i, { saving: true, reps: reps == null ? r.reps : String(reps) }); setError('');
    const id = r.id ?? crypto.randomUUID();   // made here, so a set saved without signal keeps its place
    const res = await saveSet({ id, workout_id: workoutId, workout_exercise_id: exId, position: r.position, kind: 'working',
      load_kg: kg, reps, completed: done, completed_at: done ? new Date().toISOString() : null });
    if (res !== 'saved' && res !== 'waiting') { patch(i, { saving: false }); return setError(tx(res)); }
    patch(i, { saving: false, completed: done, id });
    onLogged(rows.every((x, j) => (j === i ? done : x.completed)));
    if (done && onNext) onNext(i + 1);
    else if (done) onRest?.(target.rest_s ?? 0);
  }

  function addWarm() {
    const top = parse(rows.find((r) => !r.completed)?.kg ?? '');
    if (!top) return setError(tx('Fill in your weight for set 1 first; the warm-up sets are worked out from it.'));
    const list = warmupSets(name, top, readBar());
    if (!list.length) return setError(tx('This weight is light enough to start with: no warm-up sets needed.'));
    setError(''); setWarm(list.map((s, i) => ({ warm: true, position: 100 + i, kg: kgText(s.kg), reps: String(s.reps), completed: false })));
  }
  async function tickWarm(i: number) {
    const r = warm[i], done = !r.completed, id = r.id ?? crypto.randomUUID();
    const set = (p: Partial<Row>) => setWarm((x) => x.map((y, j) => (j === i ? { ...y, ...p } : y)));
    set({ saving: true }); setError('');
    const res = await saveSet({ id, workout_id: workoutId, workout_exercise_id: exId, position: r.position, kind: 'warmup',
      load_kg: parse(r.kg), reps: parse(r.reps), completed: done, completed_at: done ? new Date().toISOString() : null });
    if (res !== 'saved' && res !== 'waiting') { set({ saving: false }); return setError(tx(res)); }
    set({ saving: false, completed: done, id });
    onLogged(rows.every((x) => x.completed));
  }

  const addSet = () => setRows((r) => [...r, { position: (r.at(-1)?.position ?? -1) + 1, kg: r.at(-1)?.kg ?? kgText(suggestion?.kg), reps: '', completed: false }]);

  async function saveOneRm() {
    const kg = parse(oneRm);
    if (!kg || kg <= 0 || kg > 1000) return setError(tx('Enter the 1RM in kg, for example 100.'));
    const err = await onOneRm(name, kg);
    if (err) setError(err);
  }

  const now = rows.findIndex((r) => !r.completed);
  if (focus && suggestion?.kind !== 'need1rm') return (
    <div className="mt-6">
      <div className="flex items-center justify-between gap-4">
        <p className="text-lg font-semibold" aria-live="polite">{now < 0 ? tx('All sets done') : tx('Set {a} of {b}', { a: now + 1, b: rows.length })}</p>
        <span className="flex gap-2">{rows.map((r, i) => (
          <button key={i} onClick={() => { if (r.completed) tick(i); }} disabled={!r.completed || r.saving} aria-label={tx(r.completed ? 'Set {n} done, tap to undo' : 'Set {n}', { n: i + 1 })}
            className={`size-3.5 rounded-full border ${r.completed ? 'border-gold bg-gold' : i === now ? 'border-gold' : 'border-line'}`} />))}</span>
      </div>
      {now >= 0 && <>
        <div className={`mt-5 grid gap-3 ${weight ? 'grid-cols-2' : ''}`}>
          {weight && <Dial label={tx('kg')} name={tx('Set {n}, weight in kg', { n: now + 1 })} value={rows[now].kg} mode="decimal" step={isBarbell(name) ? 2.5 : 1} from={parse(rows[now].kg) ?? 0} onChange={(v) => typeKg(now, v)} />}
          <Dial label={tx('reps')} name={tx('Set {n}, reps', { n: now + 1 })} value={rows[now].reps} hint={repsTarget ? String(repsTarget) : ''} mode="numeric" step={1} from={parse(rows[now].reps) ?? repsTarget ?? 0} onChange={(v) => patch(now, { reps: v })} />
        </div>
        <button onClick={() => tick(now)} disabled={rows[now].saving} className="btn btn-primary mt-4 min-h-16 w-full text-lg">{tx('Set done')}</button>
      </>}
      {last && <p className="mt-4 text-sm text-muted">{tx('Last time:')} <span className="text-ink">{last.replace(/ reps\b/g, ` ${tx('reps')}`)}</span></p>}
      {error && <p role="alert" className="mt-2 text-danger">{tx(error)}</p>}
    </div>
  );

  return (
    <div className="mt-4">
      {last && <p className="text-sm text-muted">{tx('Last time:')}{' '}<span className="font-semibold text-ink">{last.replace(/ reps\b/g, ` ${tx('reps')}`)}</span></p>}
      {suggestion && suggestion.kind !== 'need1rm' && (weight || suggestion.kind !== 'first') && (
        <p className={`text-sm ${suggestion.kind === 'up' ? 'text-turf' : suggestion.kind === 'down' ? 'text-ember' : 'text-muted'}`}>
          {suggestion.kg != null && <span className="font-semibold">{suggestion.kind === 'up' ? '↑ ' : suggestion.kind === 'down' ? '↓ ' : ''}{kgText(suggestion.kg)} {tx('kg ·')}{' '}</span>}{suggestion.say ? tx(suggestion.say.k, suggestion.say.v) : tx(suggestion.why)}
        </p>
      )}
      {suggestion?.kind === 'need1rm' && (
        <div className="flex flex-wrap items-end gap-2 rounded-md bg-raised px-3 py-3 print:hidden">
          <label className="text-sm">
            <span className="mb-1 block text-muted">{tx('1RM for')}{' '}{exName(name)} (kg)</span>
            <input inputMode="decimal" enterKeyHint="done" value={oneRm} onChange={(e) => setOneRm(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); saveOneRm(); } }} className="field min-h-10 w-28" placeholder="100" />
          </label>
          <button onClick={saveOneRm} className="btn btn-quiet min-h-10 px-3 text-sm">{tx('Save 1RM')}</button>
          <span className="w-full text-xs text-muted">{tx('The app works out every weight in this program from it. Change it any time.')}</span>
        </div>
      )}
      <table className="mt-3 w-full max-w-md text-sm">
        <thead className="text-left text-xs text-muted">
          <tr><th className="w-12 pb-1 font-medium">{tx('Set')}</th>{weight && <th className="pb-1 font-medium">{tx('kg')}</th>}<th className="pb-1 font-medium">{tx('Reps')}</th><th className="w-14" /></tr>
        </thead>
        <tbody>
          {warm.map((r, i) => (
            <tr key={`w${i}`} className="text-muted">
              <td className="py-1 text-xs" title={tx('Warm-up set')}>{tx('W{n}', { n: i + 1 })}</td>
              <td className="py-1 pr-2 tabular-nums">{r.kg} {tx('kg')}</td>
              <td className="py-1 pr-2 tabular-nums">{r.reps}</td>
              <td className="py-1 text-right">
                <button onClick={() => tickWarm(i)} disabled={r.saving} aria-pressed={r.completed} aria-label={tx(r.completed ? 'Warm-up set {n} done, tap to undo' : 'Mark warm-up set {n} done', { n: i + 1 })}
                  className={`inline-flex size-10 items-center justify-center rounded-full ${r.completed ? 'text-turf' : 'text-muted hover:text-ink'}`}><RingTick on={r.completed} dashed /></button>
              </td>
            </tr>
          ))}
          {rows.map((r, i) => (
            <tr key={i} className={r.completed ? 'text-muted' : ''}>
              <td className="figure py-1 text-lg">{i + 1}</td>
              {weight && <td className="py-1 pr-2">
                <input aria-label={tx('Set {n}, weight in kg', { n: i + 1 })} inputMode="decimal" value={r.kg} disabled={r.completed}
                  onChange={(e) => typeKg(i, e.target.value)} className="field min-h-10 w-full tabular-nums" placeholder={tx('kg')} />
              </td>}
              <td className="py-1 pr-2">
                <input aria-label={tx('Set {n}, reps', { n: i + 1 })} inputMode="numeric" value={r.reps} disabled={r.completed}
                  onChange={(e) => patch(i, { reps: e.target.value })} className="field min-h-10 w-full tabular-nums" placeholder={repsTarget ? String(repsTarget) : tx('reps')} />
              </td>
              <td className="py-1 text-right">
                <button onClick={() => tick(i)} disabled={r.saving} aria-pressed={r.completed} aria-label={tx(r.completed ? 'Set {n} done, tap to undo' : 'Mark set {n} done', { n: i + 1 })}
                  className={`inline-flex size-10 items-center justify-center rounded-full ${r.completed ? 'text-turf' : 'text-muted hover:text-ink'}`}>
                  <RingTick on={r.completed} />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {/* a heavy barbell lift: in sight, because skipping the lighter sets is the usual mistake */}
      {weight && !warm.length && !rows.some((r) => r.completed) && (isBarbell(name) && warmupSets(name, parse(rows[0]?.kg ?? '') ?? 0, readBar()).length > 0
        ? <button onClick={addWarm} className="btn btn-quiet mt-3 min-h-10 px-3 text-sm print:hidden">{tx('+ Warm-up sets')}</button> : null)}
      <More>
        {weight && !warm.length && !rows.some((r) => r.completed) && !(isBarbell(name) && warmupSets(name, parse(rows[0]?.kg ?? '') ?? 0, readBar()).length > 0) && <button onClick={addWarm} className={moreBtn}>{tx('+ Warm-up sets')}</button>}
        <button onClick={addSet} className={moreBtn}>{tx('+ Add a set')}</button>
        {!weight && <button onClick={() => setWeight(true)} className={moreBtn}>{tx('+ Add weight')}</button>}
        {more}
      </More>
      {weight && isBarbell(name) && (() => { const now = parse((rows.find((r) => !r.completed) ?? rows.at(-1))?.kg ?? ''); return now ? <Plates key={now} kg={now} /> : null; })()}
      {error && <p role="alert" className="mt-2 text-sm text-danger">{tx(error)}</p>}
    </div>
  );
}

/** A large figure with a minus and a plus; tap the figure to type it. */
function Dial({ label, name, value, hint = '', mode, step, from, onChange }: { label: string; name: string; value: string; hint?: string; mode: 'decimal' | 'numeric'; step: number; from: number; onChange: (v: string) => void }) {
  const tx = useT(), to = (d: number) => onChange(comma(Math.max(0, Math.round((from + d) * 100) / 100)));
  const btn = 'grid h-12 flex-1 place-items-center text-2xl hover:bg-raised';
  return (
    <div className="overflow-hidden rounded-lg border border-line bg-surface">
      <input aria-label={name} inputMode={mode} value={value} placeholder={hint} onChange={(e) => onChange(e.target.value)} onFocus={(e) => e.target.select()}
        className="figure block w-full bg-transparent pt-5 text-center outline-none placeholder:text-ink focus:bg-raised" style={{ fontSize: 'clamp(44px, 14vw, 68px)' }} />
      <span className="block pb-3 text-center text-sm text-muted">{label}</span>
      <span className="flex divide-x divide-line border-t border-line">
        <button type="button" onClick={() => to(-step)} className={btn} aria-label={`${name}: ${tx('less')}`}>−</button>
        <button type="button" onClick={() => to(step)} className={btn} aria-label={`${name}: ${tx('more')}`}>+</button>
      </span>
    </div>
  );
}

const km = (m: number | null | undefined) => (m ? comma(Math.round(m / 10) / 100) : '');

/** Time, distance or round-based work: one tap marks it done. A run, ride, row or swim also takes the real distance and time. */
export function DoneToggle({ workoutId, exId, name, target, sets, onLogged, more }: { workoutId: string; exId: string; name: string; target: Target; sets: LoggedSet[]; onLogged: (allDone: boolean) => void; more?: React.ReactNode }) {
  const tx = useT();
  const first = sets[0];
  const cardio = isCardio(name, target);
  const [done, setDone] = useState(!!first?.completed);
  const [id, setId] = useState(first?.id);
  const [dist, setDist] = useState(km(first?.completed ? first.distance_m : target.distance_m));
  const [time, setTime] = useState(first?.completed && first.duration_s ? clock(first.duration_s) : '');
  const [error, setError] = useState('');
  const secs = parseClock(time), metres = parse(dist) == null ? null : Math.round(parse(dist)! * 1000);
  // per km for running and cycling, per 100 m for swimming, per 500 m for rowing
  const per = /zwem|crawl|slag|pull buoy|benen met|aan één stuk/i.test(name) ? 100 : /roei|\brow|ski ?erg/i.test(name) ? 500 : 1000;
  async function toggle() {
    let duration = target.distance_m ? null : target.duration_s ?? null, distance = target.distance_m ?? null;
    if (!done && cardio) {
      if (time.trim() && !secs) return setError(tx('Fill in the time as minutes:seconds, for example 27:30.'));
      if (dist.trim() && (!metres || metres < 0 || metres > 400000)) return setError(tx('Fill in the distance in km, for example 5,2.'));
      duration = secs ?? duration; distance = metres;
    }
    const sid = id ?? crypto.randomUUID();
    const res = await saveSet({ id: sid, workout_id: workoutId, workout_exercise_id: exId, position: 0, kind: 'working',
      completed: !done, completed_at: !done ? new Date().toISOString() : null, duration_s: duration, distance_m: distance });
    if (res !== 'saved' && res !== 'waiting') return setError(tx(res));
    setId(sid); setDone(!done); setError(''); onLogged(!done);
  }
  return (
    <div className="mt-3 print:hidden">
      {cardio && (
        <div className="mb-3 flex flex-wrap items-end gap-3">
          <label className="text-xs text-muted"><span className="mb-1 block font-medium">{tx('Distance (km)')}</span>
            <input inputMode="decimal" value={dist} disabled={done} onChange={(e) => setDist(e.target.value)} className="field min-h-10 w-24 tabular-nums" /></label>
          <label className="text-xs text-muted"><span className="mb-1 block font-medium">{tx('Time (min:sec)')}</span>
            <input inputMode="text" value={time} disabled={done} onChange={(e) => setTime(e.target.value)} placeholder={target.duration_s ? clock(target.duration_s) : '27:30'} className="field min-h-10 w-28 tabular-nums" /></label>
          {secs && metres ? <p className="pb-2 text-sm"><span className="font-semibold tabular-nums">{clock(Math.round(secs / (metres / per)))}</span> <span className="text-muted">{per === 1000 ? '/km' : `/${per} m`}</span></p> : null}
        </div>
      )}
      <button onClick={toggle} aria-pressed={done}
        className={`inline-flex min-h-10 items-center gap-2 rounded-md border px-3 text-sm font-semibold ${done ? 'border-turf bg-turf-soft text-turf' : 'border-line hover:border-ink'}`}>
        <RingTick on={done} size={20} /> <TextMorph>{done ? tx('Done') : tx('Mark done')}</TextMorph>
      </button>
      {more && <More>{more}</More>}
      {error && <p role="alert" className="mt-2 text-sm text-danger">{tx(error)}</p>}
    </div>
  );
}

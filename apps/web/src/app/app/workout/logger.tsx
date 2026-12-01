'use client';
import { useState } from 'react';
import type { Suggestion } from '@trainbord/core/progression';
import type { Target } from '@trainbord/core/workout';
import { supabase } from '@/lib/supabase';

// Logging under one exercise: a row per set (kg, reps, tick) with the suggested weight filled in,
// or a single "Done" for time and distance work. Every tick is saved straight away.

export type LoggedSet = { id: string; position: number; kind: string; reps: number | null; load_kg: number | null; duration_s: number | null; distance_m: number | null; completed: boolean };
type Row = { id?: string; position: number; kg: string; reps: string; completed: boolean; saving?: boolean };

const kgText = (n: number | null | undefined) => (n == null ? '' : String(n).replace('.', ','));
const parse = (v: string) => { const n = Number(v.replace(',', '.').trim()); return v.trim() === '' || Number.isNaN(n) ? null : n; };

export function SetLogger({ workoutId, exId, name, target, sets, suggestion, last, onLogged, onRest, onOneRm }: {
  workoutId: string; exId: string; name: string; target: Target; sets: LoggedSet[]; suggestion: Suggestion | null;
  last?: string; onLogged: () => void; onRest?: (seconds: number) => void; onOneRm: (exercise: string, kg: number) => Promise<string | null>;
}) {
  const repsTarget = target.reps_max ?? target.reps_min ?? null;
  const [rows, setRows] = useState<Row[]>(() => {
    const logged = [...sets].filter((s) => s.kind !== 'warmup').sort((a, b) => a.position - b.position)
      .map((s) => ({ id: s.id, position: s.position, kg: kgText(s.load_kg), reps: s.reps == null ? '' : String(s.reps), completed: s.completed }));
    const n = Math.max(target.sets ?? 1, logged.length);
    return Array.from({ length: n }, (_, i) => logged[i] ?? { position: (logged.at(-1)?.position ?? -1) + 1 + i - logged.length, kg: kgText(suggestion?.kg), reps: '', completed: false });
  });
  const [error, setError] = useState('');
  const [oneRm, setOneRm] = useState('');

  const patch = (i: number, p: Partial<Row>) => setRows((r) => r.map((x, j) => (j === i ? { ...x, ...p } : x)));

  async function tick(i: number) {
    const r = rows[i];
    const done = !r.completed;
    const kg = parse(r.kg), reps = parse(r.reps) ?? (done ? repsTarget : null);
    if (done && reps == null) return setError('Fill in the reps first.');
    patch(i, { saving: true, reps: reps == null ? r.reps : String(reps) }); setError('');
    const row = { load_kg: kg, reps, completed: done, completed_at: done ? new Date().toISOString() : null };
    const res = r.id
      ? await supabase.from('workout_sets').update(row).eq('id', r.id).select('id').single()
      : await supabase.from('workout_sets').insert({ ...row, workout_id: workoutId, workout_exercise_id: exId, position: r.position, kind: 'working' }).select('id').single();
    if (res.error) { patch(i, { saving: false }); return setError('This set could not be saved. Check your connection and try again.'); }
    patch(i, { saving: false, completed: done, id: res.data.id });
    onLogged();
    if (done && target.rest_s) onRest?.(target.rest_s);
  }

  const addSet = () => setRows((r) => [...r, { position: (r.at(-1)?.position ?? -1) + 1, kg: r.at(-1)?.kg ?? kgText(suggestion?.kg), reps: '', completed: false }]);

  async function saveOneRm() {
    const kg = parse(oneRm);
    if (!kg || kg <= 0 || kg > 1000) return setError('Enter the 1RM in kg, for example 100.');
    const err = await onOneRm(name, kg);
    if (err) setError(err);
  }

  return (
    <div className="mt-4">
      {last && <p className="text-sm text-muted">Last time: <span className="font-semibold text-ink">{last}</span></p>}
      {suggestion && suggestion.kind !== 'need1rm' && (
        <p className={`text-sm ${suggestion.kind === 'up' ? 'text-turf' : suggestion.kind === 'down' ? 'text-ember' : 'text-muted'}`}>
          {suggestion.kg != null && <span className="font-semibold">{suggestion.kind === 'up' ? '↑ ' : suggestion.kind === 'down' ? '↓ ' : ''}{kgText(suggestion.kg)} kg · </span>}{suggestion.why}
        </p>
      )}
      {suggestion?.kind === 'need1rm' && (
        <div className="flex flex-wrap items-end gap-2 rounded-md bg-raised px-3 py-3 print:hidden">
          <label className="text-sm">
            <span className="mb-1 block text-muted">1RM for {name} (kg)</span>
            <input inputMode="decimal" value={oneRm} onChange={(e) => setOneRm(e.target.value)} className="field min-h-10 w-28" placeholder="100" />
          </label>
          <button onClick={saveOneRm} className="btn btn-quiet min-h-10 px-3 text-sm">Save 1RM</button>
          <span className="w-full text-xs text-muted">The app works out every weight in this program from it. Change it any time.</span>
        </div>
      )}
      <table className="mt-3 w-full max-w-md text-sm">
        <thead className="text-left text-xs text-muted">
          <tr><th className="w-12 pb-1 font-medium">Set</th><th className="pb-1 font-medium">kg</th><th className="pb-1 font-medium">Reps</th><th className="w-14" /></tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className={r.completed ? 'text-muted' : ''}>
              <td className="figure py-1 text-lg">{i + 1}</td>
              <td className="py-1 pr-2">
                <input aria-label={`Set ${i + 1} weight in kg`} inputMode="decimal" value={r.kg} disabled={r.completed}
                  onChange={(e) => patch(i, { kg: e.target.value })} className="field min-h-10 w-full tabular-nums" placeholder="kg" />
              </td>
              <td className="py-1 pr-2">
                <input aria-label={`Set ${i + 1} reps`} inputMode="numeric" value={r.reps} disabled={r.completed}
                  onChange={(e) => patch(i, { reps: e.target.value })} className="field min-h-10 w-full tabular-nums" placeholder={repsTarget ? String(repsTarget) : 'reps'} />
              </td>
              <td className="py-1 text-right">
                <button onClick={() => tick(i)} disabled={r.saving} aria-pressed={r.completed} aria-label={r.completed ? `Set ${i + 1} done, tap to undo` : `Mark set ${i + 1} done`}
                  className={`inline-flex size-10 items-center justify-center rounded-md border text-lg font-bold ${r.completed ? 'border-turf bg-turf-soft text-turf' : 'border-line text-muted/50 hover:border-ink hover:text-ink'}`}>
                  ✓
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <button onClick={addSet} className="mt-1 text-sm text-muted underline underline-offset-4 hover:text-ink print:hidden">+ Add a set</button>
      {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
    </div>
  );
}

/** Time, distance or round-based work: one tap marks it done (saved as one completed set with the target). */
export function DoneToggle({ workoutId, exId, target, sets, onLogged }: { workoutId: string; exId: string; target: Target; sets: LoggedSet[]; onLogged: () => void }) {
  const first = sets[0];
  const [done, setDone] = useState(!!first?.completed);
  const [id, setId] = useState(first?.id);
  const [error, setError] = useState('');
  async function toggle() {
    const row = { completed: !done, completed_at: !done ? new Date().toISOString() : null, duration_s: target.duration_s ?? null, distance_m: target.distance_m ?? null };
    const res = id ? await supabase.from('workout_sets').update(row).eq('id', id).select('id').single()
      : await supabase.from('workout_sets').insert({ ...row, workout_id: workoutId, workout_exercise_id: exId, position: 0, kind: 'working' }).select('id').single();
    if (res.error) return setError('Could not be saved. Try again.');
    setId(res.data.id); setDone(!done); setError(''); onLogged();
  }
  return (
    <div className="mt-3 print:hidden">
      <button onClick={toggle} aria-pressed={done}
        className={`inline-flex min-h-10 items-center gap-2 rounded-md border px-3 text-sm font-semibold ${done ? 'border-turf bg-turf-soft text-turf' : 'border-line hover:border-ink'}`}>
        ✓ {done ? 'Done' : 'Mark done'}
      </button>
      {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
    </div>
  );
}

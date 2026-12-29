'use client';
// "I only have 20 minutes": today's workout with the main lifts only. What it was is kept with each exercise, so one tap brings it back.
import { useState } from 'react';
import { type ShortRow, canShorten, shorten } from '@trainbord/core/short';
import { useT } from '@/lib/i18n';
import type { Ex, W } from '@/lib/workout-load';
import { savePatch } from '@/lib/offline-sets';

type Was = { sets?: number | null; duration_s?: number | null; minutes?: number };
const wasOf = (e: Ex) => (e.target as { was?: Was }).was;
const rowOf = (e: Ex): ShortRow => ({ id: e.id, position: e.position, exercise_name: e.exercise_name, group_label: e.group_label ?? null, notes: e.notes, sets: e.target.sets ?? null, reps_min: e.target.reps_min ?? null, reps_max: e.target.reps_max ?? null,
  rest_s: e.target.rest_s ?? null, duration_s: e.target.duration_s ?? null, distance_m: e.target.distance_m ?? null, tempo: (e.target as { tempo?: string }).tempo ?? null });

export function ShortToday({ w, onChange, className = '' }: { w: W; onChange: (w: W) => void; className?: string }) {
  const tx = useT(), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const ex = w.workout_exercises, short = ex.some(wasOf), touched = ex.some((e) => e.workout_sets.some((s) => s.completed));
  if (!short && (touched || w.status !== 'planned' || !canShorten(ex.filter((e) => !e.skipped).map(rowOf), w.planned_minutes))) return null;
  async function apply(next: Ex[], minutes: number) {
    setBusy(true); setError('');
    const changed = next.filter((e, i) => e !== ex[i]);
    const res = await Promise.all([...changed.map((e) => savePatch('workout_exercises', e.id, { skipped: e.skipped, target: e.target })), savePatch('workouts', w.id, { planned_minutes: minutes })]);
    setBusy(false);
    if (res.some((r) => r !== 'saved' && r !== 'waiting')) return setError(tx('Not saved. Try again.'));
    onChange({ ...w, planned_minutes: minutes, workout_exercises: next });
  }
  function make() {
    const { changes, minutes } = shorten(ex.filter((e) => !e.skipped).map(rowOf)), by = new Map(changes.map((c) => [c.id, c]));
    apply(ex.map((e) => { const c = by.get(e.id); if (!c) return e; const was: Was = { sets: e.target.sets ?? null, duration_s: e.target.duration_s ?? null, minutes: w.planned_minutes };
      return { ...e, skipped: c.skip ? true : e.skipped, target: { ...e.target, ...(c.sets ? { sets: c.sets } : {}), ...(c.duration_s ? { duration_s: c.duration_s } : {}), was } as Ex['target'] }; }), minutes);
  }
  function undo() {
    const minutes = ex.map(wasOf).find(Boolean)?.minutes ?? w.planned_minutes;
    apply(ex.map((e) => { const was = wasOf(e); if (!was) return e; const t = { ...e.target } as Record<string, unknown>; delete t.was; for (const k of ['sets', 'duration_s'] as const) if (was[k] == null) delete t[k]; else t[k] = was[k];
      return { ...e, skipped: false, target: t as Ex['target'] }; }), minutes);
  }
  return (
    <div className={className}>
      {short ? <p className="rounded-md bg-raised px-4 py-3 text-sm">{tx('Shortened to about {n} minutes: the most important exercises stay.', { n: w.planned_minutes })} {w.status !== 'completed' && <button type="button" onClick={undo} disabled={busy} className="min-h-9 font-semibold underline underline-offset-4">{tx('Do everything after all')}</button>}</p>
        : <button type="button" onClick={make} disabled={busy} className="btn btn-quiet">{tx('I only have 20 minutes')}</button>}
      {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
    </div>
  );
}

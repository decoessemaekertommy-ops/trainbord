// What a period of training adds up to: used by the week and the month at a glance.
import { duration, kg } from '@trainbord/core';
import { mondayOf } from '@trainbord/core/progress';
import { isoDay } from '@/lib/data';
import { comma, t as tr } from '@/lib/i18n';

export type Totals = { days: string[]; n: number; minutes: number; kg: number; km: number; rpe: number | null };
export type Rec = { exercise_name: string; metric: string; distance_m: number | null; value: number; achieved_at: string; before: number | null };
export type WRow = { started_at: string | null; ended_at: string | null; scheduled_at: string | null; planned_minutes: number; rpe: number | null; run_metrics: { distance_m: number } | null;
  workout_exercises: { exercise_name: string; skipped: boolean; workout_sets: { completed: boolean; kind: string }[] }[];
  workout_sets: { load_kg: number | null; reps: number | null; distance_m: number | null; kind: string; completed: boolean }[] };

export const at = (w: { started_at: string | null; scheduled_at: string | null }) => new Date(w.started_at ?? w.scheduled_at ?? 0);
/** The exercises that came back in the most workouts of the month. */
export function mostDone(list: WRow[]): [string, number][] {
  const n = new Map<string, number>();
  for (const w of list) for (const name of new Set(w.workout_exercises.filter((e) => !e.skipped && e.workout_sets.some((s) => s.completed && s.kind !== 'warmup')).map((e) => e.exercise_name)))
    if (!/^(opwarming|dynamische|inlopen|warm|uitlopen|cool|lichte cooldown|stretch|mobiliteit)/i.test(name)) n.set(name, (n.get(name) ?? 0) + 1);
  return [...n].filter(([, x]) => x > 1).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 5);
}
/** Weeks in a row with a training, counted back from the last training day of the month. */
export function weeksInRow(days: string[]): number {
  const on = new Set(days.map(mondayOf)); let n = 0, w = [...on].sort().at(-1);
  while (w && on.has(w)) { n++; w = isoDay(new Date(new Date(`${w}T12:00`).getTime() - 7 * 864e5)); }
  return n;
}
export function totals(list: WRow[]): Totals {
  const out: Totals = { days: list.map((w) => isoDay(at(w))), n: list.length, minutes: 0, kg: 0, km: 0, rpe: null };
  const rpe = list.filter((w) => w.rpe != null).map((w) => Number(w.rpe));
  if (rpe.length) out.rpe = rpe.reduce((a, b) => a + b, 0) / rpe.length;
  for (const w of list) {
    const min = w.started_at && w.ended_at ? (Date.parse(w.ended_at) - Date.parse(w.started_at)) / 60e3 : 0;
    out.minutes += min >= 5 && min <= 300 ? min : w.planned_minutes;   // forgotten to finish, or filled in afterwards: the planned time
    const sets = w.workout_sets.filter((s) => s.completed && s.kind !== 'warmup');
    out.kg += sets.reduce((n, s) => n + Number(s.load_kg ?? 0) * Number(s.reps ?? 0), 0);
    out.km += (w.run_metrics ? Number(w.run_metrics.distance_m) : sets.reduce((n, s) => n + Number(s.distance_m ?? 0), 0)) / 1000;
  }
  return out;
}
/** The best of each kind in a period, against the best from before it. */
export function recordsIn(rows: Omit<Rec, 'before'>[], from: Date): Rec[] {
  const seen = new Map<string, Rec>();   // newest first
  for (const r of rows) {
    const k = `${r.exercise_name.toLowerCase()}|${r.metric}|${r.distance_m}`, had = seen.get(k);
    if (!had) seen.set(k, { ...r, value: Number(r.value), before: null });
    else if (had.before == null && new Date(had.achieved_at) >= from && new Date(r.achieved_at) < from) had.before = Number(r.value);
  }
  return [...seen.values()].filter((r) => new Date(r.achieved_at) >= from && r.before != null).slice(0, 8);
}
export const nice = (n: number) => comma(Math.round(n * 10) / 10);
export const hours = (min: number) => `${Math.floor(Math.round(min) / 60)}:${String(Math.round(min) % 60).padStart(2, '0')}`;
export const recValue = (r: Rec, v: number) => (r.metric === 'fastest_time' ? duration(v) : r.metric === 'max_reps' ? `${v} ${tr('reps')}` : `${comma(Number(kg(v)))} kg`);
export const WORKOUT_COLS = 'started_at, ended_at, scheduled_at, planned_minutes, rpe, run_metrics(distance_m), workout_sets(load_kg, reps, distance_m, kind, completed), workout_exercises(exercise_name, skipped, workout_sets(completed, kind))';

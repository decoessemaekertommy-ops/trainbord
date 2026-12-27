// Automatic progression: the weight to use for a strength exercise, worked out from what the athlete
// did the last time they did the same exercise. Three rules, in order:
//   1. target is a % of 1RM  → that % of the known 1RM (entered, or the best estimated 1RM)
//   2. same effective reps as last time (reps + reps in reserve) → double progression:
//        every set at the top of the range → heavier; most sets below the range → 5% lighter; else the same
//   3. other reps or RPE than last time → convert through the estimated 1RM (Epley), so a week with
//        fewer reps or a higher RPE gets heavier and a lighter week gets lighter by itself

import { type Body, startLoad } from './start-load.ts';
import type { Target } from './workout.ts';

export type DoneSet = { load_kg: number | null; reps: number | null; completed: boolean; kind?: string };
export type LastTime = { target: Target; sets: DoneSet[]; sessionRpe?: number | null };   // sessionRpe: how hard the whole session felt (1-10)
export type Suggestion = { kind: 'pct' | 'up' | 'same' | 'down' | 'first' | 'need1rm'; kg: number | null; why: string; say?: Say };
/** The same reason as a text with {placeholders}, so the app can say it in every language. */
export type Say = { k: string; v: Record<string, string | number> };
const fill = (k: string, v: Say['v']) => ({ why: Object.entries(v).reduce((s, [x, y]) => s.split(`{${x}}`).join(String(y)), k), say: { k, v } });

const DUMBBELL = /dumbbell|\bdb\b|kettlebell|goblet|farmers|suitcase|hammer curl|lateral raise|arnold|chest-supported row/i;
const BIG_LOWER = /squat|deadlift|leg press|hip thrust|lunge|step-up|sled/i;

/** Smallest sensible jump for this exercise at this weight. */
export const step = (name: string, kg: number) => (DUMBBELL.test(name) ? (kg < 10 ? 1 : 2) : BIG_LOWER.test(name) && kg >= 40 ? 5 : 2.5);
export const roundTo = (kg: number, to: number, how: 'near' | 'down' = 'near') =>
  Math.round((how === 'down' ? Math.floor(kg / to + 1e-9) : Math.round(kg / to)) * to * 100) / 100;
const plate = (name: string, kg = 20) => (DUMBBELL.test(name) ? (kg < 10 ? 1 : 2) : 2.5);   // light dumbbells go per 1 kg: from 4 to 6 kg is half as much again
const kgs = (n: number) => `${String(n).replace('.', ',')} kg`;

export function suggestLoad(name: string, t: Target, last: LastTime | null, oneRm: number | null, body: Body | null = null): Suggestion | null {
  const hi = t.reps_max ?? t.reps_min;
  if (!hi) return null;                                    // time, distance or rounds: nothing to load
  if (t.load_pct_1rm) {
    if (!oneRm) return { kind: 'need1rm', kg: null, why: 'Enter the 1RM for this exercise to get the weights.' };
    return { kind: 'pct', kg: roundTo((oneRm * t.load_pct_1rm) / 100, plate(name)), ...fill('{p}% of 1RM {kg}', { p: t.load_pct_1rm, kg: kgs(oneRm) }) };
  }
  const work = (last?.sets ?? []).filter((s) => s.completed && s.kind !== 'warmup' && (s.load_kg ?? 0) > 0 && (s.reps ?? 0) > 0);
  if (!last || !work.length) {
    if (last?.sets.some((s) => s.completed && (s.reps ?? 0) > 0)) return null;   // bodyweight: no weight to suggest
    const s = startLoad(name, hi, t.rpe, body);
    if (s) return { kind: 'first', kg: s.kg, ...fill(s.k.k, s.k.v ?? {}) };
    if (body && !body.sex && startLoad(name, hi, t.rpe, { ...body, sex: 'male' })) return { kind: 'first', kg: null, why: 'First time: pick a weight you can do with good technique, 2 to 3 reps in reserve. With sex and body weight in the sport profile, the app gives a first weight here.' };
    return { kind: 'first', kg: null, why: 'First time: pick a weight you can do with good technique, 2 to 3 reps in reserve.' };
  }
  const rir = (x: Target) => (x.rpe != null ? 10 - x.rpe : t.rpe != null ? 10 - t.rpe : 0);
  const lastHi = last.target.reps_max ?? last.target.reps_min ?? Math.max(...work.map((s) => s.reps!));
  const lastLo = last.target.reps_min ?? lastHi;
  const top = Math.max(...work.map((s) => s.load_kg!));
  const atTop = work.filter((s) => s.load_kg === top);

  if (hi + rir(t) === lastHi + rir(last.target)) {
    if (atTop.every((s) => s.reps! >= lastHi) && atTop.length >= Math.min(last.target.sets ?? 1, t.sets ?? 1)) {
      // all reps done, but the session as a whole was (almost) maximal: first make the same weight feel easier
      if ((last.sessionRpe ?? 0) >= 9) return { kind: 'same', kg: top, ...fill('All reps done, but the session felt very hard (RPE {r}): same weight once more', { r: last.sessionRpe! }) };
      const kg = top + step(name, top), big = (kg - top) / top > 0.1;   // at a light weight the smallest plate is a big step
      return { kind: 'up', kg, ...fill(big ? 'All reps done last time ({n} × {r} at {kg}): +{more}. That is a big step at this weight, so fewer reps at first are fine.' : 'All reps done last time ({n} × {r} at {kg}): +{more}', { n: atTop.length, r: lastHi, kg: kgs(top), more: kgs(kg - top) }) };
    }
    if (atTop.filter((s) => s.reps! < lastLo).length > atTop.length / 2) {
      const kg = Math.max(1, Math.min(roundTo(top * 0.95, plate(name, top)), top - plate(name, top)));
      return { kind: 'down', kg, ...fill('Too few reps last time at {kg}: 5% lighter', { kg: kgs(top) }) };
    }
    return { kind: 'same', kg: top, ...fill('Same weight as last time: aim for {r} reps in every set', { r: hi }) };
  }
  const e1 = Math.max(...work.map((s) => s.load_kg! * (1 + (s.reps! + rir(last.target)) / 30)));
  const next = e1 / (1 + (hi + rir(t)) / 30), kg = roundTo(next, plate(name, next), 'down');
  const kind = kg > top ? 'up' : kg < top ? 'down' : 'same';
  if (kind === 'same') return { kind, kg, ...fill('Same weight as last time ({kg})', { kg: kgs(top) }) };
  const effort = (n: number, rpe?: number | null) => (rpe ? `${n} (RPE ${rpe})` : String(n));
  return { kind, kg, ...fill(kind === 'up' ? 'Heavier than last time ({kg}). Reps: {a} instead of {b}' : 'Lighter than last time ({kg}). Reps: {a} instead of {b}',
    { kg: kgs(top), a: effort(hi, t.rpe), b: effort(lastHi, last.target.rpe) }) };
}

/** Last time, readable: "60 kg × 10, 10, 9" (sets at the same load grouped), or "12, 10, 8 reps" without load. */
export function describeLast(sets: DoneSet[]): string {
  const done = sets.filter((s) => s.completed && s.kind !== 'warmup' && (s.reps ?? 0) > 0);
  if (!done.length) return '';
  const groups: { kg: number | null; reps: number[] }[] = [];
  for (const s of done) {
    const kg = (s.load_kg ?? 0) > 0 ? s.load_kg! : null, g = groups.at(-1);
    if (g && g.kg === kg) g.reps.push(s.reps!); else groups.push({ kg, reps: [s.reps!] });
  }
  return groups.map((g) => (g.kg != null ? `${kgs(g.kg)} × ${g.reps.join(', ')}` : `${g.reps.join(', ')} reps`)).join(' · ');
}

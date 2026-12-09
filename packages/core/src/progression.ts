// Automatic progression: the weight to use for a strength exercise, worked out from what the athlete
// did the last time they did the same exercise. Three rules, in order:
//   1. target is a % of 1RM  → that % of the known 1RM (entered, or the best estimated 1RM)
//   2. same effective reps as last time (reps + reps in reserve) → double progression:
//        every set at the top of the range → heavier; most sets below the range → 5% lighter; else the same
//   3. other reps or RPE than last time → convert through the estimated 1RM (Epley), so a week with
//        fewer reps or a higher RPE gets heavier and a lighter week gets lighter by itself

import type { Target } from './workout.ts';

export type DoneSet = { load_kg: number | null; reps: number | null; completed: boolean; kind?: string };
export type LastTime = { target: Target; sets: DoneSet[]; sessionRpe?: number | null };   // sessionRpe: how hard the whole session felt (1-10)
export type Suggestion = { kind: 'pct' | 'up' | 'same' | 'down' | 'first' | 'need1rm'; kg: number | null; why: string };

const DUMBBELL = /dumbbell|\bdb\b|kettlebell|goblet|farmers|suitcase/i;
const BIG_LOWER = /squat|deadlift|leg press|hip thrust|lunge|step-up|sled/i;

/** Smallest sensible jump for this exercise at this weight. */
export const step = (name: string, kg: number) => (DUMBBELL.test(name) ? 2 : BIG_LOWER.test(name) && kg >= 40 ? 5 : 2.5);
export const roundTo = (kg: number, to: number, how: 'near' | 'down' = 'near') =>
  Math.round((how === 'down' ? Math.floor(kg / to + 1e-9) : Math.round(kg / to)) * to * 100) / 100;
const plate = (name: string) => (DUMBBELL.test(name) ? 2 : 2.5);
const kgs = (n: number) => `${String(n).replace('.', ',')} kg`;

export function suggestLoad(name: string, t: Target, last: LastTime | null, oneRm: number | null): Suggestion | null {
  const hi = t.reps_max ?? t.reps_min;
  if (!hi) return null;                                    // time, distance or rounds: nothing to load
  if (t.load_pct_1rm) {
    if (!oneRm) return { kind: 'need1rm', kg: null, why: 'Enter the 1RM for this exercise to get the weights.' };
    return { kind: 'pct', kg: roundTo((oneRm * t.load_pct_1rm) / 100, plate(name)), why: `${t.load_pct_1rm}% of 1RM ${kgs(oneRm)}` };
  }
  const work = (last?.sets ?? []).filter((s) => s.completed && s.kind !== 'warmup' && (s.load_kg ?? 0) > 0 && (s.reps ?? 0) > 0);
  if (!last || !work.length) {
    if (last?.sets.some((s) => s.completed && (s.reps ?? 0) > 0)) return null;   // bodyweight: no weight to suggest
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
      if ((last.sessionRpe ?? 0) >= 9) return { kind: 'same', kg: top, why: `All reps done, but the session felt very hard (RPE ${last.sessionRpe}): same weight once more` };
      const kg = top + step(name, top);
      return { kind: 'up', kg, why: `All reps done last time (${atTop.length} × ${lastHi} at ${kgs(top)}): +${kgs(kg - top)}` };
    }
    if (atTop.filter((s) => s.reps! < lastLo).length > atTop.length / 2) {
      const kg = Math.min(roundTo(top * 0.95, plate(name)), top - plate(name));
      return { kind: 'down', kg, why: `Too few reps last time at ${kgs(top)}: 5% lighter` };
    }
    return { kind: 'same', kg: top, why: `Same weight as last time: aim for ${hi} reps in every set` };
  }
  const e1 = Math.max(...work.map((s) => s.load_kg! * (1 + (s.reps! + rir(last.target)) / 30)));
  const kg = roundTo(e1 / (1 + (hi + rir(t)) / 30), plate(name), 'down');
  const kind = kg > top ? 'up' : kg < top ? 'down' : 'same';
  const why = kind === 'same' ? `Same weight as last time (${kgs(top)})`
    : `${kind === 'up' ? 'Heavier' : 'Lighter'} than last time (${kgs(top)}): ${hi} reps${t.rpe ? ` at RPE ${t.rpe}` : ''} instead of ${lastHi}${last.target.rpe ? ` at RPE ${last.target.rpe}` : ''}`;
  return { kind, kg, why };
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

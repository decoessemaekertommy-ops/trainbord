// What the generated programs of weeks have in common (cycling, swimming, mobility, running with strength): their shape, and
// placing workouts on the chosen days.
import type { Level, Say } from './running.ts';

export type MadeItem = { exercise_name: string; sets: number | null; reps_min: number | null; reps_max: number | null; duration_s: number | null; distance_m: number | null; pace_s_per_km: number | null; rest_s: number | null; notes: string; rpe?: number | null; tempo?: string | null; group_label?: string | null };
export type MadeKind = 'run' | 'strength' | 'conditioning' | 'mobility' | 'other';
export type MadeSession = { day: number; kind: MadeKind; title: string; minutes: number; amount: number; items: MadeItem[]; race?: boolean };   // amount: km, or metres when swimming
export type MadePhase = 'base' | 'build' | 'special' | 'taper' | 'race';
export type MadeWeek = { week: number; phase: MadePhase; light: boolean; minutes: number; amount: number; sessions: MadeSession[] };
export type MadePlan = { weeks: MadeWeek[]; check: { level: Level; reasons: Say[] }; warnings: Say[]; unit: 'km' | 'm' | null };

export const item = (exercise_name: string, x: Partial<MadeItem> = {}): MadeItem => ({ exercise_name, sets: null, reps_min: null, reps_max: null, duration_s: null, distance_m: null, pace_s_per_km: null, rest_s: null, notes: '', ...x });
export const text = (...t: (string | false | 0 | null | undefined)[]) => t.filter(Boolean).join(' ');
export const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
export const five = (m: number) => Math.round(m / 5) * 5;
export const mss = (s: number) => `${Math.floor(Math.round(s) / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}`;
export const week = (n: number, phase: MadePhase, light: boolean, sessions: MadeSession[]): MadeWeek => {
  const s = [...sessions].sort((a, b) => a.day - b.day);
  return { week: n, phase, light, sessions: s, minutes: s.reduce((a, x) => a + (x.race ? 0 : x.minutes), 0), amount: Math.round(s.reduce((a, x) => a + x.amount, 0)) };
};
/** Days between two weekdays, the short way round. */
export const apart = (a: number, b: number) => { const d = Math.abs(a - b); return Math.min(d, 7 - d); };
/** Every role on its own day: the order with the lowest cost. The long one goes to the weekend, hard ones stay apart. */
export function spread<R extends string>(roles: R[], days: number[], long: R, hard: R[]): Map<R, number> {
  const D = [...new Set(days)].sort((a, b) => a - b), weekend = D.some((d) => d > 5), got: number[] = [];
  let best: number[] = [], low = Infinity;
  const cost = (r: R, d: number) => (r === long ? (weekend && d < 6 ? 14 : 0) + (d === 6 && D.includes(7) ? 1 : 0) : 0);
  const pair = (a: R, x: number, b: R, y: number) => { const h = (r: R) => hard.includes(r) || r === long; return apart(x, y) === 1 ? (h(a) && h(b) ? 12 : h(a) || h(b) ? 1 : 0) : h(a) && h(b) && apart(x, y) === 2 ? 1 : 0; };
  const walk = (i: number, c: number) => {
    if (c >= low) return;
    if (i === roles.length) { low = c; best = [...got]; return; }
    for (const d of D) { if (got.includes(d)) continue; let x = c + cost(roles[i], d); for (let j = 0; j < i; j++) x += pair(roles[j], got[j], roles[i], d); got.push(d); walk(i + 1, x); got.pop(); }
  };
  walk(0, 0);
  return new Map(roles.map((r, i) => [r, best[i]]));
}

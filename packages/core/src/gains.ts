// How much stronger somebody became in a program: the best set of the first and of the last workout of the same lift.
import { e1rm } from './index.ts';

export type GainSet = { name: string; at: string; kg: number | null; reps: number | null };   // a finished set with weight
export type Best = { kg: number; reps: number; max: number };
export type Gain = { name: string; first: Best; last: Best; plus: number };
const BIG = /^(back squat|bench press|deadlift)$/i;

export function gainsOf(sets: GainSet[], most = 3): Gain[] {
  const by = new Map<string, Map<string, Best>>();
  for (const s of sets) {
    const max = s.kg && s.reps ? e1rm(s.kg, s.reps) : null; if (!max) continue;
    const d = s.at.slice(0, 10), days = by.get(s.name) ?? new Map<string, Best>(), b = days.get(d);
    if (!b || max > b.max) days.set(d, { kg: s.kg!, reps: s.reps!, max });
    by.set(s.name, days);
  }
  return [...by].flatMap(([name, days]): Gain[] => {
    const l = [...days].sort(([a], [b]) => a.localeCompare(b)), a = l[0], b = l.at(-1)!;
    if (Date.parse(b[0]) - Date.parse(a[0]) < 21 * 864e5) return [];   // too close together to say anything
    return [{ name, first: a[1], last: b[1], plus: Math.round(b[1].max - a[1].max) }];
  }).sort((a, b) => Number(BIG.test(b.name)) - Number(BIG.test(a.name)) || b.plus - a.plus).slice(0, most);
}

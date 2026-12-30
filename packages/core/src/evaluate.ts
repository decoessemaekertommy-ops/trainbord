// A look back during and after a program: after every phase (or about four weeks) a short evaluation, and at the end one that
// leads to the next cycle. One question, the numbers next to it, and a proposal that the person decides on.
import type { WeekKind } from './adapt.ts';
import { PAIN_LIMIT } from './feedback.ts';
import { phaseBlocks } from './phases.ts';

export type Feel = 'easy' | 'good' | 'hard';
export type Part = { from: number; to: number };
export type Seen = { week: number; state: string };   // a workout of the program: completed, skipped, or something else

/** The parts of a program that are looked back on. A calm first week belongs to what follows; a long phase is cut in parts of about four weeks. */
export function partsOf(weeks: number, phases: { week: number; phase: number | null }[] = []): Part[] {
  if (weeks < 1) return [];
  const known = phaseBlocks(phases.filter((p) => p.week <= weeks)), raw: Part[] = known.length && known[0].from === 1 && known.at(-1)!.to === weeks ? known.map(({ from, to }) => ({ from, to })) : [{ from: 1, to: weeks }];
  const cut = raw.flatMap(({ from, to }) => { const n = to - from + 1, k = Math.max(1, Math.round(n / 4)), size = Math.ceil(n / k); return Array.from({ length: k }, (_, i) => ({ from: from + i * size, to: Math.min(to, from + (i + 1) * size - 1) })); });
  const out: Part[] = [];
  let open: number | null = null;
  for (const [i, p] of cut.entries()) {
    const from: number = open ?? p.from;
    if (p.to - from + 1 < 3 && i < cut.length - 1) { open = from; continue; }
    if (p.to - from + 1 < 3 && out.length) out[out.length - 1].to = p.to; else out.push({ from, to: p.to });
    open = null;
  }
  return out;
}

export type Due = Part & { end: boolean; planned: number; done: number; next: Part | null; last: boolean };   // last: what comes now is the last part
/** The evaluation that is waiting now, or null. now: the week of the program today (it goes on counting after the last one). */
export function dueNow(parts: Part[], work: Seen[], now: number, answered: number[]): Due | null {
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i], l = work.filter((w) => w.week >= p.from && w.week <= p.to), end = i === parts.length - 1;
    const over = l.length > 0 && l.every((w) => ['completed', 'skipped'].includes(w.state)) || now > p.to;
    if (!over) continue;
    // only the newest part counts: an old one nobody answered is not asked again
    if (answered.includes(p.to) || !end && now > p.to + 2) return null;
    const all = end ? work : l, done = all.filter((w) => w.state === 'completed').length;
    return done ? { ...p, end, planned: all.length, done, next: parts[i + 1] ?? null, last: i === parts.length - 2 } : null;
  }
  return null;
}

export type Verdict = { kind: 'pain' | 'missed' | 'hard' | 'easy' | 'longer' | 'good'; weeks: WeekKind[] | null; days: number };
/** What fits after this answer. Pain goes first, then what was not done: heavier is only for who did the work and has no pain. */
export function verdict(feel: Feel, d: Due, pain: number | null, endurance = false): Verdict {
  if ((pain ?? 0) >= PAIN_LIMIT) return { kind: 'pain', weeks: ['lighter'], days: 7 };
  if (d.done < d.planned * 0.6) return { kind: 'missed', weeks: ['lighter'], days: 7 };
  if (feel === 'hard') return { kind: 'hard', weeks: ['lighter'], days: 7 };
  // endurance: two weeks a bit longer, but not in the last part, that leads to the race
  if (feel === 'easy' && endurance && !d.end) return d.last ? { kind: 'good', weeks: null, days: 0 } : { kind: 'longer', weeks: ['progress'], days: 14 };
  if (feel === 'easy') return { kind: 'easy', weeks: ['progress'], days: d.next ? (d.next.to - d.next.from + 1) * 7 : 28 };
  return { kind: 'good', weeks: null, days: 0 };
}

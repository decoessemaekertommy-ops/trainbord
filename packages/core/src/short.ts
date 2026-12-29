// "I only have 20 minutes": today's workout brought back to what matters most. The big lifts stay, with at most three sets,
// the rest is skipped for today. It gives the changes only, so they can be taken back.
import { type TimedRow, isBig, isLift, rowSeconds } from './session-time.ts';

export type ShortRow = TimedRow & { id: string };
export type Shorter = { id: string; skip?: true; sets?: number; duration_s?: number };

const WARM = /^(opwarming|dynamische opwarming|inlopen|warm[- ]?up)\b/i;
/** Whether shortening makes sense: strength work with something to leave out. */
export const canShorten = (rows: ShortRow[], planned: number, minutes = 20): boolean => planned > minutes + 5 && rows.filter(isLift).length >= 3;

export function shorten(rows: ShortRow[], minutes = 20): { changes: Shorter[]; minutes: number } {
  const list = [...rows].sort((a, b) => a.position - b.position), lifts = list.filter(isLift), warm = list.find((r) => WARM.test(r.exercise_name));
  const setup = 40, warmS = Math.min(300, warm ? warm.duration_s ?? 300 : 180);
  let left = minutes * 60 - warmS;
  const pairs = (r: ShortRow) => (r.group_label ? lifts.filter((x) => x.group_label?.[0] === r.group_label![0]) : [r]);
  const cost = (rs: ShortRow[], sets: number) => rs.reduce((a, r) => { const n = Math.min(sets, r.sets ?? 1); return a + (rowSeconds(r) / (r.sets || 1)) * n + setup; }, 0);
  const keep = new Map<string, number>();
  // the big lifts first, then the rest, in the order of the workout
  for (const r of [...lifts.filter((x) => isBig(x.exercise_name)), ...lifts.filter((x) => !isBig(x.exercise_name))]) {
    if (keep.has(r.id)) continue;
    const group = pairs(r), must = keep.size < 2;
    const sets = [3, 2].find((n) => cost(group, n) <= left) ?? (must ? 2 : 0);
    if (!sets) continue;
    left -= cost(group, sets);
    for (const x of group) keep.set(x.id, Math.min(sets, x.sets ?? 1));
  }
  const changes: Shorter[] = [];
  for (const r of list) {
    if (r === warm) { if ((r.duration_s ?? 0) > 300) changes.push({ id: r.id, duration_s: 300 }); continue; }
    const sets = keep.get(r.id);
    if (sets == null) changes.push({ id: r.id, skip: true }); else if (sets !== r.sets) changes.push({ id: r.id, sets });
  }
  return { changes, minutes: Math.max(10, Math.round((minutes * 60 - left) / 60)) };
}

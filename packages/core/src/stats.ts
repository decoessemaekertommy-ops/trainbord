// Numbers behind the progress page: sessions per week by discipline, the run of weeks in a row with
// training, the best value per day of a measure (e.g. estimated 1RM) and running kilometres per week.

/** Monday of the week of d, as YYYY-MM-DD in local time (same as weekStart in index.ts). */
function weekStart(d: Date): string {
  const m = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
  return `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}-${String(m.getDate()).padStart(2, '0')}`;
}

export type Discipline = 'strength' | 'run' | 'other';
/** Kind of workout → the discipline colour it is counted under (same split as the design tokens). */
export const disciplineOf = (kind: string): Discipline => (kind === 'strength' || kind === 'conditioning' ? 'strength' : kind === 'run' ? 'run' : 'other');

/** The Monday of each of the last `weeks` weeks, oldest first, ending with this week. */
export function lastWeeks(weeks: number, now: Date): string[] {
  return Array.from({ length: weeks }, (_, i) => weekStart(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7 * (weeks - 1 - i))));
}

export type WeekCount = { week: string } & Record<Discipline, number>;
export function sessionsPerWeek(sessions: { at: string; kind: string }[], weeks: number, now: Date): WeekCount[] {
  const out = lastWeeks(weeks, now).map((week) => ({ week, strength: 0, run: 0, other: 0 }));
  for (const s of sessions) {
    const row = out.find((r) => r.week === weekStart(new Date(s.at)));
    if (row) row[disciplineOf(s.kind)]++;
  }
  return out;
}

/** Weeks in a row with at least one session, counting back from this week (or last week if this one is still empty). */
export function weekStreak(counts: { week: string; total: number }[]): number {
  const t = [...counts].map((c) => c.total);
  let i = t.length - 1;
  if (i >= 0 && t[i] === 0) i--;
  let n = 0;
  for (; i >= 0 && t[i] > 0; i--) n++;
  return n;
}

/** Highest value per calendar day, oldest first. */
export function bestPerDay(points: { at: string; value: number }[]): { day: string; value: number }[] {
  const m = new Map<string, number>();
  for (const p of points) {
    const d = p.at.slice(0, 10);
    if (!(m.get(d)! >= p.value)) m.set(d, p.value);
  }
  return [...m].sort(([a], [b]) => a.localeCompare(b)).map(([day, value]) => ({ day, value }));
}

export function kmPerWeek(runs: { at: string; m: number }[], weeks: number, now: Date): { week: string; km: number }[] {
  const out = lastWeeks(weeks, now).map((week) => ({ week, km: 0 }));
  for (const r of runs) {
    const row = out.find((x) => x.week === weekStart(new Date(r.at)));
    if (row) row.km = Math.round((row.km + r.m / 1000) * 10) / 10;
  }
  return out;
}

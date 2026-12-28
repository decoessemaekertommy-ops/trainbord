// Bella grows along: the kettlebell gets heavier with the days somebody trained. Worked out from the finished trainings, never stored,
// and she never gets lighter: rest, illness or a holiday cost nothing. One training a day counts, so doing more on one day gains nothing.
export type BellaLevel = { level: number; kg: number; days: number };   // days: training days needed
export const BELLA_LEVELS: BellaLevel[] = [[4, 0], [8, 3], [12, 10], [16, 25], [20, 50], [24, 90], [28, 150], [32, 250]].map(([kg, days], i) => ({ level: i + 1, kg, days }));

const levelFor = (days: number) => BELLA_LEVELS.findLast((l) => days >= l.days)!;

export function bellaNow(done: { id: string; day: string }[], workout?: string): { now: BellaLevel; next: BellaLevel | null; days: number; left: number; grew: BellaLevel | null } {
  const days = new Set(done.map((d) => d.day)).size, now = levelFor(days), next = BELLA_LEVELS[now.level] ?? null;
  // did this very training make her heavier? Only the first training of a day can, and only when it is the newest day
  let grew: BellaLevel | null = null;
  const w = workout ? done.find((d) => d.id === workout) : undefined;
  if (w && done.find((d) => d.day === w.day) === w) {
    const upTo = new Set(done.filter((d) => d.day <= w.day).map((d) => d.day)).size, before = levelFor(upTo - 1), after = levelFor(upTo);
    if (upTo > 0 && after.level > before.level) grew = before;
  }
  return { now, next, days, left: next ? next.days - days : 0, grew };
}

// On which date every workout of a program falls: on the days the athlete can train, never two different days of the
// program on one date. Weekdays are 1 (Monday) to 7 (Sunday). Weeks run from Monday to Sunday.
export type Slot = { id: string; week: number; day: number | null; position?: number };

const DAYMS = 864e5;
const at = (iso: string) => Date.parse(`${iso}T12:00:00Z`);
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
const weekday = (iso: string) => ((new Date(at(iso)).getUTCDay() + 6) % 7) + 1;
export const mondayOfIso = (d: string) => iso(at(d) - (weekday(d) - 1) * DAYMS);
const gaps = (d: number[]) => d.map((x, i) => (i < d.length - 1 ? d[i + 1] - x : d[0] + 7 - x));

/**
 * Which weekday each day of the program moves to. Days the athlete chose come first; within those the choice that stays
 * closest to the program and keeps its rest days. Too few chosen days: the missing ones are added.
 */
export function fitDays(program: number[], mine: number[] = []): Map<number, number> {
  const p = [...new Set(program)].sort((a, b) => a - b), own = new Set(mine.filter((d) => d >= 1 && d <= 7));
  if (!own.size || !p.length) return new Map(p.map((d) => [d, d]));
  const want = gaps(p);
  let best = p, low = Infinity;
  const walk = (from: number, got: number[]) => {
    if (got.length === p.length) {
      const g = gaps(got);
      const cost = got.reduce((s, d, i) => s + (own.has(d) ? 0 : 100) + Math.abs(d - p[i]) + (g[i] === 1 && want[i] > 1 ? 4 : 0), 0);
      if (cost < low) { low = cost; best = got; }
      return;
    }
    for (let d = from; d <= 7 - (p.length - got.length - 1); d++) walk(d + 1, [...got, d]);
  };
  walk(1, []);
  return new Map(p.map((d, i) => [d, best[i]]));
}

/** The program's day of a workout; without one, its place in the week. */
function daysOfWeek(list: Slot[]): Map<string, number> {
  const s = [...list].sort((a, b) => (a.day ?? 8) - (b.day ?? 8) || (a.position ?? 0) - (b.position ?? 0));
  return new Map(s.map((w, i) => [w.id, w.day ?? Math.min(7, i + 1)]));
}

/**
 * The start of week 1: this week when all its workouts still fit from the chosen date on, otherwise the Monday after.
 * That keeps a week complete instead of squeezing its workouts into the days that are left.
 */
export function programStart(from: string, slots: Slot[], mine: number[] = []): string {
  const first = slots.length ? Math.min(...slots.map((s) => s.week)) : 1;
  const fit = [...fitDays([...daysOfWeek(slots.filter((s) => s.week === first)).values()], mine).values()];
  return !fit.length || Math.min(...fit) >= weekday(from) ? mondayOfIso(from) : iso(at(mondayOfIso(from)) + 7 * DAYMS);
}

/** Workout id → date (YYYY-MM-DD). */
export function programDates(start: string, slots: Slot[], mine: number[] = []): Map<string, string> {
  const monday = at(programStart(start, slots, mine)), out = new Map<string, string>();
  for (const wk of new Set(slots.map((s) => s.week))) {
    const days = daysOfWeek(slots.filter((s) => s.week === wk)), fit = fitDays([...days.values()], mine);
    for (const [id, d] of days) out.set(id, iso(monday + ((wk - 1) * 7 + fit.get(d)! - 1) * DAYMS));
  }
  return out;
}

// Where an athlete stands in an assigned program: which workouts are done, planned or still open,
// and which one comes next. Sessions are linked to the program by their plan_workout_id.

export type ProgramWorkout = { id: string; week: number; day: number | null; position: number; title: string };
export type LinkedSession = { plan_workout_id: string | null; status: string };
export type WorkoutState = 'done' | 'planned' | 'skipped';
export type Progress<T extends ProgramWorkout> = {
  total: number; done: number; planned: number;
  next: T | null;                       // first workout in program order that is not handled yet
  state: Map<string, WorkoutState>;     // plan_workout_id -> state, for marking options
};

const DAY = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const RANK: Record<WorkoutState, number> = { planned: 1, skipped: 2, done: 3 };

export const byProgramOrder = (a: ProgramWorkout, b: ProgramWorkout) =>
  a.week - b.week || (a.day ?? 8) - (b.day ?? 8) || a.position - b.position;

export function programProgress<T extends ProgramWorkout>(workouts: T[], sessions: LinkedSession[]): Progress<T> {
  const ids = new Set(workouts.map((w) => w.id));
  const state = new Map<string, WorkoutState>();
  for (const s of sessions) {
    if (!s.plan_workout_id || !ids.has(s.plan_workout_id)) continue;
    const st: WorkoutState = s.status === 'completed' ? 'done' : s.status === 'skipped' ? 'skipped' : 'planned';
    const had = state.get(s.plan_workout_id);
    if (!had || RANK[st] > RANK[had]) state.set(s.plan_workout_id, st);
  }
  const sorted = [...workouts].sort(byProgramOrder);
  let done = 0, planned = 0;
  for (const v of state.values()) { if (v === 'done') done++; else if (v === 'planned') planned++; }
  return { total: workouts.length, done, planned, next: sorted.find((w) => !state.has(w.id)) ?? null, state };
}

/** Program week for a date (1 = the week of the start date). 0 = not started, > weeks = finished. */
export function programWeek(start: string, on: string, weeks: number | null): number {
  const d = Math.floor((Date.parse(`${on}T12:00:00Z`) - Date.parse(`${start}T12:00:00Z`)) / 864e5);
  if (d < 0) return 0;
  const w = Math.floor(d / 7) + 1;
  return weeks ? Math.min(w, weeks + 1) : w;
}

export const workoutLabel = (w: { week: number; day: number | null; title: string }) =>
  `Week ${w.week} · ${w.day ? `${DAY[w.day - 1]} · ` : ''}${w.title}`;

// ── how far someone came: for the athlete's home ───────────────────────────────────────────────────────
export type RecordRow = { exercise_name: string; metric: string; distance_m: number | null; value: number; achieved_at: string };
export type RecordWithStart = RecordRow & { first?: { value: number; at: string } };

/**
 * The current best per exercise and metric, with the first record of that kind when there is an older one.
 * Records are only written when beaten, so (newest first) the first row of a kind is the best, the last the start.
 */
export function recordsWithStart(rows: RecordRow[]): RecordWithStart[] {
  const by = new Map<string, RecordRow[]>();
  for (const r of rows) {
    const k = `${r.exercise_name}|${r.metric}|${r.distance_m}`;
    (by.get(k) ?? by.set(k, []).get(k)!).push(r);
  }
  return [...by.values()].map((list) => {
    const best = list[0], start = list[list.length - 1];
    return start === best || start.value === best.value ? best : { ...best, first: { value: start.value, at: start.achieved_at } };
  });
}

/** How much better than the first record: kg or reps more, or seconds faster. Null without a first. */
export function recordGain(r: RecordWithStart): number | null {
  if (!r.first) return null;
  const g = r.metric === 'fastest_time' ? r.first.value - r.value : r.value - r.first.value;
  return g > 0 ? g : null;
}

/** The share of the gain, for sorting: +10 kg on 12 kg says more than +10 kg on 100 kg. */
export const gainShare = (r: RecordWithStart) => { const g = recordGain(r); return g && r.first ? g / Math.max(1, r.first.value) : 0; };

/** Monday of the week of a day (YYYY-MM-DD). */
export function mondayOf(day: string): string {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

/**
 * Weeks in a row with at least `target` sessions, counting back from last week; this week counts as soon as its
 * target is met (a week that is still running does not break the streak).
 */
export function weekStreak(days: string[], target: number, today: string): number {
  const per = new Map<string, number>();
  for (const d of days) { const m = mondayOf(d); per.set(m, (per.get(m) ?? 0) + 1); }
  const t = Math.max(1, target);
  let week = mondayOf(today), n = (per.get(week) ?? 0) >= t ? 1 : 0;
  for (;;) {
    const d = new Date(`${week}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - 7); week = d.toISOString().slice(0, 10);
    if ((per.get(week) ?? 0) >= t) n++; else return n;
  }
}

/** The sessions a week needs to count for the streak: most of the program week (3 of 4), at least 1. */
export const weekTarget = (planned: number) => Math.max(1, Math.ceil(planned * 0.75));

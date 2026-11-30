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

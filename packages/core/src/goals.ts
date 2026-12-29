// A goal with a date: how far somebody is, and whether that fits the time that has passed.
export type GoalKind = 'lift' | 'run' | 'sessions' | 'weight' | 'waist' | 'own';
export type GoalState = 'reached' | 'ahead' | 'on' | 'behind' | 'late' | 'waiting';   // waiting: nothing measured since the start
export type Track = { share: number; expected: number; state: GoalState; left: number; perWeek: number | null };   // share, expected: 0 to 1; left: days; perWeek: what is still needed

const day = (d: string) => Date.parse(`${d}T12:00:00Z`) / 864e5;
const clamp = (x: number) => Math.min(1, Math.max(0, x));

export function trackGoal(g: { start: number | null; target: number; from: string; due: string; reached?: string | null; kind: GoalKind }, now: number | null, today: string): Track {
  const total = Math.max(1, day(g.due) - day(g.from)), left = Math.round(day(g.due) - day(today)), expected = clamp((day(today) - day(g.from)) / total);
  if (g.reached) return { share: 1, expected, state: 'reached', left, perWeek: null };
  if (g.kind === 'own') return { share: 0, expected, state: left < 0 ? 'late' : 'waiting', left, perWeek: null };
  const start = g.start ?? now ?? 0, way = g.target - start;
  if (now == null) return { share: 0, expected, state: left < 0 ? 'late' : 'waiting', left, perWeek: null };
  const down = way < 0 || g.kind === 'run';   // a time, a weight or a waist that goes down
  if (down ? now <= g.target : now >= g.target) return { share: 1, expected, state: 'reached', left, perWeek: null };
  const share = way === 0 ? 0 : clamp((now - start) / way), weeks = Math.max(1, left / 7);
  const state: GoalState = left < 0 ? 'late' : expected < 0.12 ? 'on' : share >= expected + 0.1 ? 'ahead' : share >= expected - 0.12 ? 'on' : 'behind';
  return { share, expected, state, left, perWeek: left < 0 ? null : Math.abs(g.target - now) / weeks };
}

/** Is it within reach? Rough, honest limits per week; above them the goal is still allowed, with a warning. */
export function goalPace(kind: GoalKind, start: number | null, target: number, weeks: number): 'fine' | 'tough' | 'too much' {
  if (start == null || start <= 0 || weeks <= 0) return 'fine';
  const change = Math.abs(target - start) / start / weeks;   // share of the start per week
  if (kind === 'lift') return change > 0.02 ? 'too much' : change > 0.01 ? 'tough' : 'fine';
  if (kind === 'run') return change > 0.01 ? 'too much' : change > 0.005 ? 'tough' : 'fine';
  if (kind === 'weight') return target < start ? (change > 0.01 ? 'too much' : change > 0.0075 ? 'tough' : 'fine') : change > 0.005 ? 'too much' : change > 0.003 ? 'tough' : 'fine';
  return 'fine';
}
/** Trainings per week a goal of so many sessions asks for. */
export const sessionsAWeek = (target: number, weeks: number) => target / Math.max(1, weeks);

// Is the goal of a gym program achievable? From the number of weeks, the time a week and, with a race, its date and how
// far somebody can run now. The limits are a choice: careful averages, not a promise.
import { gradeOf, type Level, LEVELS, type Say, worstOf } from './running.ts';
import { GYM_WEEKS, type GymGoal, type GymInput } from './strength-plan.ts';

export type RaceInfo = { weeksLeft: number | null; runKm: number | null };   // full weeks until the race; the longest run now, for Hyrox
export type GymCheck = { level: Level; reasons: Say[] };
export const RACE_GOALS: GymGoal[] = ['hyrox', 'runner', 'cyclist', 'team_sport'];

const MUSCLE: GymGoal[] = ['muscle', 'glutes', 'upper', 'athletic'];
const WHEN: Record<'muscle' | 'strength' | 'fat' | 'posture' | 'other', [no: number, ample: number, short: string, good: string]> = {
  muscle: [6, 8, 'Clearly more muscle takes 8 to 12 weeks. This program has {n}.', '{n} weeks is enough to see clearly more muscle, with enough protein and sleep.'],
  strength: [0, 8, 'In {n} weeks you get a little stronger. A clear difference takes 8 weeks or more.', '{n} weeks is enough to get clearly stronger.'],
  fat: [0, 8, 'In {n} weeks you lose a little weight at most. A clear difference takes 8 weeks or more, and food decides most of it.', '{n} weeks is enough for a clear difference, if the food goes along with it.'],
  posture: [0, 8, 'A posture changes slowly: {n} weeks is a start. Count on 8 weeks or more.', '{n} weeks is enough to feel and see a difference.'],
  other: [0, 6, '{n} weeks is a start. A clear difference takes 6 to 8 weeks.', '{n} weeks is enough to notice a clear difference.'],
};
const kind = (g: GymGoal) => (MUSCLE.includes(g) ? 'muscle' : ['strength', 'power', 'jump', 'speed', 'speed_jump', 'team_sport', 'hyrox', 'runner', 'cyclist'].includes(g) ? 'strength' : g === 'fat_loss' ? 'fat' : g === 'posture' ? 'posture' : 'other');

export function gymCheck(o: GymInput, race: RaceInfo = { weeksLeft: null, runKm: null }): GymCheck {
  const found: [Level, Say][] = [], [no, ample, short, good] = WHEN[kind(o.goal)], n = o.weeks;
  found.push([gradeOf(n, [no, ample, ample * 1.5]), { k: n < ample ? short : good, v: { n } }]);
  const mins = o.days.length * o.minutes;
  if (mins < 75) found.push([MUSCLE.includes(o.goal) ? 'no' : 'tight', { k: '{m} minutes of training a week is little for this goal. Take more days or longer workouts.', v: { m: mins } }]);
  else if (o.days.length < 3 && MUSCLE.includes(o.goal)) found.push(['tight', { k: 'With 2 days a week it goes slower. 3 days or more works better for this goal.' }]);
  if (RACE_GOALS.includes(o.goal) && race.weeksLeft != null) {
    if (n > race.weeksLeft) found.push(['no', { k: 'The race is in {a} full weeks and this program takes {n}. It is not finished in time.', v: { a: race.weeksLeft, n } }]);
  }
  if (o.goal === 'hyrox' && race.runKm != null) {
    // about 10% further every week, with a lighter week in between now and then
    const w = race.weeksLeft ?? n, then = Math.min(12, race.runKm * 1.1 ** (w * 0.75)), v = { a: race.runKm, b: Math.round(then) };
    if (race.runKm >= 8 || then >= 8 && race.runKm >= 5) found.push([race.runKm >= 8 ? 'ample' : 'ok', { k: 'A Hyrox has 8 × 1 km of running. With {a} km now you have a good basis for that.', v }]);
    else if (then >= 5) found.push(['tight', { k: 'A Hyrox has 8 × 1 km of running. You run {a} km now and can grow to about {b} km by then.', v }]);
    else found.push(['no', { k: 'A Hyrox has 8 × 1 km of running. You run {a} km now and reach about {b} km by then. That is too little. Take a later race, or start with a relay.', v }]);
  }
  const level = worstOf(found.map(([l]) => l));
  // the reasons that count for this verdict; when all is well, one is enough
  const reasons = found.filter(([l]) => (level === 'ample' || level === 'ok' ? true : l === 'no' || l === 'tight')).sort((a, b) => LEVELS.indexOf(b[0]) - LEVELS.indexOf(a[0])).map(([, s]) => s);
  if (o.goal === 'hyrox') reasons.push({ k: 'This program is mostly strength. For a race, also run 2 or 3 times a week next to it.' });
  return { level, reasons };
}

/** When it is not achievable: the number of weeks with which it is, within the time that is left. */
export function insteadGym(o: GymInput, race?: RaceInfo): number | null {
  const near = (ok: Level[]) => GYM_WEEKS.filter((w) => (race?.weeksLeft == null || w <= race.weeksLeft) && ok.includes(gymCheck({ ...o, weeks: w }, race).level)).sort((a, b) => Math.abs(a - o.weeks) - Math.abs(b - o.weeks))[0] ?? null;
  return near(['ample', 'ok']) ?? near(['tight']);
}

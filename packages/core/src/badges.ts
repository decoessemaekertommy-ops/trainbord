// Badges: worked out from finished trainings, never stored, so they are always true and the same on every phone.
// Four families: trainings done, weeks in a row, records beaten and kilos lifted. Weeks, not days in a row: rest days belong to training.
import { mondayOf } from './progress.ts';

/** One finished training, oldest first: its day, the kilos moved and how many earlier records it beat. */
export type DoneSession = { id: string; day: string; kg: number; prs: number };
export type Family = 'trainings' | 'weeks' | 'records' | 'kilos';
export type Badge = { key: string; family: Family; goal: number; tier: number; name: string; note: string; day: string | null; session: string | null };

export const WEEK_MIN = 2;   // trainings a week needs to count
const LIST: Record<Family, [goal: number, name: string, note: string][]> = {
  trainings: [
    [1, 'First step', 'Your first training is done.'], [5, 'Warmed up', '5 trainings done.'], [10, 'Double digits', '10 trainings done.'],
    [25, 'Regular', '25 trainings done.'], [50, 'Half a hundred', '50 trainings done.'], [100, 'Club of 100', '100 trainings done.'], [250, 'Iron strong', '250 trainings done.'],
  ],
  weeks: [
    [2, 'In the rhythm', '2 weeks in a row with at least 2 trainings.'], [4, 'A strong month', '4 weeks in a row with at least 2 trainings.'],
    [8, 'It is a habit', '8 weeks in a row with at least 2 trainings.'], [12, 'Three months strong', '12 weeks in a row with at least 2 trainings.'],
    [26, 'Half a year', '26 weeks in a row with at least 2 trainings.'], [52, 'A whole year', '52 weeks in a row with at least 2 trainings.'],
  ],
  records: [
    [1, 'Beat yourself', 'You beat your own record for the first time.'], [5, 'On the way up', '5 records beaten.'], [10, 'Record hunter', '10 records beaten.'],
    [25, 'Unstoppable', '25 records beaten.'], [50, 'Record machine', '50 records beaten.'],
  ],
  kilos: [
    [1000, 'A small car', '1 tonne lifted in total: about a small car.'], [5000, 'An elephant', '5 tonnes lifted in total: about an elephant.'],
    [12000, 'A city bus', '12 tonnes lifted in total: about a city bus.'], [40000, 'A loaded truck', '40 tonnes lifted in total: about a loaded truck.'],
    [100000, 'A blue whale', '100 tonnes lifted in total: about a blue whale.'], [250000, 'A jumbo jet', '250 tonnes lifted in total: more than an empty jumbo jet.'],
  ],
};
export const FAMILIES = Object.keys(LIST) as Family[];

/** Every badge, with the training that earned it (null: still to earn), and how far each family is. */
export function badges(done: DoneSession[]): { list: Badge[]; now: Record<Family, number> } {
  const list: Badge[] = FAMILIES.flatMap((family) => LIST[family].map(([goal, name, note], tier) => ({ key: `${family}-${goal}`, family, goal, tier, name, note, day: null, session: null })));
  const count: Record<Family, number> = { trainings: 0, weeks: 0, records: 0, kilos: 0 };
  let week = '', inWeek = 0, run = 0;   // run: weeks in a row that count, up to and with this one
  for (const s of [...done].sort((a, b) => a.day.localeCompare(b.day))) {
    count.trainings++; count.records += s.prs; count.kilos += s.kg;
    const m = mondayOf(s.day);
    if (m !== week) {
      if (inWeek < WEEK_MIN || weeksBetween(week, m) !== 1) run = 0;
      week = m; inWeek = 0;
    }
    if (++inWeek === WEEK_MIN) run++;
    count.weeks = run;
    for (const b of list) if (!b.day && count[b.family] >= b.goal) { b.day = s.day; b.session = s.id; }
  }
  return { list, now: count };
}
const weeksBetween = (a: string, b: string) => (a ? Math.round((Date.parse(b) - Date.parse(a)) / (7 * 864e5)) : 0);

/** The run of weeks as it stands today: a week that was missed since ends it. */
export function weeksNow(done: DoneSession[], today: string): number {
  if (!done.length) return 0;
  const last = done.reduce((m, s) => (s.day > m ? s.day : m), '');
  const gap = weeksBetween(mondayOf(last), mondayOf(today));
  if (gap > 1) return 0;
  const run = badges(done).now.weeks;
  // last week had a training, but not enough of them
  return gap === 1 && done.filter((s) => mondayOf(s.day) === mondayOf(last)).length < WEEK_MIN ? 0 : run;
}

/** The badge that is closest: the one with the largest share done. */
export function nextBadge(list: Badge[], now: Record<Family, number>): Badge | null {
  const open = FAMILIES.map((f) => list.find((b) => b.family === f && !b.day)).filter((b): b is Badge => !!b);
  const share = (b: Badge) => Math.min(0.99, now[b.family] / b.goal);
  return open.sort((a, b) => share(b) - share(a))[0] ?? null;
}
/** The newest badge earned. */
export const lastBadge = (list: Badge[]): Badge | null => list.filter((b) => b.day).sort((a, b) => b.day!.localeCompare(a.day!) || b.tier - a.tier)[0] ?? null;

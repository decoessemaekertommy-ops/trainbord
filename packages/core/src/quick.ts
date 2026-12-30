// A quick workout for an athlete on their own: time, place and focus in, generator options out.
// The places are fixed sets of material, so an athlete never has to fill in a material list.
import { GYM_MATS, placeMats } from './places.ts';
import type { BlockOptions, Focus, Goal, Item, Options, Session } from './generator.ts';

export type Place = 'home' | 'home_db' | 'gym' | 'outside';
export type QuickGoal = 'kracht' | 'conditie';
export type Quick = { minutes: 20 | 30 | 45 | 60; place: Place; focus: Extract<Focus, 'full' | 'upper' | 'lower' | 'core'>; goal: QuickGoal; gear?: string[] | null };   // gear: the material of a place of their own, instead of one of the fixed ones

export const PLACE_LABEL: Record<Place, string> = { home: 'Home, no equipment', home_db: 'Home with dumbbells', gym: 'Gym', outside: 'Outside' };
export const FOCUS_LABEL: Record<Quick['focus'], string> = { full: 'Full body', upper: 'Upper body', lower: 'Legs', core: 'Core' };
export const GOAL_LABEL: Record<QuickGoal, string> = { kracht: 'Strength', conditie: 'Conditioning' };

const MATS: Record<Place, Record<string, number>> = {
  home: { matten: 1 },
  home_db: { matten: 1, db: 2, bank: 1, loop: 1 },
  gym: GYM_MATS,
  outside: { pbank: 1, trap: 1, helling: 1 },
};

/** Generator options for a quick workout: warm-up and cool-down scale with the time; longer sessions get a second block. */
export function quickOptions(q: Quick): Options {
  const warmup = q.minutes <= 20 ? 4 : q.minutes <= 30 ? 6 : 8;
  const cooldown = q.minutes <= 20 ? 3 : 5;
  const goal: Goal = q.goal === 'kracht' ? 'kracht' : 'uithouding';
  const first: BlockOptions = q.goal === 'kracht'
    ? { form: 'klassikaal', goal, focus: q.focus, rounds: 3, count: q.minutes <= 30 ? 3 : 4 }
    : { form: 'circuit', goal, focus: q.focus, rounds: 3, count: q.minutes <= 30 ? 4 : 5 };
  const blocks: BlockOptions[] = [first];
  if (q.minutes >= 45) blocks.push(q.goal === 'kracht'
    ? { form: 'emom', goal: 'uithouding', focus: q.focus === 'core' ? 'full' : q.focus, rounds: 2, count: 3 }
    : { form: 'tabata', goal: 'cardio', focus: 'full', rounds: 1, count: 2 });
  return {
    mode: 'pt', people: 1, warmup, core: q.minutes - warmup - cooldown, cooldown,
    space: q.gear ? (q.gear.includes('gym') ? 'fitness' : 'klein') : q.place === 'outside' ? 'buiten' : q.place === 'gym' ? 'fitness' : 'klein', level: 'gemengd', mats: q.gear ? placeMats(q.gear) : MATS[q.place], injuries: '', blocks,
  };
}

/** The session as exercises to log: one row per exercise with its sets and reps or time, warm-up and cool-down as one row each. */
export type QuickRow = { name: string; group: string | null; notes: string; target: Record<string, number> };
export function quickRows(s: Session): QuickRow[] {
  const rows: QuickRow[] = [];
  const sum = (xs: { seconds: number }[]) => xs.reduce((a, w) => a + w.seconds, 0);
  if (s.warmup.length) rows.push({ name: `Opwarming ${Math.round(sum(s.warmup) / 60)} min`, group: null, notes: s.warmup.map((w) => w.name).join(' · ').slice(0, 1000), target: { duration_s: sum(s.warmup) } });
  s.blocks.forEach((b, bi) => b.items.forEach((it: Item, ii) => {
    const timed = it.reps == null && !!b.work;
    const sets = ['amrap', 'piramide', 'tabata', 'fortime'].includes(b.form) ? null : Math.min(30, b.rounds);
    const target: Record<string, number> = {};
    if (sets) target.sets = sets;
    if (it.reps != null) { target.reps_min = it.reps; target.reps_max = it.reps; }
    if (timed) target.duration_s = b.work;
    if (b.rest) target.rest_s = b.rest;
    rows.push({
      name: it.name.slice(0, 120), group: String.fromCharCode(65 + bi), target,
      notes: [ii === 0 ? b.how : '', it.reps == null && !b.work ? it.dose : '', it.cue].filter(Boolean).join(' · ').slice(0, 1000),
    });
  }));
  if (s.cooldown.length) rows.push({ name: `Cooldown ${Math.round(sum(s.cooldown) / 60)} min`, group: null, notes: s.cooldown.map((w) => w.name).join(' · ').slice(0, 1000), target: { duration_s: sum(s.cooldown) } });
  return rows;
}

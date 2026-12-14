// The training aims of the generator: the first choice a coach makes ("what is this session for?").
// Each aim gives the main part its blocks (form, goal, focus, sets) for personal, duo or group training, and a time
// split. HYROX is an aim too: it runs on its own session types (hyrox.ts) inside the same generator screen.
// The coach can still change every block afterwards; the aim is a starting point, not a lock.
import type { BlockOptions, Mode } from './generator.ts';

export type Aim = 'muscle' | 'fatloss' | 'fitness' | 'strength' | 'conditioning' | 'hyrox' | 'performance';

export const AIMS: { k: Aim; n: string; d: string }[] = [
  { k: 'muscle', n: 'Muscle building', d: 'Sets of 8 to 15 reps close to failure, enough volume per muscle, controlled tempo.' },
  { k: 'fatloss', n: 'Fat loss', d: 'Full-body circuits with short rest: a lot of work in the time, strength kept in.' },
  { k: 'fitness', n: 'General fitness', d: 'Strength, conditioning and mobility in one balanced session.' },
  { k: 'strength', n: 'Strength', d: 'Heavy compound lifts, few reps, long rest.' },
  { k: 'conditioning', n: 'Conditioning', d: 'Intervals and EMOMs that push heart and lungs.' },
  { k: 'hyrox', n: 'HYROX', d: 'Running combined with the eight race stations, with substitutes for any material.' },
  { k: 'performance', n: 'Sports performance', d: 'Power, speed and agility for players and athletes.' },
];
export const AIM_NAME = Object.fromEntries(AIMS.map((a) => [a.k, a.n])) as Record<Aim, string>;
export const isAim = (x: unknown): x is Aim => AIMS.some((a) => a.k === x);

type B = BlockOptions;
const set = (form: B['form'], goal: B['goal'], focus: B['focus'], rounds: number, count: number): B => ({ form, goal, focus, rounds, count });

/** The main part per aim and kind of training. Group sessions use stations; duo sessions partner work. */
export function aimBlocks(aim: Exclude<Aim, 'hyrox'>, mode: Mode): BlockOptions[] {
  const g = mode === 'group', d = mode === 'duo';
  switch (aim) {
    case 'strength':
      return g ? [set('circuit', 'kracht', 'full', 3, 0), set('klassikaal', 'kracht', 'core', 2, 3)]
        : [set(d ? 'partner' : 'klassikaal', 'kracht', 'lower', 4, 2), set(d ? 'partner' : 'klassikaal', 'kracht', 'upper', 4, 2)];
    case 'muscle':
      return g ? [set('circuit', 'uithouding', 'full', 3, 0), set('tabata', 'uithouding', 'armen', 1, 2)]
        : [set(d ? 'partner' : 'klassikaal', 'kracht', 'full', 3, 4), set('klassikaal', 'uithouding', 'upper', 3, 3)];
    case 'fatloss':
      return g ? [set('circuit', 'uithouding', 'full', 3, 0), set('tabata', 'cardio', 'full', 2, 2)]
        : [set(d ? 'partner' : 'circuit', 'uithouding', 'full', 3, 5), set(d ? 'amrap' : 'emom', 'cardio', 'full', d ? 10 : 2, 4)];
    case 'conditioning':
      return g ? [set('tabata', 'cardio', 'full', 2, 2), set('circuit', 'cardio', 'full', 2, 0)]
        : [set('emom', 'cardio', 'full', 3, 3), set(d ? 'partner' : 'tabata', 'cardio', 'full', 2, 2)];
    case 'performance':
      return g ? [set('circuit', 'power', 'full', 3, 0), set('circuit', 'snelheid', 'legs', 2, 0)]
        : [set(d ? 'partner' : 'klassikaal', 'power', 'full', 3, 3), set('klassikaal', 'snelheid', 'legs', 3, 3)];
    case 'fitness':
    default:
      return g ? [set('circuit', 'uithouding', 'full', 3, 0), set('klassikaal', 'mobiliteit', 'full', 1, 4)]
        : [set(d ? 'partner' : 'klassikaal', 'kracht', 'full', 3, 3), set(d ? 'amrap' : 'emom', 'cardio', 'full', d ? 8 : 2, 3), set('klassikaal', 'mobiliteit', 'full', 1, 3)];
  }
}

/** Minutes for warm-up, main part and cool-down. Strength and HYROX get a longer warm-up; every aim keeps time to stretch. */
export function aimTimes(aim: Aim, mode: Mode): { warmup: number; core: number; cooldown: number } {
  const core = mode === 'group' ? 35 : 40;
  if (aim === 'strength' || aim === 'hyrox' || aim === 'performance') return { warmup: 12, core, cooldown: 8 };
  if (aim === 'fitness') return { warmup: 10, core, cooldown: 10 };
  return { warmup: 10, core, cooldown: 8 };
}

// Where somebody trains and what is there: which exercises can be done, and what the program generator may use.
import type { Gear } from './strength-plan.ts';

export type PlaceGear = 'gym' | 'barbell' | 'dumbbells' | 'kettlebell' | 'bands' | 'pull_up_bar' | 'bench' | 'box' | 'medicine_ball' | 'trx' | 'fitball';
/** What each one covers, in the keys of the exercise library (materials.ts). */
const COVERS: Record<Exclude<PlaceGear, 'gym'>, string[]> = {
  barbell: ['lh', 'rack', 'ez', 'plates'], dumbbells: ['db'], kettlebell: ['kb'], bands: ['el', 'loop'], pull_up_bar: ['rekstok'], bench: ['hbank', 'bank', 'pbank'],
  box: ['box', 'kast', 'bank'], medicine_ball: ['mb', 'slam', 'wb'], trx: ['trx', 'ringen'], fitball: ['fitbal'],
};
const ALWAYS = ['matten', 'valmat', 'ander'];   // a mat or something small: no reason to take another exercise

/** Whether an exercise can be done with this material. Every item it needs has to be there; "a|b" means one of the two. */
export function doable(needs: string[], gear: string[]): boolean {
  if (gear.includes('gym')) return true;
  const have = new Set([...ALWAYS, ...gear.flatMap((g) => COVERS[g as 'box'] ?? [])]);
  return needs.every((n) => n.split('|').some((x) => have.has(x)));
}
/** What the program generator can use of a place. */
export const generatorGear = (gear: string[]): Gear[] => (gear.includes('gym') ? ['gym'] : (['barbell', 'dumbbells', 'kettlebell', 'bands', 'pull_up_bar', 'bench', 'box', 'medicine_ball', 'trx', 'fitball'] as const).filter((g) => gear.includes(g)));

/** A whole gym, in the keys and numbers of the single workout generator. */
export const GYM_MATS: Record<string, number> = { matten: 1, db: 2, kb: 1, lh: 1, plates: 4, rack: 1, hbank: 1, rekstok: 1, kabel: 1, beenpers: 1, beenm: 1, rugm: 1, bovm: 1, roei: 1, fiets: 1, loopband: 1, box: 1, mb: 1, el: 1, loop: 1, trx: 1, slee: 1 };
const MATS: Record<Exclude<PlaceGear, 'gym'>, Record<string, number>> = {
  barbell: { lh: 1, plates: 4, rack: 1 }, dumbbells: { db: 2 }, kettlebell: { kb: 1 }, bands: { el: 1, loop: 1 }, pull_up_bar: { rekstok: 1 }, bench: { hbank: 1, bank: 1 }, box: { box: 1 }, medicine_ball: { mb: 1 }, trx: { trx: 1 }, fitball: { fitbal: 1 },
};
/** The material of a place for one single workout; a mat is always there. */
export const placeMats = (gear: string[]): Record<string, number> => (gear.includes('gym') ? { ...GYM_MATS } : Object.assign({ matten: 1 }, ...gear.map((g) => MATS[g as 'box'] ?? {})));

export type Stall = { rpe: number | null };
/** What to try when a lift has not moved for weeks. How hard the workouts felt decides. */
export const stallTip = (s: Stall): string => (s.rpe != null && s.rpe >= 8.5 ? 'The workouts feel very hard. Take one lighter week with about 10% less weight, and build up again from there.'
  : s.rpe != null && s.rpe <= 6.5 ? 'The workouts still feel easy. Take the smallest step heavier next time, even if it costs a rep.'
    : 'Keep the weight and do one rep more per set. When all sets work, go heavier. Still nothing after two weeks? Do another version of this exercise for four weeks.');

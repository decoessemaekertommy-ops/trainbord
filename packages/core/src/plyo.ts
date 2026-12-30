// Jumps in a gym program. They build up like the weights do: first learn to land, then jump high, far and sideways, and only
// then straight up again from the floor. Few repetitions with a full rest, because a tired jump is a slow jump.
// The limits (landings in a workout, 48 hours in between, repetitions, rest) are the usual ones from strength and conditioning.
export type Stage = 1 | 2 | 3;
export type Way = 'up' | 'far' | 'side' | 'quick';
type Ex = [name: string, gear: string, load: string, level: 1 | 2 | 3, note?: string];
type Jump = { e: Ex; stage: Stage; way: Way; reps: [number, number]; rest: number; land?: number };   // land: landings per repetition

const PB = 'Per been.', PK = 'Per kant.', J = 'kej';
const LAND = 'Land zacht en blijf 2 seconden stil staan, met je knieën boven je tenen.', FULL = 'Spring telkens zo hoog of zo ver als je kan en neem je tijd tussen de sprongen. Stop de reeks als de sprong of de landing minder wordt.', SPRING = 'Zo kort mogelijk op de grond, met stevige enkels.';
export const JUMP_LIST: Jump[] = [
  { e: ['Squat jump met stille landing', '', J, 1, LAND], stage: 1, way: 'up', reps: [4, 5], rest: 60 },
  { e: ['Broad jump met stille landing', '', J, 1, LAND], stage: 1, way: 'far', reps: [4, 5], rest: 60 },
  { e: ['Skater jump met stille landing', '', J, 1, `${PK} ${LAND}`], stage: 1, way: 'side', reps: [4, 5], rest: 60, land: 2 },
  { e: ['Pogo jumps', '', J, 1, SPRING], stage: 1, way: 'quick', reps: [10, 15], rest: 60 },
  { e: ['Box jumps', 'g', J, 1, `${FULL} Stap van de box af.`], stage: 2, way: 'up', reps: [4, 6], rest: 90 },
  { e: ['Squat jumps', '', J, 1, FULL], stage: 2, way: 'up', reps: [4, 6], rest: 90 },
  { e: ['Broad jumps', '', J, 1, FULL], stage: 2, way: 'far', reps: [4, 6], rest: 90 },
  { e: ['Skater jumps', '', J, 1, `${PK} ${FULL}`], stage: 2, way: 'side', reps: [4, 6], rest: 90, land: 2 },
  { e: ['Split jump', '', J, 2, `${PB} ${FULL}`], stage: 2, way: 'up', reps: [3, 5], rest: 90, land: 2 },
  { e: ['Depth jumps', 'g', J, 3, 'Stap van een lage box van 30 cm, en spring meteen zo hoog mogelijk. Zo kort mogelijk op de grond. Zak je diep door je knieën, neem dan een lagere box.'], stage: 3, way: 'quick', reps: [3, 4], rest: 180, land: 2 },
  { e: ['Tuck jump', '', J, 2, FULL], stage: 3, way: 'up', reps: [4, 5], rest: 120 },
  { e: ['Bounds', '', J, 2, `${PB} ${FULL}`], stage: 3, way: 'far', reps: [4, 5], rest: 120, land: 2 },
  { e: ['Hinkelsprongen op één been', '', J, 3, `${PB} ${FULL}`], stage: 3, way: 'side', reps: [3, 4], rest: 120, land: 2 },
];
const BY = new Map(JUMP_LIST.map((j) => [j.e[0], j]));
export const jumpOf = (name: string) => BY.get(name) ?? null;
/** A jump in any program, also the ones that are written by hand: more repetitions is not better there. */
export const isJump = (name: string) => BY.has(name) || /\b(jumps?|bounds?|hops?)\b|sprong/i.test(name) && !/jump rope|jumping|touw|zonder sprong|burpee/i.test(name);

/** The most landings in one workout, per level: beginner, intermediate, advanced. */
export const MOST_LANDINGS = { 1: 80, 2: 100, 3: 120 } as const;
export const landings = (rows: { exercise_name: string; sets: number | null; reps_max: number | null }[]) => rows.reduce((a, r) => { const j = jumpOf(r.exercise_name); return a + (j ? (r.sets ?? 0) * (r.reps_max ?? 0) * (j.land ?? 1) : 0); }, 0);

/** How far somebody is: in the base only landing, then real jumps; the hardest ones only for who trains longer and after a block of real jumps. */
export function stageOf(level: 1 | 2 | 3, blocks: number, base: boolean): Stage {
  if (base) return 1;
  return Math.min(level === 1 ? 2 : 3, level === 3 ? 2 + blocks : level === 2 ? 1 + blocks : 2) as Stage;
}
/** The jumps to choose from, the ones that suit the goal first. Nothing of the right stage possible? Then one stage lower. */
export function jumpsFor(stage: Stage, ways: Way[], can: (e: Ex) => boolean): Ex[] {
  for (let s: number = stage; s >= 1; s--) {
    const l = JUMP_LIST.filter((j) => j.stage === s && ways.includes(j.way) && can(j.e)).sort((a, b) => ways.indexOf(a.way) - ways.indexOf(b.way));
    if (l.length) return l.map((j) => j.e);
  }
  return [];
}
/** The days with jumps: at most three a week and never two days in a row, on a leg day where there is one. */
export function jumpDays(days: number[], legs: boolean[]): Set<number> {
  const apart = (a: number, b: number) => { const x = Math.abs(a - b); return Math.min(x, 7 - x); }, on: number[] = [];
  for (const i of days.map((_, k) => k).sort((a, b) => Number(legs[b]) - Number(legs[a]) || a - b)) if (on.length < 3 && on.every((k) => apart(days[k], days[i]) >= 2)) on.push(i);
  return new Set(on);
}

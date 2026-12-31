// Sprints in a gym program. Speed only grows with fresh legs: short distances, all-out, with a full rest (about a minute for every
// ten metres) and 48 hours before the next one. First smooth running that builds up to about 80%, then short accelerations, then
// top speed. The metres per workout stay low, because the hamstrings have to get used to it.
import type { Stage } from './plyo.ts';
type Ex = [name: string, gear: string, load: string, level: 1 | 2 | 3, note?: string];
export type Room = 20 | 40 | 60;   // metres in a straight line, room to slow down included
export const ROOMS: Room[] = [20, 40, 60];
type Kind = 'start' | 'top';
export type Sprint = { e: Ex; stage: Stage; kind: Kind; metres: number; room: Room; sets: [number, number]; rest: number };

const J = 'kej', ALL = 'Loop zo snel als je kan en rust volledig uit tussen de sprints. Stop de reeks zodra je trager wordt.', CALM = 'Versnel rustig tot ongeveer 80 %. Loop rechtop, met ontspannen schouders, en loop rustig uit.';
const LOW = 'Duw krachtig weg en kom geleidelijk rechtop.';
export const SPRINT_LIST: Sprint[] = [
  { e: ['Versnellingsloop 10 m', '', J, 1, CALM], stage: 1, kind: 'start', metres: 10, room: 20, sets: [3, 5], rest: 60 },
  { e: ['Versnellingsloop 20 m', '', J, 1, CALM], stage: 1, kind: 'start', metres: 20, room: 40, sets: [3, 5], rest: 60 },
  { e: ['Versnellingsloop 40 m', '', J, 1, CALM], stage: 1, kind: 'top', metres: 40, room: 60, sets: [2, 4], rest: 90 },
  { e: ['Sprint 10 m', '', J, 1, `${LOW} ${ALL}`], stage: 2, kind: 'start', metres: 10, room: 20, sets: [3, 5], rest: 75 },
  { e: ['Sprint 20 m', '', J, 1, `${LOW} ${ALL}`], stage: 2, kind: 'start', metres: 20, room: 40, sets: [2, 4], rest: 120 },
  { e: ['Sprint 10 m uit driepuntsstart', '', J, 1, `${LOW} ${ALL}`], stage: 2, kind: 'start', metres: 10, room: 20, sets: [3, 4], rest: 75 },
  { e: ['Vliegende sprint 10 m', '', J, 1, `Neem 15 m aanloop en loop dan 10 m op topsnelheid. ${ALL}`], stage: 2, kind: 'top', metres: 25, room: 40, sets: [2, 4], rest: 150 },
  { e: ['Sprint 30 m', '', J, 1, ALL], stage: 2, kind: 'top', metres: 30, room: 60, sets: [2, 4], rest: 180 },
  { e: ['Weerstandssprint 15 m', '', J, 2, `Op een lichte heuvel, met een slee of met een elastiek. Zo licht dat je techniek goed blijft. ${ALL}`], stage: 3, kind: 'start', metres: 15, room: 40, sets: [3, 4], rest: 120 },
  { e: ['Sprint 10 m uit lig', '', J, 1, ALL], stage: 3, kind: 'start', metres: 10, room: 20, sets: [3, 4], rest: 75 },
  { e: ['Vliegende sprint 20 m', '', J, 2, `Neem 20 m aanloop en loop dan 20 m op topsnelheid. ${ALL}`], stage: 3, kind: 'top', metres: 40, room: 60, sets: [2, 4], rest: 240 },
  { e: ['Sprint 40 m', '', J, 2, ALL], stage: 3, kind: 'top', metres: 40, room: 60, sets: [2, 3], rest: 240 },
];
export const DRILLS: Ex[] = [['Versnellingsdrill tegen de muur', '', J, 1, 'Per been. Je lichaam in één schuine lijn, hoge knie.'], ['A-skips', '', J, 1, 'Per been. Op de voorvoet, hoge knie, armen actief mee.']];
const BY = new Map(SPRINT_LIST.map((s) => [s.e[0], s]));
export const sprintOf = (name: string) => BY.get(name) ?? null;
/** A sprint in any program: it needs its full rest, and more repetitions is not better. */
export const isSprint = (name: string) => BY.has(name) || /^(vliegende |weerstands)?sprint \d/i.test(name);

/** The most metres in one workout, run-ups included, per level: beginner, intermediate, advanced. */
export const MOST_METRES = { 1: 120, 2: 180, 3: 240 } as const;
export const metres = (rows: { exercise_name: string; sets: number | null }[]) => rows.reduce((a, r) => a + (r.sets ?? 0) * (sprintOf(r.exercise_name)?.metres ?? 0), 0);

/** The sprints of a day: accelerating or top speed, what fits the room. Too little room for top speed? Then other starts. */
export function sprintsFor(stage: Stage, kind: Kind, room: Room, turn: number, count: number, can: (e: Ex) => boolean): Ex[] {
  const of = (s: number, k: Kind) => SPRINT_LIST.filter((x) => x.stage === s && x.kind === k && x.room <= room && can(x.e));
  for (const k of kind === 'top' ? ['top', 'start'] as const : ['start'] as const) for (let s: number = stage; s >= (k === 'top' ? Math.min(stage, 2) : 1); s--) {
    let l = of(s, k);
    if (k === 'start' && s === 3) l = [...l, ...of(2, 'start')];   // the plain start always stays part of it
    if (s === 1) l = l.slice(-1);   // the longest one the room allows: smooth running needs a few metres
    if (l.length) return Array.from({ length: Math.min(count, l.length) }, (_, i) => l[(turn + i) % l.length].e);
  }
  return [];
}

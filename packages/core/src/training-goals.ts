// What somebody wants from a personal, duo or group training, and the blocks that go with it. The coach chooses a goal
// (and for a group how it trains together); the number of exercises, the rounds and the work and rest come from the
// minutes, so an exercise never lasts longer than a minute just to fill the time. Everything can still be changed per block.
import { BLOCK_GAP, type BlockOptions, type Focus, type Goal, type Level, type Mode, type Options, blockSeconds } from './generator.ts';

export type Want = 'sterker' | 'spier' | 'afvallen' | 'conditie' | 'billen' | 'boven' | 'core' | 'houding' | 'explosief' | 'senior';
export type Shape = 'mix' | 'stations' | 'samen' | 'duo' | 'teams';
type Info = { n: string; d: string; group?: false };
export const WANTS: Record<Want, Info> = {
  sterker: { n: 'Get stronger', d: 'Big lifts with enough rest, then a short block for endurance.' }, spier: { n: 'Build muscle', d: 'Sets of 10 to 12 with short rest: big lifts first, then smaller muscles.', group: false },
  afvallen: { n: 'Lose weight and get fitter', d: 'Strength for the whole body, then conditioning.' }, conditie: { n: 'Better conditioning', d: 'Intervals and rounds that raise the heart rate.' },
  billen: { n: 'Belly, glutes and legs', d: 'The lower body and the core.' }, boven: { n: 'Upper body', d: 'Chest, back, shoulders and arms.' }, core: { n: 'Strong core', d: 'Belly, back and sides, with a few big exercises.' },
  houding: { n: 'Back and posture', d: 'Upper back, back of the body and core.' }, explosief: { n: 'Explosive and fast', d: 'Short and fast with a lot of rest, for athletes.' }, senior: { n: 'Fit and in balance', d: 'Strength and balance without jumping, also for people over 55.' },
};
export const SHAPES: Record<Shape, Info> = {
  mix: { n: 'Varied', d: 'Stations first, then in pairs, and a team challenge at the end.' }, stations: { n: 'Stations', d: 'Small groups move from station to station, with little material per exercise.' },
  samen: { n: 'All together', d: 'Everybody does the same at the same time. Works without material.' }, duo: { n: 'In pairs', d: 'One works, the other rests and encourages.' }, teams: { n: 'In teams', d: 'Stations first, then teams against each other.' },
};

type Part = Pick<BlockOptions, 'form' | 'goal' | 'focus' | 'focuses' | 'goals' | 'reps' | 'teams'> & { share: number; rest?: number; most?: number };   // most: exercises at most
const two = (f: Focus, ...more: Focus[]) => ({ focus: f, ...(more.length ? { focuses: more } : {}) });
const lift = (share: number, focus: Focus, reps?: number, rest?: number, most = 6): Part => ({ form: 'klassikaal', goal: 'kracht', focus, share, reps, rest, most });

/** Personal and duo: strength in sets, the rest in turns when there are two. */
function parts(w: Want, duo: boolean, L: 0 | 1 | 2): Part[] {
  const turn = duo ? 'partner' as const : 'circuit' as const, u = 'uithouding' as const;
  switch (w) {
    case 'sterker': return [lift(0.7, 'full', undefined, [90, 120, 135][L], 5), { form: 'emom', goal: u, focus: 'full', share: 0.3 }];
    case 'spier': return [lift(0.6, 'full', [12, 10, 10][L], 75, 5), lift(0.4, 'upper', 12, 50, 4)];
    case 'afvallen': return [lift(0.55, 'full', 12, 60, 5), { form: duo ? 'partner' : 'hiit', goal: 'cardio', focus: 'full', share: 0.45 }];
    case 'conditie': return [{ form: turn, goal: 'cardio', focus: 'full', share: 0.55 }, { form: 'amrap', goal: u, focus: 'full', share: 0.45 }];
    case 'billen': return [lift(0.55, 'legs', [12, 10, 10][L], 75, 5), { form: turn, goal: u, ...two('core', 'legs'), share: 0.45 }];
    case 'boven': return [lift(0.6, 'upper', [12, 10, 8][L], 75, 5), { form: turn, goal: u, ...two('armen', 'core'), share: 0.4 }];
    case 'core': return [lift(0.45, 'full', 10, 75, 4), { form: turn, goal: u, focus: 'core', share: 0.55 }];
    case 'houding': return [lift(0.55, 'rug', 12, 60, 4), { form: turn, goal: u, ...two('post', 'core', 'rug'), share: 0.45 }];
    case 'explosief': return [{ form: turn, goal: 'power', goals: ['snelheid'], focus: 'full', share: 0.45 }, lift(0.55, 'lower', [8, 6, 5][L], [90, 120, 135][L], 4)];
    case 'senior': return [lift(0.5, 'full', 10, 75, 5), { form: turn, goal: 'balans', focus: 'full', share: 0.5 }];
  }
}
/** A group: two kinds of work for each goal, and the shape decides how the group does them. */
const GROUP: Record<Want, [first: Omit<Part, 'form' | 'share'>, second: Omit<Part, 'form' | 'share'>]> = {
  sterker: [{ goal: 'kracht', focus: 'full' }, { goal: 'uithouding', focus: 'full' }], spier: [{ goal: 'kracht', focus: 'full' }, { goal: 'uithouding', focus: 'upper' }],
  afvallen: [{ goal: 'uithouding', focus: 'full' }, { goal: 'cardio', focus: 'full' }], conditie: [{ goal: 'cardio', goals: ['uithouding'], focus: 'full' }, { goal: 'cardio', focus: 'full' }],
  billen: [{ goal: 'uithouding', ...two('legs', 'core') }, { goal: 'uithouding', ...two('core', 'legs') }], boven: [{ goal: 'uithouding', ...two('upper', 'core') }, { goal: 'uithouding', ...two('armen', 'upper') }],
  core: [{ goal: 'uithouding', ...two('core', 'full') }, { goal: 'uithouding', focus: 'core' }], houding: [{ goal: 'uithouding', ...two('rug', 'post', 'core') }, { goal: 'uithouding', ...two('post', 'core') }],
  explosief: [{ goal: 'power', focus: 'full' }, { goal: 'snelheid', goals: ['power'], focus: 'full' }], senior: [{ goal: 'uithouding', focus: 'full' }, { goal: 'balans', focus: 'full' }],
};
function groupParts(w: Want, s: Shape, minutes: number, L: 0 | 1 | 2): Part[] {
  const [a, b] = GROUP[w], calm = w === 'senior', team: Part = { ...b, form: 'amrap', teams: true, share: 0.22, most: 4, ...(w === 'explosief' ? {} : { reps: [8, 10, 12][L] }) };   // short turns, so the others do not wait long
  if (minutes < 18) return [s === 'samen' ? { ...a, form: 'klassikaal', share: 1 } : s === 'duo' ? { ...a, form: 'partner', share: 1 } : { ...a, form: 'circuit', share: 1 }];
  switch (s) {
    case 'stations': return [{ ...a, form: 'circuit', share: 0.55 }, { ...b, form: 'circuit', share: 0.45 }];
    // together: a strength part becomes endurance, because nobody has a rack of their own
    case 'samen': return [{ ...a, goal: a.goal === 'kracht' ? 'uithouding' : a.goal, form: 'klassikaal', share: 0.55 }, calm || w === 'explosief' ? { ...b, form: 'klassikaal', share: 0.45 } : { ...b, form: minutes >= 26 ? 'tabata' : 'klassikaal', share: 0.45 }];
    case 'duo': return [{ ...a, form: 'partner', share: 0.55 }, { ...b, form: 'partner', share: 0.45 }];
    case 'teams': return [{ ...a, form: 'circuit', share: 0.6 }, { ...team, share: 0.4 }];
    case 'mix': return minutes < 30 || calm ? [{ ...a, form: 'circuit', share: 0.6 }, { ...b, form: calm ? 'klassikaal' : 'partner', share: 0.4 }] : [{ ...a, form: 'circuit', share: 0.5 }, { ...b, form: 'partner', share: 0.28 }, team];
  }
}

/** Seconds of work and rest per exercise, by level (choice): short enough to keep the quality. */
const WR: Record<Goal, [number, number][]> = {
  kracht: [[35, 45], [40, 45], [40, 50]], uithouding: [[30, 30], [40, 25], [45, 20]], cardio: [[30, 30], [40, 20], [45, 20]], power: [[20, 45], [20, 40], [25, 45]], snelheid: [[15, 45], [20, 45], [20, 40]],
  balans: [[40, 20], [40, 20], [45, 15]], coord: [[30, 30], [35, 25], [40, 20]], mobiliteit: [[40, 15], [45, 15], [45, 15]],
};
const range = (a: number, b: number, step = 1) => Array.from({ length: Math.max(1, Math.floor((b - a) / step) + 1) }, (_, i) => a + i * step);

/** The block that comes closest to its share of the time. */
function fill(p: Part, seconds: number, o: Pick<Options, 'level' | 'mode' | 'people'>): BlockOptions {
  const { share: _, rest: R, most = 8, ...base } = p, L = ({ beginner: 0, gemengd: 1, gevorderd: 2 } as const)[o.level]; void _;
  let best: BlockOptions = { ...base, rounds: 1, count: 1 }, low = Infinity;
  const look = (x: BlockOptions, odd: number) => { const c = Math.abs(blockSeconds({ ...x, work: x.work ?? 0, rest: x.rest ?? 0 }, o.level) - seconds) + odd; if (c < low) { low = c; best = x; } };
  if (p.form === 'klassikaal' && p.goal === 'kracht') {
    for (const count of range(2, most)) for (const rounds of [2, 3, 4]) for (const rest of range(R! - 15, R! + 15, 5)) look({ ...base, count, rounds, rest, work: 0 }, Math.abs(rounds - 3) * 60 + Math.abs(rest - R!) * 1.5 + (count < 3 ? 60 : 0));
    return best;
  }
  const min = Math.max(1, Math.round(seconds / 60));
  if (p.form === 'emom') { for (const count of [3, 4, 5]) for (const rounds of range(2, 6)) look({ ...base, count, rounds }, 0); return best; }
  if (p.form === 'amrap' || p.form === 'piramide') return { ...base, rounds: Math.min(15, min), count: Math.min(most, min >= 10 ? 5 : 4) };
  if (p.form === 'tabata') return { ...base, rounds: Math.max(1, Math.round((seconds + 60) / 300)), count: 2 };
  const [work, rest] = WR[p.goal][L], walk = p.form === 'circuit' && o.mode === 'group' ? 20 : p.form === 'partner' ? 10 : 15, n = o.people, span = p.form === 'partner' && p.goal !== 'power' && p.goal !== 'snelheid' ? 10 : 5;
  const least = p.form === 'circuit' && o.mode === 'group' ? Math.max(4, Math.min(12, Math.ceil(n / (n > 20 ? 3 : 2)))) : 4, top = p.form === 'circuit' && o.mode === 'group' ? Math.max(least, Math.min(12, least + 3)) : p.form === 'partner' ? 6 : most, even = p.form === 'circuit' && o.mode === 'group';
  // in pairs the partner's turn is the rest
  const base2 = p.form === 'partner' && p.goal !== 'power' && p.goal !== 'snelheid' ? 15 : rest;
  for (const count of range(least, top)) for (const rounds of range(1, 5)) for (const w of range(Math.max(15, work - span), work + 5, 5)) for (const r of range(Math.max(walk, base2 - 10), Math.max(walk, base2) + 10, 5))
    look({ ...base, count, rounds, work: w, rest: r }, Math.abs(w - work) * 3 + Math.abs(r - Math.max(walk, base2)) * 1.5 + (rounds === 1 ? 90 : 0) + (rounds > 4 ? 40 : 0) + (count - least) * 4 + (even && n % count ? 25 : 0));
  return best;
}

/** The blocks for a goal, filling the main part. */
export function blocksFor(goal: Want, shape: Shape, o: Pick<Options, 'level' | 'mode' | 'people' | 'core' | 'finisher' | 'boxing'>): { blocks: BlockOptions[]; talk: number } {
  const group = o.mode === 'group', L = ({ beginner: 0, gemengd: 1, gevorderd: 2 } as const)[o.level];
  const taken = (o.finisher?.minutes ? o.finisher.minutes + 1 : 0) + (o.boxing?.minutes ? o.boxing.minutes + BLOCK_GAP / 60 : 0), minutes = Math.max(5, o.core - taken);
  const list = group ? groupParts(goal, shape, minutes, L) : minutes < 14 ? parts(goal, o.mode === 'duo', L).slice(0, 1).map((p) => ({ ...p, share: 1 })) : parts(goal, o.mode === 'duo', L);
  const talk = group && list.some((p) => p.form === 'circuit' || p.teams) && minutes >= 15 ? 120 : 0;
  let left = minutes * 60 - talk - (list.length - 1) * BLOCK_GAP, shares = list.reduce((a, p) => a + p.share, 0);
  // what one block leaves goes to the next; blocks that only come in whole minutes go first
  const out = new Map<Part, BlockOptions>(), stiff = (p: Part) => (p.form === 'tabata' ? 0 : p.form === 'emom' ? 1 : p.form === 'amrap' ? 2 : 3);
  for (const p of [...list].sort((a, b) => stiff(a) - stiff(b))) { const b = fill(p, (left * p.share) / shares, o); out.set(p, b); left -= blockSeconds({ ...b, work: b.work ?? 0, rest: b.rest ?? 0 }, o.level); shares -= p.share; }
  return { blocks: list.map((p) => out.get(p)!), talk };
}
export const wantsFor = (mode: Mode) => (Object.keys(WANTS) as Want[]).filter((w) => mode !== 'group' || WANTS[w].group !== false);
/** The options with the blocks of their goal; without a goal the coach's own blocks stay. */
export function withGoal(o: Options): Options {
  if (!o.want || !WANTS[o.want.goal as Want]) return { ...o, want: undefined, talk: undefined };
  const shape = (SHAPES[o.want.shape as Shape] ? o.want.shape : 'mix') as Shape, { blocks, talk } = blocksFor(o.want.goal as Want, shape, o);
  return { ...o, blocks, talk: talk || undefined };
}

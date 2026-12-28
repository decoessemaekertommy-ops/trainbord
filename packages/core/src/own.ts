// "Build your own workout": the coach's own blocks and exercises. Same data as the first Trainbord app
// (table own_workouts, field data), so workouts saved there open here too. Turned into a session for the timer, save and plan.

import type { Block, Item, Session } from './generator.ts';

export type OwnForm = 'sets' | 'circuit' | 'duo' | 'stations';
export type OwnItem = { n: string; reps?: string; note?: string };
export type OwnBlock = { v: OwnForm; r: number; w: number; rest: number; rr: number; items: OwnItem[] };
export type OwnType = 'pt' | 'duo' | 'groep';
export type Own = { type: OwnType; title: string; wu: number; cd: number; blocks: OwnBlock[] };

export const OWN_TYPES: Record<OwnType, { n: string; forms: OwnForm[] }> = {
  pt: { n: 'Personal training', forms: ['sets', 'circuit'] },
  duo: { n: 'Duo training', forms: ['duo', 'sets', 'circuit'] },
  groep: { n: 'Group', forms: ['circuit', 'stations'] },
};
export const OWN_FORMS: Record<OwnForm, { n: string; d: string; fields: [keyof OwnBlock, string, number, number, number][] }> = {
  sets: { n: 'Sets × reps', d: 'All sets of one exercise, with rest between the sets.', fields: [['r', 'Sets', 1, 10, 1], ['w', 'Time per set (s)', 10, 300, 5], ['rest', 'Rest between sets (s)', 0, 600, 15]] },
  circuit: { n: 'Circuit on time', d: 'All exercises one after the other on time, then again for the rounds.', fields: [['r', 'Rounds', 1, 10, 1], ['w', 'Work (s)', 10, 300, 5], ['rest', 'Rest between exercises (s)', 0, 120, 5], ['rr', 'Rest between rounds (s)', 0, 600, 15]] },
  duo: { n: 'Duo: taking turns', d: 'Partner A works while B rests or holds a position, then switch.', fields: [['r', 'Rounds', 1, 10, 1], ['w', 'Work per turn (s)', 10, 300, 5], ['rest', 'Switch (s)', 0, 120, 5], ['rr', 'Rest between rounds (s)', 0, 600, 15]] },
  stations: { n: 'Stations', d: 'Everyone starts at a different station and moves on after each round.', fields: [['r', 'Rounds (times moving on)', 1, 30, 1], ['w', 'Work per station (s)', 10, 600, 5], ['rest', 'Moving on (s)', 5, 120, 5]] },
};
export const newBlock = (v: OwnForm): OwnBlock => ({ v, r: 3, w: v === 'sets' ? 45 : 40, rest: v === 'sets' ? 90 : 20, rr: 60, items: [] });
export const newOwn = (type: OwnType = 'pt'): Own => ({ type, title: '', wu: 5, cd: 5, blocks: [newBlock(OWN_TYPES[type].forms[0])] });
export const OWN_GAP = 60;   // a short break between blocks

/** Seconds of one block, the same way the timer runs it. */
export function ownSeconds(b: OwnBlock): number {
  const n = b.items.length;
  if (!n) return 0;
  if (b.v === 'sets') return n * b.r * b.w + (n * b.r - 1) * b.rest;
  if (b.v === 'duo') return b.r * (2 * n * b.w + (2 * n - 1) * b.rest) + (b.r - 1) * b.rr;
  if (b.v === 'stations') return b.r * b.w + (b.r - 1) * b.rest;
  return b.r * (n * b.w + (n - 1) * b.rest) + (b.r - 1) * b.rr;
}
export function ownTotal(o: Own): number {
  const used = o.blocks.filter((b) => b.items.length);
  return (o.wu + o.cd) * 60 + used.reduce((a, b) => a + ownSeconds(b), 0) + Math.max(0, used.length - 1) * OWN_GAP;
}

/** The own workout as a session: what the session view, timer, save and plan understand. */
export function ownSession(o: Own, people: number): Session {
  const blank = (): Item => ({ name: '', cue: '', easier: '', harder: '', dose: '', reps: null, perSide: false, cal: false, slot: 'own', use: [] });
  const blocks: Block[] = o.blocks.filter((b) => b.items.length).map((b, bi) => {
    const items = b.items.map((it): Item => {
      const reps = Number(it.reps?.match(/^\d+/)?.[0]) || null;
      return { ...blank(), name: it.n, cue: it.note ?? '', reps, dose: b.v === 'sets' ? `${b.r} × ${it.reps || `${b.w} s`}` : it.reps || `${b.w} s` };
    });
    const how = b.v === 'sets' ? `${b.r} sets per oefening · ${b.rest} s rust` : b.v === 'stations' ? `${b.r} rondes van ${b.w} s · ${b.rest} s doorschuiven`
      : b.v === 'duo' ? `In duo's om de beurt · ${b.w} s per beurt · ${b.r} rondes` : `${b.r} rondes · ${b.w} s werken / ${b.rest} s rust`;
    return {
      form: b.v === 'duo' ? 'partner' : 'circuit', goal: 'uithouding', focus: 'full', rounds: b.r, count: items.length, work: b.w, rest: b.rest, items, loose: false,
      seconds: ownSeconds(b), how, title: `Blok ${String.fromCharCode(65 + bi)} · ${{ sets: 'Sets', circuit: 'Circuit', duo: 'Duo', stations: 'Stations' }[b.v]}`,
      gap: OWN_GAP, roundRest: b.rr, setsFirst: b.v === 'sets', stations: b.v === 'stations',
    };
  });
  const core = blocks.reduce((a, b) => a + b.seconds, 0) + Math.max(0, blocks.length - 1) * OWN_GAP;
  const warmup = o.wu ? [{ name: 'Opwarming', cue: 'Rustig opbouwen: mobiliseren, activeren en een paar lichte herhalingen van de eerste oefeningen.', seconds: o.wu * 60 }] : [];
  const cooldown = o.cd ? [{ name: 'Cooldown en stretchen', cue: 'Rustig uitbollen en de gewerkte spieren 30 s per kant stretchen.', seconds: o.cd * 60 }] : [];
  return {
    title: o.title.trim() || 'Eigen training', kind: 'hybrid', warmup, blocks, cooldown, coreSeconds: core,
    seconds: (o.wu + o.cd) * 60 + core, materials: [], warnings: people ? [] : [],
  };
}

// "Build your own class": blocks (tracks, combinations or rounds) with timed parts, for spinning, Swiss Jump, boxing or any other
// class. Kept in own_workouts with kind 'les'; turned into a session for the timer, planning and saving.
import { type Seg, boxing, spinTrack, swissjump } from './classes.ts';
import type { Block, Item, Level, Session } from './generator.ts';

export type ClassKind = 'spinning' | 'swissjump' | 'boxing' | 'other';
export type ClassPart = { n: string; s: number; q: string; rest?: boolean; pos?: Seg['pos']; rpm?: string; res?: number; rpe?: number };
export type ClassBlock = { t: string; r: number; items: ClassPart[] };
export type OwnClass = { type: 'les'; kind: ClassKind; title: string; wu: number; cd: number; blocks: ClassBlock[] };
export const CLASS_KINDS: [ClassKind, string][] = [['spinning', 'Spinning'], ['swissjump', 'Swiss Jump'], ['boxing', 'Boxing'], ['other', 'Another class']];
export const PART_SECONDS = [5, 1800] as const;

export const newPart = (k: ClassKind): ClassPart => (k === 'spinning' ? { n: '', s: 60, q: '', pos: 'zittend', rpm: '80–90', res: 5, rpe: 6 } : { n: '', s: k === 'boxing' ? 120 : 40, q: '' });
export const restPart = (k: ClassKind): ClassPart => (k === 'spinning' ? { n: 'Herstel', s: 60, q: '', rest: true, pos: 'zittend', rpm: '80', res: 2, rpe: 3 } : { n: 'Rust', s: k === 'boxing' ? 60 : 20, q: '', rest: true });
export const newClass = (kind: ClassKind = 'spinning'): OwnClass => ({ type: 'les', kind, title: '', wu: 8, cd: 7, blocks: [{ t: '', r: 1, items: [] }] });

export const blockSeconds = (b: ClassBlock) => b.r * b.items.reduce((a, x) => a + x.s, 0);
export const classSeconds = (c: OwnClass) => (c.wu + c.cd) * 60 + c.blocks.reduce((a, b) => a + blockSeconds(b), 0);

/** A ready-made block, to add and change. `which`: the track, for spinning. */
export function readyBlock(kind: ClassKind, level: Level, seed: number, which = 'flat'): ClassBlock | null {
  if (kind === 'other') return null;
  if (kind === 'spinning') { const t = spinTrack(which, level); return { t: t.n, r: 1, items: t.s.map((x) => ({ n: x.n, s: x.sec, q: x.q, pos: x.pos, rpm: x.rpm, res: x.res, rpe: x.rpe, ...(x.rest ? { rest: true } : {}) })) }; }
  const o = { level, warmup: 0, core: 12, cooldown: 0, people: 1 };
  const b = kind === 'boxing' ? boxing({ ...o, type: 'bag' }, seed).blocks[0] : swissjump({ ...o, type: 'cardio' }, seed).blocks[0];
  const items = b.items.flatMap((it): ClassPart[] => {
    const rest = it.slot === 'rest', p: ClassPart = { n: it.name.replace(/^Ronde \d+: /, ''), s: it.est ?? b.work, q: it.cue, ...(rest ? { rest: true } : {}) };
    return b.rest ? [p, { ...restPart(kind), s: b.rest }] : [p];
  });
  return { t: kind === 'boxing' ? 'Rondes' : 'Combinatie', r: Math.max(1, b.rounds), items };
}

export function classSession(c: OwnClass, people: number): Session {
  const blocks = c.blocks.filter((b) => b.items.some((x) => x.n.trim())).map((b, i): Block => {
    const parts = b.items.filter((x) => x.n.trim());
    const items = Array.from({ length: b.r }, (_, r) => parts.map((x): Item => ({
      name: x.n.trim(), cue: x.q, easier: '', harder: '', reps: null, perSide: false, cal: false, use: [], est: x.s, ...(x.rpe ? { rpe: x.rpe } : {}), slot: x.rest ? 'rest' : 'seg',
      dose: c.kind === 'spinning' && x.rpm ? `${x.pos} · ${x.rpm} rpm · weerstand ${x.res}/10 · RPE ${x.rpe}` : `${x.s} s`, ...(b.r > 1 ? { round: r + 1 } : {}),
    }))).flat();
    const seconds = items.reduce((a, x) => a + x.est!, 0);
    return { form: 'segments', goal: 'cardio', focus: 'full', rounds: 1, count: items.length, work: 0, rest: 0, loose: false, gap: 0, items, seconds,
      title: b.t.trim() || `Blok ${String.fromCharCode(65 + i)}`, how: `${b.r > 1 ? `${b.r} rondes · ` : ''}${Math.max(1, Math.round(seconds / 60))} min` };
  });
  const core = blocks.reduce((a, b) => a + b.seconds, 0);
  return {
    title: c.title.trim() || 'Eigen groepsles', kind: 'conditioning', blocks, coreSeconds: core, seconds: (c.wu + c.cd) * 60 + core, materials: [], warnings: people ? [] : [],
    warmup: c.wu ? [{ name: 'Opwarming', cue: 'Rustig opbouwen: mobiliseren, activeren en een paar lichte herhalingen van de eerste oefeningen.', seconds: c.wu * 60 }] : [],
    cooldown: c.cd ? [{ name: 'Cooldown en stretchen', cue: 'Rustig uitbollen en de gewerkte spieren 30 s per kant stretchen.', seconds: c.cd * 60 }] : [],
  };
}
/** Data from the database, made safe to work with. */
export function readClass(d: unknown): OwnClass | null {
  const x = d as OwnClass | null;
  if (!x || x.type !== 'les' || !Array.isArray(x.blocks)) return null;
  return { ...newClass(CLASS_KINDS.some(([k]) => k === x.kind) ? x.kind : 'other'), title: String(x.title ?? ''), wu: Number(x.wu) || 0, cd: Number(x.cd) || 0,
    blocks: x.blocks.map((b) => ({ t: String(b.t ?? ''), r: Math.min(20, Math.max(1, Number(b.r) || 1)), items: (Array.isArray(b.items) ? b.items : []).map((p) => ({ ...p, n: String(p.n ?? ''), q: String(p.q ?? ''), s: Math.min(PART_SECONDS[1], Math.max(PART_SECONDS[0], Number(p.s) || 60)) })) })) };
}

// The workout generator: personal, duo and group training from goal, focus, space, material, level, injuries and time.
// Pure functions: the exercise data comes in (apps/web/public/generator.json), a seed makes every result reproducible.
//
// How it chooses, compared with the first generator:
// - by movement pattern (squat, hinge, push, pull, core, ...) in a fixed rotation, so a full-body block is always
//   balanced and the same muscles never follow each other;
// - with a score instead of pure chance: hand-picked exercises and compound lifts first, exercises from recent
//   sessions and near-duplicates last, so sessions vary without strange picks;
// - doses per goal and level (reps, "per side", calories on cardio machines) and timing that fills the chosen minutes.


// ── data ────────────────────────────────────────────────────────────────────────────────────────────────
/** An exercise. m: material groups, each "a|b" = a or b; f: space flags (r run, m move, o outside, w wall);
 *  x: injuries it loads (k knee, e ankle, s shoulder, p wrist, r lower back, j jumps); g: goal tags; mu: muscles (first = main). */
export type GenExercise = {
  n: string; c?: string; m: string[]; f?: string; e?: string; h?: string; q?: string; x?: string; lvl?: string;
  mu: string[]; mu2?: string[]; fo?: string; g?: string; mc?: number; own?: number;
};
export type GenWarm = { n: string; f?: string; q?: string; x?: string; ph?: string; z?: string; m?: string; duo?: boolean };
export type GenData = {
  ex: GenExercise[]; stretch: GenExercise[]; warmup: GenWarm[]; games: { n: string; m?: string; q?: string; x?: string }[]; cooldown: { n: string; q: string }[];
  machines: string[]; cardioMachines: string[];
};

// ── options ─────────────────────────────────────────────────────────────────────────────────────────────
export type Mode = 'pt' | 'duo' | 'group';
export type Space = 'turnzaal' | 'buiten' | 'fitness' | 'klein';
export type Level = 'beginner' | 'gemengd' | 'gevorderd';
export type Goal = 'kracht' | 'uithouding' | 'cardio' | 'power' | 'snelheid' | 'mobiliteit' | 'balans' | 'coord';
export type Focus = 'full' | 'upper' | 'lower' | 'core' | 'push' | 'pull' | 'legs' | 'armen' | 'rug' | 'post';
export type Form = 'klassikaal' | 'circuit' | 'tabata' | 'emom' | 'amrap' | 'partner' | 'piramide' | 'fortime' | 'segments';   // segments: timed parts in a fixed order (spinning)   // fortime: Hyrox, distances and reps against the clock
export type BlockOptions = { form: Form; goal: Goal; focus: Focus; rounds: number; count: number };
export type Options = {
  mode: Mode; people: number; warmup: number; core: number; cooldown: number;   // minutes
  space: Space; level: Level; mats: Record<string, number>; injuries: string; blocks: BlockOptions[];
  recent?: string[];   // exercise names of recent sessions: they come back less often
};

export const SPACES: Record<Space, { lv: number; wall: boolean }> = {
  turnzaal: { lv: 2, wall: true }, buiten: { lv: 2, wall: false }, fitness: { lv: 1, wall: true }, klein: { lv: 0, wall: true },
};
/** t: goal tag in the data; w: share of work in a work + rest interval; reps by level; rest between strength sets. */
export const GOALS: Record<Goal, { t: string; w: number; reps: [number, number, number] }> = {
  kracht: { t: 'k', w: 0.5, reps: [10, 8, 6] },
  uithouding: { t: 'u', w: 0.67, reps: [12, 15, 18] },
  cardio: { t: 'c', w: 0.7, reps: [15, 20, 25] },
  power: { t: 'p', w: 0.35, reps: [5, 6, 6] },
  snelheid: { t: 's', w: 0.35, reps: [4, 5, 6] },
  mobiliteit: { t: 'm', w: 0.75, reps: [6, 8, 10] },
  balans: { t: 'b', w: 0.65, reps: [8, 10, 12] },
  coord: { t: 'o', w: 0.55, reps: [6, 8, 10] },
};
const STRENGTH_REST: [number, number, number] = [90, 105, 120];
export const LADDER: Record<Level, number[]> = { beginner: [2, 4, 6, 4, 2], gemengd: [2, 4, 6, 8, 6, 4, 2], gevorderd: [2, 4, 6, 8, 10, 8, 6, 4, 2] };
export const ROUND_REST = 60, BLOCK_GAP = 120;

// ── movement patterns ───────────────────────────────────────────────────────────────────────────────────
const UNI = /single|one.?leg|one.?arm|één|eenbenig|enkelbenig|split|lunge|uitval|step.?up|pistol|bulgarian|curtsy|curtsey|alternat|wisselend|per kant|side plank|zijplank|side bridge|skater/i;
const HINGE = /deadlift|rdl|good morning|swing|hip thrust|bridge|brug|hyperextension|back extension|pull.?through|hip raise/i;
const STATIC = /stretch|hold|houden|plank|wall sit|hollow|isometr|dead hang/i;
const CARDIO_MOVE = /jack|climber|knee|knie|skip|hop|touwtje|rope|shuffle|sprint|run|loop/i;
const main = (e: GenExercise) => e.mu[0] ?? '';
const uni = (e: GenExercise) => UNI.test(e.n);
type Slot = (e: GenExercise) => boolean;
const SLOT: Record<string, Slot> = {
  squat: (e) => main(e) === 'quads' && !uni(e),
  lunge: (e) => ['quads', 'glutes'].includes(main(e)) && uni(e),
  hinge: (e) => ['hamstrings', 'glutes', 'lowerback'].includes(main(e)) && (HINGE.test(e.n) || e.fo === 'pull'),
  hpush: (e) => main(e) === 'chest',
  vpush: (e) => main(e) === 'shoulders',
  pull: (e) => ['back', 'traps'].includes(main(e)),
  core: (e) => ['abs', 'obliques', 'lowerback'].includes(main(e)) || e.c === 'romp',
  cardio: (e) => e.c === 'cardio' || e.mu.includes('cardio') || (e.g ?? '').includes('c'),
  power: (e) => (e.g ?? '').includes('p'),
};
for (const m of ['biceps', 'triceps', 'forearms', 'glutes', 'calves', 'adductors', 'abductors', 'hamstrings', 'quads', 'abs', 'obliques', 'lowerback', 'traps', 'back', 'chest', 'shoulders'])
  SLOT[m] ??= (e) => main(e) === m;
SLOT.glutes = (e) => main(e) === 'glutes';

/** The rotation of patterns per focus; muscles a focus allows at all. */
export const FOCUS: Record<Focus, { slots: string[]; muscles?: string[] }> = {
  full: { slots: ['squat', 'hpush', 'hinge', 'pull', 'core', 'lunge', 'vpush', 'cardio'] },
  upper: { slots: ['hpush', 'pull', 'vpush', 'pull', 'triceps', 'biceps'], muscles: ['chest', 'back', 'traps', 'shoulders', 'triceps', 'biceps', 'forearms'] },
  lower: { slots: ['squat', 'hinge', 'lunge', 'glutes', 'calves', 'hamstrings'], muscles: ['quads', 'hamstrings', 'glutes', 'calves', 'adductors', 'abductors'] },
  core: { slots: ['abs', 'obliques', 'lowerback', 'abs'], muscles: ['abs', 'obliques', 'lowerback'] },
  push: { slots: ['hpush', 'vpush', 'triceps', 'hpush'], muscles: ['chest', 'shoulders', 'triceps'] },
  pull: { slots: ['pull', 'biceps', 'traps', 'pull'], muscles: ['back', 'traps', 'biceps'] },
  legs: { slots: ['glutes', 'squat', 'lunge', 'hinge', 'abductors'], muscles: ['quads', 'hamstrings', 'glutes', 'calves', 'adductors', 'abductors'] },
  armen: { slots: ['biceps', 'triceps', 'forearms', 'biceps', 'triceps'], muscles: ['biceps', 'triceps', 'forearms'] },
  rug: { slots: ['pull', 'traps', 'lowerback', 'pull'], muscles: ['back', 'traps', 'lowerback'] },
  post: { slots: ['hinge', 'glutes', 'lowerback', 'hamstrings'], muscles: ['hamstrings', 'glutes', 'lowerback'] },
};
/** For goals where the pattern matters less than the kind of effort, a rotation of its own. */
/** The staples a coach would expect, in Dutch and English names; and technical lifts that need coaching first. */
const STAPLE = /^(back |front |goblet |box )?squat|^squats?\b|goblet|deadlift|roemeense|romanian|rdl|hip thrust|glute bridge|kettlebell swing|^swings?\b|bench press|dumbbell press|push-?ups?|opdrukken|rows?\b|roeien|inverted row|pull-?ups?|chin-?ups?|optrekken|lat pulldown|shoulder press|overhead press|military press|schouderdrukken|lunges?\b|uitvalspas|split squat|bulgarian|step-?ups?|dips?\b|plank|dead bug|farmer|face pull|biceps curl|hammer curl|triceps|calf raise|kuitheffen/i;
const TECHNICAL = /gironda|sternum|snatch|clean|jerk|bradford|zercher|jefferson|guillotine|pin press|board press|been over|omgekeerde band|muscle.?up|kipping|turkish|windmill|sots|overhead squat|good morning/i;
const HANG = /pull-?up|chin-?up|optrekken|muscle-?up|hanging|hangend|dead hang|toes to bar/i;
const MAIN_SLOTS = new Set(['squat', 'hpush', 'hinge', 'pull', 'vpush', 'lunge']);
const GOAL_SLOTS: Partial<Record<Goal, string[]>> = {
  cardio: ['cardio', 'squat', 'core', 'cardio', 'lunge', 'hpush'],
  power: ['power', 'squat', 'power', 'hpush', 'power', 'hinge'],
  snelheid: ['cardio', 'power', 'lunge', 'cardio'],
};

// ── result ──────────────────────────────────────────────────────────────────────────────────────────────
export type Item = {
  name: string; cue: string; easier: string; harder: string;
  dose: string; reps: number | null; perSide: boolean; cal: boolean;
  slot: string; use: string[];   // which slot it fills (for swapping) and the material it uses
  est?: number; restAfter?: number;   // fortime: estimated seconds, and a timed rest after it
  round?: number;   // which round it belongs to, when rounds differ (Hyrox)
  rpe?: number;   // intensity of a timed part, for the profile (spinning)
};
export type Block = {
  form: Form; goal: Goal; focus: Focus; rounds: number; count: number;
  work: number; rest: number;   // seconds per interval (timed forms) or rest between sets (strength)
  items: Item[]; seconds: number; how: string; loose: boolean;   // loose: not everything matched, a nearby exercise was used
  hyrox?: { type: string; meters?: number; share?: number };   // what a Hyrox block needs to add or remove rounds
  title?: string; gap?: number; roundRest?: number;   // own heading; pause before the block (default BLOCK_GAP); rest between rounds (default ROUND_REST)
  setsFirst?: boolean;   // all sets of one exercise before the next (timed sets)
  stations?: boolean;    // everyone works at their own station at the same time, then moves on
};
export type Step = { name: string; cue: string; seconds: number; game?: boolean };
export type Session = {
  title: string; kind?: 'strength' | 'conditioning' | 'hybrid' | 'mobility'; warmup: Step[]; blocks: Block[]; cooldown: Step[];
  seconds: number; coreSeconds: number; materials: { key: string; count: number }[]; warnings: string[];
  prep?: string[];   // what to prepare before the session
};

// ── helpers ─────────────────────────────────────────────────────────────────────────────────────────────
export function rng(seed: number) {   // mulberry32
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const r5 = (x: number) => Math.round(x / 5) * 5;
const lvIndex = (l: Level) => ({ beginner: 0, gemengd: 1, gevorderd: 2 })[l];
// machines (one per station is enough) and cardio machines (dosed in calories), from the data
let MACH = new Set<string>(), CARDIO = new Set<string>();
const useData = (d: GenData) => { MACH = new Set(d.machines); CARDIO = new Set(d.cardioMachines); };
const isMachine = (k: string) => MACH.has(k);
const isCardioMachine = (k: string) => CARDIO.has(k);
/** The family of a movement (all deadlifts, all rows, ...), else the first two words: one of a kind per session. */
const FAMILY = /deadlift|squat|lunge|uitvalspas|bench press|floor press|push-?up|opdrukken|row|roeien|pull-?up|chin-?up|pulldown|shoulder press|overhead press|curl|triceps|dip|plank|bridge|hip thrust|swing|jack|burpee|climber|crunch|sit-?up|raise|heffen|fly|flyes|step-?up|carry|jump|sprong/i;
const SAME: Record<string, string> = { roeien: 'row', opdrukken: 'pushup', uitvalspas: 'lunge', sprong: 'jump', heffen: 'raise', flyes: 'fly', chinup: 'pullup' };
const root = (n: string) => n.match(FAMILY)?.[0].toLowerCase().replace(/[^a-z]/g, '').replace(/^(.*)$/, (f) => SAME[f] ?? f)
  ?? n.toLowerCase().replace(/[^a-zà-ÿ ]/g, ' ').split(/\s+/).filter(Boolean).slice(0, 2).join(' ');
const hits = (x: string | undefined, inj: string) => !!x && [...x].some((c) => inj.includes(c));
export const stations = (people: number) => (people <= 3 ? 5 : Math.min(10, Math.max(4, Math.ceil(people / 2))));

/** How many of each material one exercise needs in this form. */
function need(form: Form, people: number, count: number) {
  if (form === 'circuit') return Math.ceil(people / Math.min(count, people));
  if (form === 'partner') return Math.ceil(people / 2);
  return people;
}
/** Which material an exercise would use (one per group), or null when it cannot be done here. */
function usable(e: GenExercise, o: Options, left: Record<string, number>, n: number, circuit: boolean): string[] | null {
  const sp = SPACES[o.space];
  const f = e.f ?? '';
  if (f.includes('r') && sp.lv < 2) return null;
  if (f.includes('m') && sp.lv < 1) return null;
  if (f.includes('o') && o.space !== 'buiten') return null;
  if (f.includes('w') && !sp.wall) return null;
  // hanging needs something to hang from, even when the data forgot to say so
  const m = HANG.test(e.n) && !e.m.some((g) => /rekstok|ringen|trx|rack|wandrek|klim/.test(g)) ? [...e.m, 'rekstok|ringen|trx|wandrek'] : e.m;
  const use: string[] = [];
  for (const grp of m) {
    const alts = grp.split('|').filter((a) => (left[a] ?? 0) >= (isMachine(a) && circuit ? 1 : n));
    if (!alts.length) return null;
    use.push(alts.sort((a, b) => (left[b] ?? 0) - (left[a] ?? 0))[0]);
  }
  return use;
}

// ── choosing exercises ──────────────────────────────────────────────────────────────────────────────────
type Ctx = { o: Options; b: BlockOptions; rand: () => number; used: Set<string>; roots: Map<string, number>; recent: Set<string>; left: Record<string, number> };

function candidates(ctx: Ctx, pool: GenExercise[], repsForm: boolean) {
  const { o, b } = ctx, inj = o.injuries;
  const n = need(b.form, o.people, b.count);
  const out: { e: GenExercise; use: string[] }[] = [];
  for (const e of pool) {
    if (ctx.used.has(e.n) || hits(e.x, inj)) continue;
    if (e.lvl === 'expert' && o.level !== 'gevorderd') continue;
    if (repsForm && (STATIC.test(e.n) || e.fo === 'static' || (e.f ?? '').includes('r'))) continue;
    if (b.goal !== 'mobiliteit' && (e.g ?? '') === 'm') continue;   // pure mobility only in a mobility block
    const use = usable(e, o, ctx.left, n, b.form === 'circuit');
    if (use) out.push({ e, use });
  }
  return out;
}
function score(ctx: Ctx, e: GenExercise, use: string[]) {
  const { b, o } = ctx;
  let s = ctx.rand() * 1.2;
  if (e.own) s += 1.4;                                   // hand-picked, Dutch, with cues and variations
  if (e.lvl) s += 0.2;
  if (e.mc && b.goal === 'kracht') s += 0.6;             // compound lifts for strength
  if ((e.g ?? '').includes(GOALS[b.goal].t)) s += 0.8;
  if (use.length) s += 0.4;                              // use the material that is there
  if (e.lvl === 'intermediate' && o.level === 'beginner') s -= 0.8;
  if (/\(|\bsmith\b|leverage|machine|board|decline|brede greep|smalle greep|reverse grip|zittend.*toestel/i.test(e.n)) s -= 0.6;   // odd variants last
  if (e.n.length > 32) s -= 0.4;
  if (STAPLE.test(e.n)) s += 1.2;
  if (TECHNICAL.test(e.n) && !(o.level === 'gevorderd' && b.goal === 'power')) s -= 1.8;                         // the long names are the niche variants
  if (b.goal === 'kracht' && /[cp]/.test(e.g ?? '') && !(e.g ?? '').includes('k')) s -= 0.8;
  if (ctx.recent.has(e.n)) s -= 1.6;
  s -= 1.2 * (ctx.roots.get(root(e.n)) ?? 0);            // no three kinds of push-up in one session
  return s;
}
function pick(ctx: Ctx, slot: string, pool: GenExercise[], repsForm: boolean): { e: GenExercise; use: string[]; loose: boolean } | null {
  const all = candidates(ctx, pool, repsForm);
  if (!all.length) return null;
  const { b } = ctx, gt = GOALS[b.goal].t, foc = FOCUS[b.focus];
  // strength without weights: bodyweight strength counts, jumping and cardio do not
  const goalOk = (e: GenExercise) => (e.g ?? '').includes(gt) || (b.goal === 'kracht' && (e.g ?? '').includes('u') && !/[cp]/.test(e.g ?? ''));
  // the big patterns of a strength block want a compound lift (a press, not a fly)
  const compound = (e: GenExercise) => b.goal !== 'kracht' || !MAIN_SLOTS.has(slot) || !!e.mc;
  const inFocus = (e: GenExercise) => !foc.muscles || foc.muscles.includes(main(e)) || (b.focus === 'post' && HINGE.test(e.n));
  const fits = SLOT[slot] ?? (() => true);
  const tiers = [
    all.filter((c) => fits(c.e) && inFocus(c.e) && goalOk(c.e) && compound(c.e)),
    all.filter((c) => fits(c.e) && inFocus(c.e) && goalOk(c.e)),
    all.filter((c) => fits(c.e) && inFocus(c.e)),
    all.filter((c) => inFocus(c.e) && goalOk(c.e)),
    all.filter((c) => inFocus(c.e)),
    all,
  ];
  const t = tiers.findIndex((x) => x.length);
  const best = tiers[t].map((c) => ({ ...c, s: score(ctx, c.e, c.use) })).sort((x, y) => y.s - x.s)[0];
  return { e: best.e, use: best.use, loose: t >= 3 };
}

// ── doses and timing ────────────────────────────────────────────────────────────────────────────────────
function item(e: GenExercise, use: string[], slot: string, b: BlockOptions, o: Options, work: number): Item {
  const cal = use.some(isCardioMachine);
  const perSide = !cal && (UNI.test(e.n) || (b.goal === 'balans' && /been|leg/i.test(e.n)));
  let reps: number | null = null, dose: string;
  const repsForm = b.form === 'emom' || b.form === 'amrap' || (b.form === 'klassikaal' && b.goal === 'kracht');
  if (b.form === 'piramide') dose = LADDER[o.level].join('-') + (cal ? ' cal' : '');
  else if (b.form === 'tabata') dose = '20 s werken / 10 s rust';
  else if (repsForm) {
    reps = GOALS[b.goal].reps[lvIndex(o.level)];
    if ((b.goal === 'uithouding' || b.goal === 'cardio') && CARDIO_MOVE.test(e.n) && !cal) reps *= 2;
    dose = cal ? `${reps} cal` : `${b.form === 'klassikaal' ? `${b.rounds} × ` : ''}${reps}${perSide ? ' per kant' : ''}`;
  } else dose = `${work} s${perSide ? ' (wissel halverwege)' : ''}`;
  return { name: e.n, cue: e.q ?? '', easier: e.e ?? '', harder: e.h ?? '', dose, reps, perSide, cal, slot, use };
}

/** Seconds a block takes, given its work and rest. */
export function blockSeconds(b: Pick<Block, 'form' | 'goal' | 'rounds' | 'count' | 'work' | 'rest'>, level: Level): number {
  switch (b.form) {
    case 'tabata': return b.rounds * 240 + (b.rounds - 1) * ROUND_REST;
    case 'emom': return b.rounds * b.count * 60;
    case 'amrap': case 'piramide': return b.rounds * 60;   // rounds = minutes
    // no rest after the last exercise of a round: the round rest (or the end) comes instead
    case 'partner': return b.rounds * (b.count * 2 * b.work + (b.count * 2 - 1) * b.rest) + (b.rounds - 1) * ROUND_REST;
    default:
      if (b.form === 'klassikaal' && b.goal === 'kracht') {
        const set = GOALS.kracht.reps[lvIndex(level)] * 4 + 10;   // about 4 s a rep plus setting up
        return b.count * b.rounds * (set + b.rest) - b.rest;
      }
      return b.rounds * (b.count * b.work + (b.count - 1) * b.rest) + (b.rounds - 1) * ROUND_REST;
  }
}
const flexible = (b: BlockOptions) => (b.form === 'circuit' || b.form === 'partner' || b.form === 'klassikaal') && !(b.form === 'klassikaal' && b.goal === 'kracht');

/** Work and rest for the flexible blocks so the core takes the chosen minutes. */
function timing(o: Options, blocks: BlockOptions[]) {
  const target = o.core * 60, level = o.level;
  let units = 0, fixed = (blocks.length - 1) * BLOCK_GAP;
  for (const b of blocks) {
    // work + rest = L per exercise, minus the one rest per round that the round rest replaces
    if (flexible(b)) { units += b.rounds * (b.count * (b.form === 'partner' ? 2 : 1) - (1 - GOALS[b.goal].w)); fixed += (b.rounds - 1) * ROUND_REST; }
    else fixed += blockSeconds({ ...b, work: 0, rest: STRENGTH_REST[lvIndex(level)] }, level);
  }
  const L = units ? Math.max(30, Math.min(180, (target - fixed) / units)) : 60;
  // nothing flexible: stretch or shorten the rest between strength sets (60 to 180 s) so the core fits
  const strength = blocks.filter((b) => b.form === 'klassikaal' && b.goal === 'kracht');
  let rest = STRENGTH_REST[lvIndex(level)];
  if (!units && strength.length) {
    const gaps = strength.reduce((a, b) => a + b.count * b.rounds - 1, 0);
    rest = Math.max(60, Math.min(180, r5(rest + (target - fixed) / gaps)));
  }
  return blocks.map((b) => {
    if (!flexible(b)) return { work: b.form === 'tabata' ? 20 : 0, rest: b.form === 'klassikaal' ? rest : b.form === 'tabata' ? 10 : 0 };
    const w = GOALS[b.goal].w, work = Math.max(15, r5(L * w));
    return { work, rest: Math.max(b.form === 'circuit' ? 15 : 10, r5(L - work)) };
  });
}

function how(b: Block, o: Options): string {
  const n = o.people;
  switch (b.form) {
    case 'circuit': {
      if (n <= 2) return `${b.items.length} stations na elkaar · ${b.work} s werken / ${b.rest} s wisselen · ${b.rounds} ${b.rounds === 1 ? 'ronde' : 'rondes'}`;
      const g = Math.min(b.items.length, n), lo = Math.floor(n / g), hi = Math.ceil(n / g);
      return `${b.items.length} stations · ${g} groepjes van ${lo === hi ? lo : `${lo} à ${hi}`} · ${b.work} s werken / ${b.rest} s doorschuiven · ${b.rounds} ${b.rounds === 1 ? 'ronde' : 'rondes'}`;
    }
    case 'klassikaal':
      if (b.goal === 'kracht') return `${b.rounds} sets per oefening · ${b.rest} s rust tussen de sets · laat 2 herhalingen in reserve`;
      return `${n === 1 ? 'Oefeningen na elkaar' : 'Iedereen tegelijk dezelfde oefening'} · ${b.work} s werken / ${b.rest} s rust · ${b.rounds} ${b.rounds === 1 ? 'ronde' : 'rondes'}`;
    case 'partner': return `In duo's: de ene werkt ${b.work} s terwijl de andere rust, dan wisselen · ${b.rounds} ${b.rounds === 1 ? 'ronde' : 'rondes'}`;
    case 'tabata': return `${b.rounds} × tabata: 8 × 20 s werken / 10 s rust, de oefeningen wisselen af${b.rounds > 1 ? ' · 1 min rust tussen de tabata\'s' : ''}`;
    case 'emom': return `Elke minuut start je de volgende oefening; wie klaar is, rust tot de volgende minuut · ${b.rounds} ${b.rounds === 1 ? 'ronde' : 'rondes'}`;
    case 'amrap': return `${b.rounds} min: zoveel mogelijk rondes, iedereen op eigen tempo · tel je rondes`;
    case 'piramide': return `${b.rounds} min: herhalingen lopen op en weer af (${LADDER[o.level].join('-')}), oefeningen na elkaar`;
    case 'fortime': case 'segments': return b.how;
  }
}

// ── warm-up and cool-down ───────────────────────────────────────────────────────────────────────────────
const ZONES: Record<Focus, string> = { full: 'ulc', upper: 'u', push: 'u', pull: 'u', armen: 'u', rug: 'uc', lower: 'l', legs: 'l', post: 'lc', core: 'c' };

export function warmup(T: number, o: Options, data: GenData, rand: () => number, recent: Set<string>): Step[] {
  if (T <= 0) return [];
  const sp = SPACES[o.space], inj = o.injuries;
  const Z: Record<string, number> = { u: 0, l: 0, c: 0 };
  for (const b of o.blocks) for (const z of ZONES[b.focus]) Z[z]++;
  const zmax = Math.max(1, Z.u, Z.l, Z.c);
  const ok = (w: GenWarm) => !(w.duo && o.people < 2) && !(w.f === 'r' && sp.lv < 2) && !(w.f === 'm' && sp.lv < 1)
    && (!w.m || (o.mats[w.m] ?? 0) >= (w.duo ? Math.ceil(o.people / 2) : o.people)) && !hits(w.x, inj);
  const sc = (w: GenWarm) => rand() + (w.z ? 1.5 * (Z[w.z] ?? 0) / zmax : 0.6) + (w.m ? 0.4 : 0) - (recent.has(w.n) ? 0.9 : 0);
  const used = new Set<string>();
  const take = (list: GenWarm[], k: number) => {
    const out: GenWarm[] = [];
    for (const w of list.filter((x) => !used.has(x.n)).map((x) => ({ x, s: sc(x) })).sort((a, b) => b.s - a.s).map((x) => x.x)) {
      if (out.length >= k) break;
      if (w.m && out.some((y) => y.m === w.m)) continue;
      out.push(w); used.add(w.n);
    }
    return out;
  };
  const first = take(data.warmup.filter((w) => w.ph === 's' && ok(w)), 1)[0] ?? { n: 'Rustig wandelen en armen zwaaien', q: 'Rustig opbouwen' };
  const steps: Step[] = [{ name: first.n, cue: first.q ?? '', seconds: Math.min(T >= 480 ? 120 : 60, T) }];
  let rest = T - steps[0].seconds;
  let game: Step | null = null;
  if (sp.lv >= 1 && o.people >= 4 && rest >= 300) {
    const g = data.games.filter((x) => (!x.m || o.mats[x.m]) && !hits(x.x, inj)).map((x) => ({ x, s: rand() - (recent.has(x.n) ? 1 : 0) })).sort((a, b) => b.s - a.s)[0]?.x;
    const len = Math.min(420, Math.max(180, Math.round((T * 0.3) / 60) * 60), rest - 120);
    if (g && len >= 180) { game = { name: g.n, cue: g.q ?? '', seconds: len, game: true }; rest -= len; }
  }
  const cnt = Math.floor(rest / 60);
  const nm = Math.max(cnt >= 2 ? 1 : 0, Math.round(cnt * 0.35)), na = Math.max(cnt >= 3 ? 1 : 0, Math.round(cnt * 0.3)), np = Math.max(0, cnt - nm - na);
  for (const [ph, k] of [['m', nm], ['a', na], ['p', np]] as const) {
    let got = take(data.warmup.filter((w) => w.ph === ph && ok(w)), k);
    if (got.length < k) got = got.concat(take(data.warmup.filter((w) => w.ph !== 's' && ok(w)), k - got.length));
    for (const w of got) steps.push({ name: w.n, cue: w.q ?? '', seconds: 60 });
  }
  rest -= (steps.length - 1) * 60;
  if (game) { game.seconds += rest; steps.push(game); } else steps[0].seconds += rest;
  return steps;
}

export function cooldown(T: number, o: Options, data: GenData, rand: () => number): Step[] {
  if (T <= 0) return [];
  const sp = SPACES[o.space], end = T >= 120 ? 60 : 0;
  let rest = T - end;
  const steps: Step[] = [{ name: sp.lv >= 2 ? 'Uitlopen en wandelen' : 'Rustig wandelen ter plaatse', cue: sp.lv >= 2 ? 'Hartslag rustig laten zakken' : 'Diep in- en uitademen', seconds: Math.min(rest, T >= 300 ? 120 : 60) }];
  rest -= steps[0].seconds;
  // stretches for the muscles that worked, from the hand-picked list first
  const worked = new Set(o.blocks.flatMap((b) => FOCUS[b.focus].muscles ?? ['quads', 'hamstrings', 'glutes', 'chest', 'back', 'shoulders']));
  const extra = data.stretch.filter((s) => s.m.every((a) => (o.mats[a] ?? 0) >= o.people) && !hits(s.x, o.injuries))
    .map((s) => ({ s, k: rand() + (worked.has(main(s)) ? 1 : 0) })).sort((a, b) => b.k - a.k).map((x) => x.s);
  const cnt = Math.max(0, Math.floor(rest / 45)), own = Math.min(data.cooldown.length, Math.ceil(cnt * 0.6));
  const mine = data.cooldown.map((c) => ({ c, k: rand() })).sort((a, b) => a.k - b.k).slice(0, own).map((x) => x.c);
  for (const c of mine) steps.push({ name: c.n, cue: c.q, seconds: 45 });
  // no second stretch for a muscle already stretched (Quadricepsstretch and Quadricepsstretch in zijlig)
  const first = (n: string) => n.toLowerCase().split(/[\s(]/)[0];
  const have = new Set(mine.map((c) => first(c.n)));
  for (const s of extra) {
    if (steps.length - 1 >= cnt) break;
    if (have.has(first(s.n))) continue;
    have.add(first(s.n)); steps.push({ name: s.n, cue: s.q ?? '', seconds: 45 });
  }
  steps[0].seconds += rest - (steps.length - 1) * 45;
  if (end) steps.push({ name: 'Ademhaling en afsluiten', cue: '4 tellen in, 6 tellen uit. Kort terugblikken: wat ging goed?', seconds: end });
  return steps;
}

// ── the session ─────────────────────────────────────────────────────────────────────────────────────────
const GOAL_NL: Record<Goal, string> = { kracht: 'kracht', uithouding: 'spieruithouding', cardio: 'conditie', power: 'explosiviteit', snelheid: 'snelheid', mobiliteit: 'mobiliteit', balans: 'balans', coord: 'coördinatie' };

export function generate(o: Options, data: GenData, seed: number): Session {
  useData(data);
  const rand = rng(seed), recent = new Set(o.recent ?? []);
  const used = new Set<string>(), roots = new Map<string, number>();
  // the number of exercises per block: circuits pick their own count from the group size, tabata has one pair per tabata
  const plan = o.blocks.map((b) => ({ ...b, count: b.form === 'circuit' && !b.count ? stations(o.people) : b.form === 'tabata' ? b.rounds * Math.max(1, b.count || 2) : Math.max(1, b.count) }));
  const times = timing(o, plan);
  const warnings: string[] = [];
  const blocks: Block[] = plan.map((b, bi) => {
    const left = { ...o.mats };
    const ctx: Ctx = { o, b, rand, used, roots, recent, left };
    const repsForm = b.form === 'emom' || b.form === 'amrap' || b.form === 'piramide' || (b.form === 'klassikaal' && b.goal === 'kracht');
    const total = b.count;
    const rot = GOAL_SLOTS[b.goal] && b.focus === 'full' ? GOAL_SLOTS[b.goal]! : FOCUS[b.focus].slots;
    const pool = b.goal === 'mobiliteit' ? data.ex.concat(data.stretch) : data.ex;
    const items: Item[] = [];
    let loose = false;
    for (let k = 0; k < total; k++) {
      const slot = rot[(k + bi) % rot.length];
      const got = pick(ctx, slot, pool, repsForm);
      if (!got) break;
      loose ||= got.loose;
      used.add(got.e.n); roots.set(root(got.e.n), (roots.get(root(got.e.n)) ?? 0) + 1);
      if (b.form === 'circuit') for (const a of got.use) left[a] -= isMachine(a) ? 1 : need('circuit', o.people, total);
      items.push(item(got.e, got.use, slot, b, o, times[bi].work));
    }
    // strength: compound lifts first, then the rest in pattern order
    if (b.form === 'klassikaal' && b.goal === 'kracht') {
      const mc = (it: Item) => (data.ex.find((e) => e.n === it.name)?.mc ? 0 : 1);
      items.sort((x, y) => mc(x) - mc(y));
    }
    if (items.length < total) warnings.push(`Blok ${bi + 1}: maar ${items.length} van de ${total} oefeningen passen bij je materiaal, ruimte en blessures.`);
    const block: Block = { form: b.form, goal: b.goal, focus: b.focus, rounds: b.rounds, count: items.length, work: times[bi].work, rest: times[bi].rest, items, seconds: 0, how: '', loose };
    block.seconds = blockSeconds(block, o.level);
    block.how = how(block, o);
    return block;
  });
  const coreSeconds = blocks.reduce((a, b) => a + b.seconds, 0) + Math.max(0, blocks.length - 1) * BLOCK_GAP;
  if (Math.abs(coreSeconds - o.core * 60) >= 60) {
    const m = Math.round(coreSeconds / 60);
    warnings.push(`De kern duurt ${m} min in plaats van ${o.core} min. ${coreSeconds > o.core * 60 ? 'Haal een ronde of oefening weg' : 'Voeg een ronde of oefening toe'}, of pas de kern aan.`);
  }
  const wu = warmup(o.warmup * 60, o, data, rand, recent), cd = cooldown(o.cooldown * 60, o, data, rand);
  const goals = [...new Set(o.blocks.map((b) => b.goal))];
  const what = goals.length === 1 ? GOAL_NL[goals[0]] : goals.map((g) => GOAL_NL[g]).join(' en ');
  const title = o.mode === 'pt' ? `Personal training: ${what}` : o.mode === 'duo' ? `Duotraining: ${what}` : `Groepstraining voor ${o.people}: ${what}`;
  return {
    title, warmup: wu, blocks, cooldown: cd, coreSeconds,
    seconds: wu.reduce((a, s) => a + s.seconds, 0) + coreSeconds + cd.reduce((a, s) => a + s.seconds, 0),
    materials: materials(o, blocks), warnings,
  };
}

/** What to put out: per material the most needed at one time (all stations of a circuit at once). */
export function materials(o: Options, blocks: Block[]): { key: string; count: number }[] {
  const tot: Record<string, number> = {};
  for (const b of blocks) {
    const bt: Record<string, number> = {}, n = need(b.form, o.people, b.items.length);
    for (const it of b.items) for (const a of it.use) {
      const q = isMachine(a) && b.form === 'circuit' ? 1 : n;
      bt[a] = b.form === 'circuit' ? (bt[a] ?? 0) + q : Math.max(bt[a] ?? 0, q);
    }
    for (const a in bt) tot[a] = Math.max(tot[a] ?? 0, Math.min(bt[a], o.mats[a] ?? bt[a]));
  }
  return Object.entries(tot).map(([key, count]) => ({ key, count }));
}

/** Another exercise for one spot, for the same pattern; everything else stays. */
export function swap(s: Session, o: Options, data: GenData, bi: number, ii: number, seed: number): Session {
  useData(data);
  const b = s.blocks[bi], old = b.items[ii];
  const used = new Set(s.blocks.flatMap((x) => x.items.map((i) => i.name)));
  const roots = new Map<string, number>();
  for (const n of used) roots.set(root(n), (roots.get(root(n)) ?? 0) + 1);
  const left = { ...o.mats };
  if (b.form === 'circuit') for (const it of b.items) if (it !== old) for (const a of it.use) left[a] -= isMachine(a) ? 1 : need('circuit', o.people, b.items.length);
  const opts: BlockOptions = { form: b.form, goal: b.goal, focus: b.focus, rounds: b.rounds, count: b.items.length };
  const ctx: Ctx = { o, b: opts, rand: rng(seed), used, roots, recent: new Set([...(o.recent ?? []), old.name]), left };
  const repsForm = b.form === 'emom' || b.form === 'amrap' || b.form === 'piramide' || (b.form === 'klassikaal' && b.goal === 'kracht');
  const got = pick(ctx, old.slot, b.goal === 'mobiliteit' ? data.ex.concat(data.stretch) : data.ex, repsForm);
  if (!got) return s;
  const items = b.items.slice();
  items[ii] = item(got.e, got.use, old.slot, opts, o, b.work);
  const blocks = s.blocks.slice();
  blocks[bi] = { ...b, items };
  return { ...s, blocks, materials: materials(o, blocks) };
}

/** The exercise names of a session, to pass back as `recent` next time. */
export const names = (s: Session) => s.blocks.flatMap((b) => b.items.map((i) => i.name)).concat(s.warmup.map((w) => w.name));

// ── timer ───────────────────────────────────────────────────────────────────────────────────────────────
/** One step of the timer. seconds null: the athlete taps Done (a strength set). */
export type TimerStep = { part: string; name: string; detail: string; seconds: number | null; rest?: boolean; est?: number };   // est: expected seconds of a part without a clock

export function timeline(s: Session, o: Options): TimerStep[] {
  const out: TimerStep[] = [];
  for (const w of s.warmup) out.push({ part: 'Opwarming', name: w.name, detail: w.cue, seconds: w.seconds });
  s.blocks.forEach((b, bi) => {
    const part = b.title ?? `Blok ${bi + 1}`;
    const gap = b.gap ?? BLOCK_GAP;
    if (bi > 0 && gap) out.push({ part, name: gap >= 90 ? 'Pauze, drinken en klaarzetten' : 'Drinkpauze', detail: b.how, seconds: gap, rest: true });
    const line = (it: Item) => [it.dose, it.cue].filter(Boolean).join(' · ');
    if (b.form === 'klassikaal' && b.goal === 'kracht') {
      b.items.forEach((it, ii) => {
        for (let set = 1; set <= b.rounds; set++) {
          out.push({ part, name: it.name, detail: `Set ${set} van ${b.rounds} · ${it.reps}${it.perSide ? ' per kant' : ''} herhalingen${it.cue ? ' · ' + it.cue : ''}`, seconds: null });
          if (set < b.rounds || ii < b.items.length - 1) out.push({ part, name: 'Rust', detail: set < b.rounds ? `Volgende: set ${set + 1}` : `Volgende: ${b.items[ii + 1].name}`, seconds: b.rest, rest: true });
        }
      });
    } else if (b.stations) {
      for (let r = 1; r <= b.rounds; r++) {
        out.push({ part, name: 'Werken aan je station', detail: `Ronde ${r} van ${b.rounds} · ` + b.items.map((it, k) => `${k + 1}. ${it.dose ? it.dose + ' ' : ''}${it.name}`).join(' · '), seconds: b.work });
        if (r < b.rounds) out.push({ part, name: 'Doorschuiven', detail: 'Naar het volgende station', seconds: b.rest, rest: true });
      }
    } else if (b.setsFirst) {
      b.items.forEach((it, ii) => {
        for (let set = 1; set <= b.rounds; set++) {
          out.push({ part, name: it.name, detail: [`Set ${set} van ${b.rounds}`, it.dose, it.cue].filter(Boolean).join(' · '), seconds: b.work });
          if (set < b.rounds || ii < b.items.length - 1) out.push({ part, name: 'Rust', detail: set < b.rounds ? `Volgende: set ${set + 1}` : `Volgende: ${b.items[ii + 1].name}`, seconds: b.rest, rest: true });
        }
      });
    } else if (b.form === 'segments') {
      for (const it of b.items) out.push({ part: b.title ?? part, name: it.name, detail: [it.dose, it.cue].filter(Boolean).join(' · '), seconds: it.est ?? 60, rest: it.slot === 'rest' });
    } else if (b.form === 'fortime') {
      // against the clock: each part ends when it is done (the timer counts up), timed rests in between
      // items with their own round number are each done once; otherwise the whole list per round
      const each = b.items.some((it) => it.round) ? 1 : b.rounds;
      for (let r = 1; r <= each; r++) b.items.forEach((it) => {
        const label = it.round ? `${it.slot === 'hx:run' || !b.hyrox || b.hyrox.type !== 'simulation' ? 'Ronde' : 'Station'} ${it.round} van ${b.rounds}` : each > 1 ? `Ronde ${r} van ${each}` : '';
        out.push({ part, name: it.name, detail: [label, it.dose, it.cue].filter(Boolean).join(' · '), seconds: null, est: it.est });
        if (it.restAfter) out.push({ part, name: 'Rust', detail: 'Rustig wandelen, drinken', seconds: it.restAfter, rest: true });
      });
    } else if (b.form === 'amrap' || b.form === 'piramide') {
      out.push({ part, name: b.form === 'amrap' ? `AMRAP ${b.rounds} min` : `Piramide ${b.rounds} min`, detail: b.items.map((it) => `${it.dose} ${it.name}`).join(' · '), seconds: b.rounds * 60 });
    } else if (b.form === 'emom') {
      for (let r = 1; r <= b.rounds; r++) for (const it of b.items) out.push({ part, name: it.name, detail: `Ronde ${r} van ${b.rounds} · ${line(it)} · de rest van de minuut is rust`, seconds: 60 });
    } else if (b.form === 'tabata') {
      for (let t = 0; t < b.rounds; t++) {
        const per = Math.max(1, Math.round(b.items.length / b.rounds));
        const pair = b.items.slice(t * per, (t + 1) * per);
        const list = pair.length ? pair : b.items;
        for (let i = 0; i < 8; i++) {
          const it = list[i % list.length];
          out.push({ part, name: it.name, detail: `Tabata ${t + 1} · interval ${i + 1} van 8${it.cue ? ' · ' + it.cue : ''}`, seconds: 20 });
          out.push({ part, name: 'Rust', detail: i < 7 ? `Volgende: ${list[(i + 1) % list.length].name}` : '', seconds: 10, rest: true });
        }
        if (t < b.rounds - 1) out.push({ part, name: 'Rust', detail: 'Volgende tabata', seconds: ROUND_REST, rest: true });
      }
    } else {
      const sides = b.form === 'partner' ? 2 : 1;
      for (let r = 1; r <= b.rounds; r++) {
        b.items.forEach((it, ii) => {
          for (let p = 0; p < sides; p++) {
            out.push({ part, name: it.name, detail: `Ronde ${r} van ${b.rounds}${sides > 1 ? ` · ${p === 0 ? 'partner A werkt' : 'partner B werkt'}` : ''} · ${line(it)}`, seconds: b.work });
            const last = ii === b.items.length - 1 && p === sides - 1;
            if (!last || r < b.rounds) out.push({ part, name: b.form === 'circuit' && o.people > 1 && p === sides - 1 ? 'Doorschuiven' : 'Rust', detail: last ? `Volgende ronde: ${b.items[0].name}` : `Volgende: ${p === sides - 1 ? b.items[ii + 1].name : it.name}`, seconds: last ? (b.roundRest ?? ROUND_REST) : b.rest, rest: true });
          }
        });
      }
    }
  });
  for (const c of s.cooldown) out.push({ part: 'Cooldown', name: c.name, detail: c.cue, seconds: c.seconds });
  return out;
}

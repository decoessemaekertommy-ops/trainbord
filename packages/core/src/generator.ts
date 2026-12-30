// The workout generator: personal, duo and group training from goal, focus, space, material, level, injuries and time.
import { roundsBlock } from './box-rounds.ts';
import { MATERIALS } from './materials.ts';
// Pure functions: the exercise data comes in (apps/web/public/generator.json), a seed makes every result reproducible.
//
// How it chooses, compared with the first generator:
// - by movement pattern (squat, hinge, push, pull, core, ...) in a fixed rotation, so a full-body block is always
//   balanced and the same muscles never follow each other;
// - with a score instead of pure chance: hand-picked exercises and compound lifts first, exercises from recent
//   sessions and near-duplicates last, so sessions vary without strange picks;
// - doses per goal and level (reps, "per side", calories on cardio machines) and timing that fills the chosen minutes.
import { AIM_DRILLS, type Aim } from './corrective.ts';
import { AIM_STRETCH, MUSCLE_LABEL, WARM_PHASE, ZONE_LABEL, holdDose, moveDose, stretchMuscle } from './stretching.ts';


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
export type Form = 'klassikaal' | 'circuit' | 'tabata' | 'hiit' | 'emom' | 'amrap' | 'partner' | 'piramide' | 'fortime' | 'segments';   // segments: timed parts in a fixed order (spinning)   // fortime: Hyrox, distances and reps against the clock
// goals: more goals for the same block; the exercises take turns between them, the block's form and dose follow `goal`
export type BlockOptions = { form: Form; goal: Goal; goals?: Goal[]; focus: Focus; focuses?: Focus[]; rounds: number; count: number;
  /** set by the coach: seconds of work and rest per exercise (rest between sets for strength); the block then keeps its own length */
  work?: number; rest?: number;
  reps?: number;     // strength: other repetitions than the level gives (muscle growth, endurance)
  teams?: boolean };   // amrap in teams: one works at a time, the team counts its rounds
/** All goals of a block, the main one first, without doubles. */
export const goalsOf = (b: Pick<BlockOptions, 'goal' | 'goals'>): Goal[] => [...new Set([b.goal, ...(b.goals ?? [])])];
/** All focus areas of a block: the main one first, then the extra ones. */
export const focusesOf = (b: Pick<BlockOptions, 'focus' | 'focuses'>): Focus[] => [...new Set([b.focus, ...(b.focuses ?? [])])];
export type Options = {
  mode: Mode; people: number; warmup: number; core: number; cooldown: number;   // minutes
  aim?: string;   // e.g. "hyrox": extra stretches for the muscles that kind of training loads (stretching.ts)
  space: Space; level: Level; mats: Record<string, number>; injuries: string; blocks: BlockOptions[];
  recent?: string[];   // exercise names of recent sessions: they come back less often
  seen?: Record<string, number>;   // how often each exercise was given before: the ones that had fewer turns go first
  finisher?: Finisher;   // a short closer after the core; its minutes come out of the core
  boxing?: { minutes: number };   // a block of boxing rounds after the main blocks (pads; bags for a group); its minutes come out of the core
  aims?: Aim[];   // from the client's screening: mobility and activation that go first in the warm-up and cool-down
  want?: { goal: string; shape: string };   // the goal the blocks were made from (training-goals.ts)
  free?: boolean;   // the coach changed the blocks
  talk?: number;   // seconds to explain the stations, out of the core (group)
  must?: string[];   // material the coach wants used for sure: at least one exercise with it in the core
};
/** A short, hard closer for one thing, after the main work. */
export type FinFocus = 'core' | 'armen' | 'benen' | 'conditie' | 'explosief' | 'grip';
export type Finisher = { focus: FinFocus; minutes: number };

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
SLOT.grip = (e) => /farmer|carry|dragen|knijpen|pinch|dead hang|hangen aan|polsroller/i.test(e.n);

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
/** Only for the advanced level: these load a joint at its limit or need years of strength. Most have no level in the data. */
/** A pull-up or chin-up with the whole body weight: only for the advanced. With a band or with help is another matter. */
export const hardPull = (name: string) => /pull-?ups?\b|chin-?ups?\b|muscle-?up/i.test(name) && !/hulp|assist|elastiek|band|negatie/i.test(name);
const ADVANCED = /(press|pull-?ups?|pulldown)\b.*achter (de nek|het hoofd)|nek-press|één hand|archer|pistol|(dip|push-?up) met één arm|dips? aan (de ringen|een rechte)|klap-|(pull|chin|push)-?ups?.*gewicht|dips?\b.*gewicht|deficit|handstand push|(depth|drop) jump|power partials|landen op één been|jump squat.*langhalter|zijwaartse deadlift/i;
const NOT_BEGINNER = /plyo push|jump squat.*gewicht|plyo squat met|cossack.*gewicht/i;
const HANG = /pull-?up|chin-?up|optrekken|muscle-?up|hanging|hangend|dead hang|toes to bar/i;
const MAIN_SLOTS = new Set(['squat', 'hpush', 'hinge', 'pull', 'vpush', 'lunge']);
const GOAL_SLOTS: Partial<Record<Goal, string[]>> = {
  kracht: ['squat', 'hpush', 'hinge', 'pull', 'core', 'lunge', 'vpush', 'core'],   // no conditioning between the lifts
  cardio: ['cardio', 'squat', 'core', 'cardio', 'lunge', 'hpush'],
  power: ['power', 'squat', 'power', 'hpush', 'power', 'hinge'],
  snelheid: ['cardio', 'power', 'lunge', 'cardio'],
  balans: ['lunge', 'core', 'hinge', 'core', 'calves', 'vpush'],
};

// ── result ──────────────────────────────────────────────────────────────────────────────────────────────
export type Item = {
  name: string; cue: string; easier: string; harder: string;
  dose: string; reps: number | null; perSide: boolean; cal: boolean;
  slot: string; use: string[];   // which slot it fills (for swapping) and the material it uses
  goal?: Goal;   // in a block with several goals: the goal this exercise was picked for
  focus?: Focus; // in a block with several focus areas: the area this exercise was picked for
  est?: number; restAfter?: number;   // fortime: estimated seconds, and a timed rest after it
  round?: number;   // which round it belongs to, when rounds differ (Hyrox)
  meters?: number;   // a run: its distance (Hyrox)
  times?: { n: number; work: number; rest: number; sides?: boolean; easy?: string };   // a timed part that is repeated, with the rest in between; sides: left and right in turn
  open?: boolean;   // a part by distance: the timer counts up until Done
  pace?: number;   // seconds per km
  link?: boolean;   // a part that is an exercise, with its explanation
  rpe?: number;   // intensity of a timed part, for the profile (spinning)
  tried?: string[];   // what this place had before, so swapping keeps offering new ones
};
export type Block = {
  form: Form; goal: Goal; goals?: Goal[]; focus: Focus; focuses?: Focus[]; rounds: number; count: number;
  work: number; rest: number;   // seconds per interval (timed forms) or rest between sets (strength)
  items: Item[]; seconds: number; how: string; loose: boolean;   // loose: not everything matched, a nearby exercise was used
  hyrox?: { type: string; meters?: number; share?: number; pattern?: string; rest?: number };   // what a Hyrox block needs to add or remove rounds
  title?: string; gap?: number; roundRest?: number;   // own heading; pause before the block (default BLOCK_GAP); rest between rounds (default ROUND_REST)
  setsFirst?: boolean;   // all sets of one exercise before the next (timed sets)
  stations?: boolean;    // everyone works at their own station at the same time, then moves on
  finisher?: FinFocus;   // the closer at the end
  reps?: number; teams?: boolean;
  list?: boolean;   // only shows the exercises that another part uses: no time of its own
};
/** phase: when in the session and what for (Raise, Dynamic mobility, Static stretch…); muscle and dose: shown like an exercise. */
export type Step = { name: string; cue: string; seconds: number; game?: boolean; phase?: string; muscle?: string; dose?: string; aim?: Aim };
export type Session = {
  title: string; kind?: 'strength' | 'conditioning' | 'hybrid' | 'mobility' | 'run'; warmup: Step[]; blocks: Block[]; cooldown: Step[];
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

/** HIIT: work and rest per exercise by level (beginner, mixed, advanced), 1 minute between the rounds. */
export const HIIT_WR: [number, number][] = [[30, 30], [40, 20], [45, 15]];
/** How many of each material one exercise needs in this form. */
function need(form: Form, people: number, count: number) {
  if (form === 'circuit') return Math.ceil(people / Math.min(count, people));
  if (form === 'partner') return Math.ceil(people / 2);
  return people;
}
/** How many of one material a station needs. Most machines are shared by turns at a station,
 *  but a cardio machine is one person: two people at the treadmill station need two treadmills. */
const perStation = (a: string, circuit: boolean, n: number) => (circuit && isMachine(a) && !isCardioMachine(a) ? 1 : n);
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
    const alts = grp.split('|').filter((a) => (left[a] ?? 0) >= perStation(a, circuit, n));
    if (!alts.length) return null;
    // what the coach wants used goes first, then what there is most of
    const must = (a: string) => (o.must?.includes(a) ? 1 : 0);
    use.push(alts.sort((a, b) => must(b) - must(a) || (left[b] ?? 0) - (left[a] ?? 0))[0]);
  }
  return use;
}

// ── choosing exercises ──────────────────────────────────────────────────────────────────────────────────
type Ctx = { o: Options; b: BlockOptions; rand: () => number; used: Set<string>; roots: Map<string, number>; recent: Set<string>; left: Record<string, number>;
  need?: Set<string>;   // material the coach wants used that has no exercise yet and belongs in this block
  needLoose?: boolean };   // it fits the focus but no goal of any block: then the focus is enough

/** Too fast or too much up and down for a calm training. */
const WILD = /burpee|devil|sprawl|squat thrust|snatch|clean|thruster|swing|jack\b|jacks\b|high knees|sprint|climber|bear crawl|inchworm|plyo|man maker|zwaai|spiderman/i;
/** Stretches that the data calls strength: no place in a strength or conditioning block. */
const LOOSEN = /^(sfinx|opwaartse hond|tenen aantikken (met beide handen|links en rechts))/i;

function candidates(ctx: Ctx, pool: GenExercise[], repsForm: boolean) {
  const { o, b } = ctx, inj = o.injuries;
  const n = need(b.form, o.people, b.count);
  const out: { e: GenExercise; use: string[] }[] = [];
  for (const e of pool) {
    if (ctx.used.has(e.n) || hits(e.x, inj)) continue;
    if (o.level !== 'gevorderd' && (e.lvl === 'expert' || ADVANCED.test(e.n) || hardPull(e.n))) continue;
    if (o.level === 'beginner' && NOT_BEGINNER.test(e.n)) continue;
    if (repsForm && (STATIC.test(e.n) || e.fo === 'static' || (e.f ?? '').includes('r'))) continue;
    if (b.goal === 'balans' && /[cpu]/.test(e.g ?? '') && !(e.g ?? '').includes('b')) continue;   // balance: nothing fast or explosive
    if (b.goal === 'kracht' && /\(boksen\)|slam|swing/i.test(e.n)) continue;   // punches, slams and swings are for speed and conditioning
    if (b.goal === 'kracht' && b.form === 'circuit' && ((/[cpso]/.test(e.g ?? '') && !/[ku]/.test(e.g ?? '')) || /voet(en|jes)\b.*snel|snelle voet/i.test(e.n))) continue;   // strength stations: nothing that is only fast
    if (o.want?.goal === 'senior' && WILD.test(e.n)) continue;
    if (repsForm && /sprint/i.test(e.n)) continue;   // a sprint is not counted in repetitions
    if (b.goal !== 'mobiliteit' && ((e.g ?? '') === 'm' || LOOSEN.test(e.n))) continue;   // pure mobility only in a mobility block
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
  if (o.must?.length && use.some((u) => o.must!.includes(u))) s += 0.5;   // and a bit more of what the coach wants used
  if (e.lvl === 'intermediate' && o.level === 'beginner') s -= 4;
  if (/\(|\bsmith\b|leverage|machine|board|decline|brede greep|smalle greep|reverse grip|zittend.*toestel/i.test(e.n)) s -= 0.6;   // odd variants last
  if (e.n.length > 32) s -= 0.4;
  if (/plyo/i.test(e.n) && b.goal !== 'power' && b.goal !== 'snelheid') s -= 3;   // explosive work only where it is the point
  if (STAPLE.test(e.n)) s += 1.2;
  if (TECHNICAL.test(e.n) && !(o.level === 'gevorderd' && b.goal === 'power')) s -= o.level === 'gevorderd' ? 1.8 : 6;   // needs coaching first: not reached by taking turns
  if (b.goal === 'kracht' && /[cp]/.test(e.g ?? '') && !(e.g ?? '').includes('k')) s -= 0.8;
  if (ctx.recent.has(e.n)) s -= 1.6;
  if (o.seen) s -= 1.1 * Math.log2(1 + (o.seen[e.n] ?? 0));   // taking turns: every doubling weighs the same, so well-known ones still come a bit more
  s -= 1.2 * (ctx.roots.get(root(e.n)) ?? 0);            // no three kinds of push-up in one session
  return s;
}
/** Does an exercise serve a goal? Strength without weights: bodyweight strength counts, jumping and cardio do not. */
const servesGoal = (e: GenExercise, g: Goal) => (e.g ?? '').includes(GOALS[g].t) || (g === 'kracht' && (e.g ?? '').includes('u') && !/[cp]/.test(e.g ?? ''));
const servesFocus = (e: GenExercise, f: Focus) => !FOCUS[f].muscles || FOCUS[f].muscles!.includes(main(e)) || (f === 'post' && HINGE.test(e.n));
function pick(ctx: Ctx, slot: string, pool: GenExercise[], repsForm: boolean): { e: GenExercise; use: string[]; loose: boolean } | null {
  const all = candidates(ctx, pool, repsForm);
  if (!all.length) return null;
  const { b } = ctx;
  const goalOk = (e: GenExercise) => servesGoal(e, b.goal);
  // the big patterns of a strength block want a compound lift (a press, not a fly)
  const compound = (e: GenExercise) => b.goal !== 'kracht' || !MAIN_SLOTS.has(slot) || !!e.mc || (!!e.own && STAPLE.test(e.n));   // the hand-picked basics count too: goblet squat, push-up, row
  const inFocus = (e: GenExercise) => servesFocus(e, b.focus);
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
  const rank = (list: typeof all) => list.map((c) => ({ ...c, s: score(ctx, c.e, c.use) })).sort((x, y) => y.s - x.s)[0];
  // material the coach wants used and that has no exercise yet goes first, as long as the exercise still fits
  // the focus and the goal of the block (only the focus when no block has a goal for it)
  const want = ctx.need;
  if (want?.size) {
    for (const k of ctx.needLoose ? [0, 1, 3, 2, 4] : [0, 1, 3]) {
      const withIt = tiers[k].filter((c) => c.use.some((u) => want.has(u)));
      if (!withIt.length) continue;
      const got = rank(withIt);
      for (const u of got.use) want.delete(u);
      return { e: got.e, use: got.use, loose: k === 2 || k === 4 };
    }
  }
  const best = rank(tiers[t]);
  if (want) for (const u of best.use) want.delete(u);
  return { e: best.e, use: best.use, loose: t >= 3 };
}

// ── material the coach wants used ───────────────────────────────────────────────────────────────────────
const FOCUS_NL: Record<Focus, string> = { full: 'Full body', upper: 'Bovenlichaam', lower: 'Onderlichaam', core: 'Core', push: 'Duwen', pull: 'Trekken', legs: 'Benen en billen', armen: 'Armen', rug: 'Rug en houding', post: 'Achterkant' };
const repsFormOf = (b: Pick<BlockOptions, 'form' | 'goal'>) => b.form === 'emom' || b.form === 'amrap' || b.form === 'piramide' || (b.form === 'klassikaal' && b.goal === 'kracht');
/** The goal and focus pairs a block really uses: its exercises take turns through both lists. */
function pairsOf(b: BlockOptions): { goal: Goal; focus: Focus }[] {
  const gs = goalsOf(b), fs = focusesOf(b);
  return Array.from({ length: Math.min(b.count, gs.length * fs.length) }, (_, k) => ({ goal: gs[k % gs.length], focus: fs[k % fs.length] }));
}
export type MaterialFit = {
  /** ok: gets an exercise. goal: fits the focus, not the goal. focus: fits no block. few: not enough of it for this group and form.
   *  space: not in this space, level or with these injuries. none: no exercise in the main part uses it. */
  status: 'ok' | 'goal' | 'focus' | 'few' | 'space' | 'none';
  blocks: number[];   // per block: 2 fits goal and focus, 1 only the focus, 0 not
  focuses: Focus[]; goals: Goal[];   // where it does fit: focus areas (with the goals chosen now) and goals (with the focus chosen now)
  needed?: number;    // few: how many are needed; goal: how many would make it fit a block's goal too
};
/** Where one material fits in a session with these options, and if it does not, why. */
export function materialFit(k: string, o: Options, data: GenData): MaterialFit {
  useData(data);
  const withK = (pool: GenExercise[]) => pool.filter((e) => e.m.some((g) => g.split('|').includes(k)));
  const ex = withK(data.ex), stretch = withK(data.stretch), plan = planOf(o);
  const found = (b: BlockOptions, goal: Goal, focus: Focus, count: number) => {
    const oo = { ...o, must: [k], mats: { ...o.mats, [k]: count } };
    const ctx: Ctx = { o: oo, b: { ...b, goal, focus }, rand: () => 0, used: new Set(), roots: new Map(), recent: new Set(), left: { ...oo.mats } };
    const c = candidates(ctx, goal === 'mobiliteit' ? ex.concat(stretch) : ex, repsFormOf(b)).filter((x) => x.use.includes(k) && servesFocus(x.e, focus));
    return c.some((x) => servesGoal(x.e, goal)) ? 2 : c.length ? 1 : 0;
  };
  const rate = (count: number) => plan.map((b) => Math.max(0, ...pairsOf(b).map((p) => found(b, p.goal, p.focus, count))));
  const have = o.mats[k] ?? 0, blocks = rate(have), best = Math.max(0, ...blocks);
  const fit = (status: MaterialFit['status'], needed?: number): MaterialFit => {
    const count = Math.max(have, 999);
    return {
      status, blocks, ...(needed ? { needed } : {}),
      focuses: status === 'none' ? [] : (Object.keys(FOCUS) as Focus[]).filter((f) => plan.some((b) => goalsOf(b).some((g) => found(b, g, f, count) === 2))),
      goals: status === 'none' ? [] : (Object.keys(GOALS) as Goal[]).filter((g) => plan.some((b) => focusesOf(b).some((f) => found(b, g, f, count) === 2))),
    };
  };
  if (best === 2) return fit('ok');
  if (!ex.length && !stretch.length) return fit('none');
  // would more of it fit better? then that is the advice, not another focus
  if (Math.max(0, ...rate(999)) > best) {
    let n = have + 1;
    while (n < 99 && Math.max(0, ...rate(n)) <= best) n++;
    return fit(best ? 'goal' : 'few', n);
  }
  if (best === 1) return fit('goal');
  const any = plan.some((b) => (Object.keys(GOALS) as Goal[]).some((g) => found(b, g, 'full', 999)));
  return fit(any ? 'focus' : 'space');
}
/** Why a material the coach asked for got no exercise, and what to change. */
function mustWarning(k: string, o: Options, data: GenData): string {
  const n = MATERIALS.find((m) => m.k === k)?.n ?? k, f = materialFit(k, o, data);
  const where = [f.focuses.length ? `focus ${f.focuses.map((x) => FOCUS_NL[x]).join(', ')}` : '', f.goals.length ? `doel ${f.goals.map((g) => GOAL_NL[g]).join(', ')}` : ''].filter(Boolean).join(' of ');
  switch (f.status) {
    case 'none': return `${n}: geen oefening in de kern gebruikt dit materiaal.`;
    case 'few': return `${n}: je hebt er ${o.mats[k] ?? 0}, voor deze vorm en groep zijn er minstens ${f.needed} nodig. In een circuit heb je er minder nodig.`;
    case 'space': return `${n}: geen oefening past bij deze ruimte, dit niveau en deze blessures.`;
    case 'ok': case 'goal': return `${n}: geen plaats meer in de kern. Voeg een oefening of een blok toe.`;
    default: return `${n} past niet bij de focus van je blokken.${where ? ` Wel bij ${where}.` : ' Kies een andere focus of een extra blok.'}`;
  }
}

// ── doses and timing ────────────────────────────────────────────────────────────────────────────────────
function item(e: GenExercise, use: string[], slot: string, b: BlockOptions, o: Options, work: number, rest?: number): Item {
  const cal = use.some(isCardioMachine);
  const perSide = !cal && (UNI.test(e.n) || (b.goal === 'balans' && /been|leg/i.test(e.n)));
  let reps: number | null = null, dose: string;
  const repsForm = b.form === 'emom' || b.form === 'amrap' || (b.form === 'klassikaal' && b.goal === 'kracht');
  if (b.form === 'piramide') dose = LADDER[o.level].join('-') + (cal ? ' cal' : '');
  else if (b.form === 'tabata') dose = '20 s werken / 10 s rust';
  else if (b.form === 'hiit') { const [w, r] = work && rest != null ? [work, rest] : HIIT_WR[lvIndex(o.level)]; dose = `${w} s alles geven / ${r} s rust${perSide ? ' (wissel halverwege)' : ''}`; }
  else if (repsForm) {
    reps = b.reps ?? GOALS[b.goal].reps[lvIndex(o.level)];
    if ((b.goal === 'uithouding' || b.goal === 'cardio') && CARDIO_MOVE.test(e.n) && !cal && !perSide) reps *= 2;
    dose = cal ? `${reps} cal` : `${b.form === 'klassikaal' ? `${b.rounds} × ` : ''}${reps}${perSide ? ' per kant' : ''}`;
  } else dose = `${work} s${perSide ? ' (wissel halverwege)' : ''}`;
  return { name: e.n, cue: e.q ?? '', easier: e.e ?? '', harder: e.h ?? '', dose, reps, perSide, cal, slot, use };
}

/** Seconds a block takes, given its work and rest. */
export function blockSeconds(b: Pick<Block, 'form' | 'goal' | 'rounds' | 'count' | 'work' | 'rest' | 'roundRest' | 'reps'>, level: Level): number {
  const rr = b.roundRest ?? ROUND_REST;
  switch (b.form) {
    case 'tabata': return b.rounds * 240 + (b.rounds - 1) * ROUND_REST;
    case 'emom': return b.rounds * b.count * 60;
    case 'amrap': case 'piramide': return b.rounds * 60;   // rounds = minutes
    // no rest after the last exercise of a round: the round rest (or the end) comes instead
    case 'partner': return b.rounds * (b.count * 2 * b.work + (b.count * 2 - 1) * b.rest) + (b.rounds - 1) * rr;
    default:
      if (b.form === 'klassikaal' && b.goal === 'kracht') {
        const set = (b.reps ?? GOALS.kracht.reps[lvIndex(level)]) * 4 + 10;   // about 4 s a rep plus setting up
        return b.count * b.rounds * (set + b.rest) - b.rest;
      }
      return b.rounds * (b.count * b.work + (b.count - 1) * b.rest) + (b.rounds - 1) * rr;
  }
}
/** Can the coach set work and rest of this block? Tabata (20/10) and minute forms have their own clock. */
export const canSetTiming = (b: Pick<BlockOptions, 'form'>) => b.form === 'circuit' || b.form === 'partner' || b.form === 'klassikaal' || b.form === 'hiit';
const custom = (b: BlockOptions) => canSetTiming(b) && b.work != null && b.rest != null;
const flexible = (b: BlockOptions) => (b.form === 'circuit' || b.form === 'partner' || b.form === 'klassikaal') && !(b.form === 'klassikaal' && b.goal === 'kracht');

/** Work and rest for the flexible blocks so the core takes the chosen minutes. */
function timing(o: Options, blocks: BlockOptions[]) {
  const target = o.core * 60, level = o.level;
  let units = 0, fixed = (blocks.length - 1) * BLOCK_GAP;
  for (const b of blocks) {
    // work + rest = L per exercise, minus the one rest per round that the round rest replaces
    if (custom(b)) fixed += blockSeconds({ ...b, work: b.work!, rest: b.rest! }, level);
    else if (flexible(b)) { units += b.rounds * (b.count * (b.form === 'partner' ? 2 : 1) - (1 - GOALS[b.goal].w)); fixed += (b.rounds - 1) * ROUND_REST; }
    else if (b.form === 'hiit') { const [work, rest] = HIIT_WR[lvIndex(level)]; fixed += blockSeconds({ ...b, work, rest }, level); }
    else fixed += blockSeconds({ ...b, work: 0, rest: STRENGTH_REST[lvIndex(level)] }, level);
  }
  const L = units ? Math.max(30, Math.min(180, (target - fixed) / units)) : 60;
  // nothing flexible: stretch or shorten the rest between strength sets (60 to 180 s) so the core fits
  const strength = blocks.filter((b) => b.form === 'klassikaal' && b.goal === 'kracht' && !custom(b));
  let rest = STRENGTH_REST[lvIndex(level)];
  if (!units && strength.length) {
    const gaps = strength.reduce((a, b) => a + b.count * b.rounds - 1, 0);
    rest = Math.max(60, Math.min(180, r5(rest + (target - fixed) / gaps)));
  }
  return blocks.map((b) => {
    if (custom(b)) return { work: b.form === 'klassikaal' && b.goal === 'kracht' ? 0 : b.work!, rest: b.rest! };
    if (b.form === 'hiit') { const [work, r] = HIIT_WR[lvIndex(level)]; return { work, rest: r }; }
    if (!flexible(b)) return { work: b.form === 'tabata' ? 20 : 0, rest: b.form === 'klassikaal' ? rest : b.form === 'tabata' ? 10 : 0 };
    const w = GOALS[b.goal].w, work = Math.max(15, r5(L * w));
    return { work, rest: Math.max(b.form === 'circuit' ? 15 : 10, r5(L - work)) };
  });
}

const LOAD = new Set(['db', 'kb', 'wb', 'mb', 'lh', 'ez', 'smith', 'rack', 'kabel', 'vest', 'plates', 'toestel', 'zak']);
const teamSize = (n: number) => { const t = Math.max(1, Math.round(n / 3)), lo = Math.floor(n / t), hi = Math.ceil(n / t); return lo === hi ? `${lo}` : `${lo} à ${hi}`; };
function how(b: Block, o: Options): string {
  const n = o.people;
  switch (b.form) {
    case 'circuit': {
      if (n <= 2) return `${b.items.length} stations na elkaar · ${b.work} s werken / ${b.rest} s wisselen · ${b.rounds} ${b.rounds === 1 ? 'ronde' : 'rondes'}`;
      const g = Math.min(b.items.length, n), lo = Math.floor(n / g), hi = Math.ceil(n / g);
      return `${b.items.length} stations · ${g} groepjes van ${lo === hi ? lo : `${lo} à ${hi}`} · ${b.work} s werken / ${b.rest} s doorschuiven · ${b.rounds} ${b.rounds === 1 ? 'ronde' : 'rondes'}${b.goal !== 'kracht' ? '' : b.items.some((i) => i.use.some((u) => LOAD.has(u))) ? ' · kies een gewicht waarmee je 8 tot 12 herhalingen haalt' : ' · zonder gewicht: zak telkens in 3 tellen, dat maakt het zwaarder'}`;
    }
    case 'klassikaal':
      if (b.goal === 'kracht') return `${b.rounds} sets per oefening · ${b.rest} s rust tussen de sets · laat 2 herhalingen in reserve`;
      return `${n === 1 ? 'Oefeningen na elkaar' : 'Iedereen tegelijk dezelfde oefening'} · ${b.work} s werken / ${b.rest} s rust · ${b.rounds} ${b.rounds === 1 ? 'ronde' : 'rondes'}`;
    case 'partner': return `In duo's: de ene werkt ${b.work} s terwijl de andere rust, dan wisselen · ${b.rounds} ${b.rounds === 1 ? 'ronde' : 'rondes'}`;
    case 'tabata': return `${b.rounds} × tabata: 8 × 20 s werken / 10 s rust, de oefeningen wisselen af${b.rounds > 1 ? ' · 1 min rust tussen de tabata\'s' : ''}`;
    case 'hiit': return `HIIT: ${b.work} s alles geven / ${b.rest} s rust per oefening, de oefeningen na elkaar · ${b.rounds} ${b.rounds === 1 ? 'ronde' : 'rondes'}${b.rounds > 1 ? ' · 1 min rust tussen de rondes' : ''}`;
    case 'emom': return `Elke minuut start je de volgende oefening; wie klaar is, rust tot de volgende minuut · ${b.rounds} ${b.rounds === 1 ? 'ronde' : 'rondes'}`;
    case 'amrap': if (b.teams) return `Teams van ${teamSize(n)}: één werkt, de rest rust · wissel na elke oefening · ${b.rounds} min: het team telt samen zijn rondes`;
      return `${b.rounds} min: zoveel mogelijk rondes, iedereen op eigen tempo · tel je rondes`;
    case 'piramide': return `${b.rounds} min: herhalingen lopen op en weer af (${LADDER[o.level].join('-')}), oefeningen na elkaar`;
    case 'fortime': case 'segments': return b.how;
  }
}

// ── warm-up and cool-down ───────────────────────────────────────────────────────────────────────────────
/**
 * The 1-on-1 lesson structure: a warm-up of 10 to 20% of the time (12 minutes in an hour), a main part of most of
 * the time, and a short cool-down. For a time the coach picks, split it this way.
 */
export function lessonSplit(total: number): { warmup: number; core: number; cooldown: number } {
  const t = Math.max(20, Math.min(180, Math.round(total)));
  const warmup = Math.max(Math.ceil(t * 0.1), Math.min(Math.floor(t * 0.2), Math.round(t * 0.2)));
  const cooldown = Math.max(3, Math.round(t * 0.08));
  return { warmup, core: t - warmup - cooldown, cooldown };
}
/** The share of the session that is warm-up, and whether it sits in the 10–20% of the lesson structure. */
export const warmShare = (o: { warmup: number; core: number; cooldown: number }) => {
  const total = o.warmup + o.core + o.cooldown, pct = total ? Math.round((o.warmup / total) * 100) : 0;
  return { pct, ok: pct >= 10 && pct <= 20 };
};
// A short fun moment in the warm-up of a personal or duo session, run by the coach: it breaks the ice and lifts the
// motivation. Light, playful, and building up the heart rate, never a hard effort like burpees.
const FUN: { n: string; q: string; duo?: boolean; m?: string }[] = [
  { n: 'Spiegelspel met de coach', q: 'Doe de bewegingen van de coach zo snel mogelijk na: pasjes, draaien, laag en hoog. Daarna leid jij.' },
  { n: 'Kegel roepen', q: 'Vier kegels rond je, elk met een kleur of nummer. De coach roept er een: tik hem aan en kom terug.', m: 'kegels' },
  { n: 'Bal laten vallen en vangen', q: 'De coach laat een tennisbal vallen op schouderhoogte; vang hem na één bots. Elke keer iets verder weg.' },
  { n: 'Knietikken', q: 'Tegenover elkaar: probeer de knieën van je partner te tikken en bescherm je eigen knieën. Rondes van 20 seconden.', duo: true },
];
const ZONES: Record<Focus, string> = { full: 'ulc', upper: 'u', push: 'u', pull: 'u', armen: 'u', rug: 'uc', lower: 'l', legs: 'l', post: 'lc', core: 'c' };

export function warmup(T: number, o: Options, data: GenData, rand: () => number, recent: Set<string>): Step[] {
  if (T <= 0) return [];
  const sp = SPACES[o.space], inj = o.injuries;
  const Z: Record<string, number> = { u: 0, l: 0, c: 0 };
  for (const b of o.blocks) for (const f of focusesOf(b)) for (const z of ZONES[f]) Z[z]++;
  const zmax = Math.max(1, Z.u, Z.l, Z.c);
  const ok = (w: GenWarm) => !(w.duo && o.people < 2) && !(w.f === 'r' && sp.lv < 2) && !(w.f === 'm' && sp.lv < 1)
    && (!w.m || (o.mats[w.m] ?? 0) >= (w.duo ? Math.ceil(o.people / 2) : o.people)) && !hits(w.x, inj);
  const sc = (w: GenWarm) => rand() + (w.z ? 1.5 * (Z[w.z] ?? 0) / zmax : 0.6) + (w.m ? 0.4 : 0) + (w.m && o.must?.includes(w.m) ? 1.2 : 0) - (recent.has(w.n) ? 0.9 : 0);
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
  const steps: Step[] = [{ name: first.n, cue: first.q ?? '', seconds: Math.min(T >= 480 ? 120 : 60, T), phase: WARM_PHASE.s, muscle: 'Heart and whole body' }];
  let rest = T - steps[0].seconds;
  let game: Step | null = null, fun: Step | null = null;
  if (sp.lv >= 1 && o.people >= 4 && rest >= 300) {
    const g = data.games.filter((x) => (!x.m || o.mats[x.m]) && !hits(x.x, inj)).map((x) => ({ x, s: rand() - (recent.has(x.n) ? 1 : 0) })).sort((a, b) => b.s - a.s)[0]?.x;
    const len = Math.min(420, Math.max(180, Math.round((T * 0.3) / 60) * 60), rest - 120);
    if (g && len >= 180) { game = { name: g.n, cue: g.q ?? '', seconds: len, game: true }; rest -= len; }
  } else if (o.people < 4 && rest >= 300) {
    // personal and duo: a 2-minute fun moment with the coach
    const f = FUN.filter((x) => (!x.duo || o.people >= 2) && (!x.m || o.mats[x.m])).map((x) => ({ x, s: rand() - (recent.has(x.n) ? 1 : 0) })).sort((a, b) => b.s - a.s)[0]?.x;
    if (f) { fun = { name: f.n, cue: f.q, seconds: 120, game: true, phase: 'Game' }; rest -= 120; }
  }
  const cnt = Math.floor(rest / 60);
  const nm = Math.max(cnt >= 2 ? 1 : 0, Math.round(cnt * 0.35)), na = Math.max(cnt >= 3 ? 1 : 0, Math.round(cnt * 0.3)), np = Math.max(0, cnt - nm - na);
  // the screening's aims first: one drill per aim, in the phase it belongs to, as long as that phase has room
  const aimOf = new Map<string, Aim>();
  const pre: Record<'m' | 'a', GenWarm[]> = { m: [], a: [] };
  for (const aim of o.aims ?? []) {
    const d = AIM_DRILLS[aim].warm.map((n) => data.warmup.find((w) => w.n === n)).find((w): w is GenWarm => !!w && ok(w) && !used.has(w.n) && (w.ph === 'm' || w.ph === 'a'));
    if (!d) continue;
    const ph = d.ph as 'm' | 'a';
    if (pre[ph].length >= (ph === 'm' ? nm : na)) continue;
    pre[ph].push(d); used.add(d.n); aimOf.set(d.n, aim);
  }
  for (const [ph, k] of [['m', nm], ['a', na], ['p', np]] as const) {
    const first = ph === 'p' ? [] : pre[ph];
    let got = first.concat(take(data.warmup.filter((w) => w.ph === ph && ok(w)), k - first.length));
    if (got.length < k) got = got.concat(take(data.warmup.filter((w) => w.ph !== 's' && ok(w)), k - got.length));
    for (const w of got) steps.push({ name: w.n, cue: w.q ?? '', seconds: 60, phase: WARM_PHASE[w.ph ?? ph] ?? WARM_PHASE[ph], muscle: w.z ? ZONE_LABEL[w.z] : 'Whole body', aim: aimOf.get(w.n) });
  }
  rest -= (steps.length - 1) * 60;
  if (game) { game.seconds += rest; game.phase = 'Game'; steps.push(game); } else steps[0].seconds += rest;
  // the fun moment comes right after the first easy minutes, so the session starts playful
  if (fun) steps.splice(1, 0, fun);
  for (const st of steps) if (!st.game) st.dose = st.phase === WARM_PHASE.s ? `${Math.round(st.seconds / 60)} min, easy to moderate` : moveDose(st.cue, st.seconds);
  return steps;
}

export function cooldown(T: number, o: Options, data: GenData, rand: () => number): Step[] {
  if (T <= 0) return [];
  const sp = SPACES[o.space], end = T >= 120 ? 60 : 0;
  let rest = T - end;
  const steps: Step[] = [{ name: sp.lv >= 2 ? 'Uitlopen en wandelen' : 'Rustig wandelen ter plaatse', cue: sp.lv >= 2 ? 'Hartslag rustig laten zakken' : 'Diep in- en uitademen', seconds: Math.min(rest, T >= 300 ? 120 : 60), phase: 'Cool down', muscle: 'Heart and breathing' }];
  rest -= steps[0].seconds;
  // stretches for the muscles that worked, from the hand-picked list first
  const worked = new Set([...o.blocks.flatMap((b) => focusesOf(b)).flatMap((f) => FOCUS[f].muscles ?? ['quads', 'hamstrings', 'glutes', 'chest', 'back', 'shoulders']), ...(AIM_STRETCH[o.aim ?? ''] ?? [])]);
  // the name says it needs somebody else, a ball or a strap: only when that is there
  const needs = (n: string) => (/met hulp/.test(n) && o.mode !== 'duo') || (/fitbal/.test(n) && (o.mats.fitbal ?? 0) < o.people) || /met (touw|riem)/.test(n);
  const extra = data.stretch.filter((s) => s.m.every((a) => (o.mats[a] ?? 0) >= o.people) && !needs(s.n) && !hits(s.x, o.injuries))
    .map((s) => ({ s, k: rand() + (worked.has(main(s)) ? 1 : 0) + (s.m.some((a) => o.must?.includes(a)) ? 0.8 : 0) })).sort((a, b) => b.k - a.k).map((x) => x.s);
  const cnt = Math.max(0, Math.floor(rest / 45)), own = Math.min(data.cooldown.length, Math.ceil(cnt * 0.6));
  // the coach's own cool-down list: the stretches for the muscles that worked first
  const ownKey = (n: string) => Object.entries(MUSCLE_LABEL).find(([, l]) => l === stretchMuscle(n))?.[0] ?? '';
  // stretches the screening asked for come first
  const aimStretch = new Map<string, Aim>((o.aims ?? []).flatMap((x) => AIM_DRILLS[x].cool.map((n) => [n, x] as [string, Aim])));
  const mine = data.cooldown.map((c) => ({ c, k: rand() + (worked.has(ownKey(c.n)) ? 1 : 0) + (aimStretch.has(c.n) ? 3 : 0) })).sort((a, b) => b.k - a.k).slice(0, Math.max(own, Math.min(cnt, aimStretch.size))).map((x) => x.c);
  const hold = (n: string, q: string, mu?: string[]): Step => ({ name: n, cue: q, seconds: 45, phase: 'Static stretch', muscle: stretchMuscle(n, mu) ?? undefined, dose: holdDose(`${n} ${q}`, 45) });
  for (const c of mine) steps.push({ ...hold(c.n, c.q), aim: aimStretch.get(c.n) });
  // no second stretch for a muscle already stretched (Quadricepsstretch and Quadricepsstretch in zijlig)
  const first = (n: string) => n.toLowerCase().split(/[\s(]/)[0];
  const have = new Set(mine.map((c) => first(c.n)));
  for (const s of extra) {
    if (steps.length - 1 >= cnt) break;
    if (have.has(first(s.n))) continue;
    have.add(first(s.n)); steps.push(hold(s.n, s.q ?? '', s.mu));
  }
  steps[0].seconds += rest - (steps.length - 1) * 45;
  steps[0].dose = `${Math.round(steps[0].seconds / 60)} min, easy`;
  if (end) steps.push({ name: 'Ademhaling en afsluiten', cue: '4 tellen in, 6 tellen uit. Kort terugblikken: wat ging goed?', seconds: end, phase: 'Breathing', muscle: 'Calm down', dose: '1 min' });
  return steps;
}

// ── the session ─────────────────────────────────────────────────────────────────────────────────────────
const GOAL_NL: Record<Goal, string> = { kracht: 'kracht', uithouding: 'spieruithouding', cardio: 'conditie', power: 'explosiviteit', snelheid: 'snelheid', mobiliteit: 'mobiliteit', balans: 'balans', coord: 'coördinatie' };

/** What the training is for, in the title; the goals themselves are in training-goals.ts. */
export const WANT_NL: Record<string, string> = { sterker: 'sterker worden', spier: 'spieren opbouwen', afvallen: 'afvallen en fitter worden', conditie: 'betere conditie', billen: 'buik, billen en benen', boven: 'bovenlichaam', core: 'sterke core', houding: 'rug en houding', explosief: 'explosief en snel', senior: 'fit en in balans' };
// the number of exercises per block: circuits pick their own count from the group size, tabata has one pair per tabata
const planOf = (o: Options) => o.blocks.map((b) => ({ ...b, count: b.form === 'circuit' && !b.count ? stations(o.people) : b.form === 'tabata' ? b.rounds * Math.max(1, b.count || 2) : Math.max(1, b.count) }));
/** The minutes the blocks get: the core minus the finisher and the boxing rounds. */
function coreOptions(o: Options): Options {
  const fin = o.finisher && o.finisher.minutes > 0 ? o.finisher.minutes + 1 : 0;
  const box = o.boxing && o.boxing.minutes > 0 ? Math.round(o.boxing.minutes) + BLOCK_GAP / 60 : 0;
  const talk = (o.talk ?? 0) / 60;
  return fin || box || talk ? { ...o, core: Math.max(5, o.core - fin - box - talk) } : o;
}
const coreWarning = /^De kern duurt /;
function coreCheck(coreSeconds: number, o: Options): string[] {
  if (Math.abs(coreSeconds - o.core * 60) < 60) return [];
  const m = Math.round(coreSeconds / 60);
  return [`De kern duurt ${m} min in plaats van ${o.core} min. ${coreSeconds > o.core * 60 ? 'Haal een ronde of oefening weg' : 'Voeg een ronde of oefening toe'}, of pas de kern aan.`];
}

/**
 * New work and rest for the blocks after the coach changed a block's timing, keeping every exercise as it is
 * (also the ones they swapped). The blocks the coach did not set fill the rest of the core again.
 */
export function retime(s: Session, o: Options): Session {
  const times = timing(coreOptions(o), planOf(o));
  const blocks = s.blocks.map((blk, i) => {
    if (i >= o.blocks.length || blk.finisher || blk.title) return blk;
    const t = times[i];
    if (t.work === blk.work && t.rest === blk.rest) return blk;
    const nb: Block = { ...blk, work: t.work, rest: t.rest };
    nb.items = blk.items.map((it) => { const d = timedDose(it, nb); return d ? { ...it, dose: d } : it; });
    nb.seconds = blockSeconds(nb, o.level);
    nb.how = how(nb, o);
    return nb;
  });
  const coreSeconds = coreOf(blocks);
  return { ...s, blocks, coreSeconds, seconds: s.seconds - s.coreSeconds + coreSeconds,
    warnings: s.warnings.filter((w) => !coreWarning.test(w)).concat(coreCheck(coreSeconds + (o.talk ?? 0), o)) };
}
/** The dose of a timed exercise for the block's work and rest; null when it is counted in reps or has its own clock. */
function timedDose(it: Item, b: Block): string | null {
  const side = it.perSide ? ' (wissel halverwege)' : '';
  if (b.form === 'hiit') return `${b.work} s alles geven / ${b.rest} s rust${side}`;
  if (it.reps != null || !b.work || b.form === 'tabata' || b.form === 'emom' || b.form === 'amrap' || b.form === 'piramide' || b.form === 'fortime' || b.form === 'segments') return null;
  return `${b.work} s${side}`;
}

/** The goal for a calm training: no jumping, whatever else the coach ticked. */
const calmly = (o: Options): Options => (o.want?.goal === 'senior' && !o.injuries.includes('j') ? { ...o, injuries: `${o.injuries}j` } : o);
export function generate(opts: Options, data: GenData, seed: number): Session {
  const o = calmly(opts);
  useData(data);
  const rand = rng(seed), recent = new Set(o.recent ?? []);
  const used = new Set<string>(), roots = new Map<string, number>();
  const plan = planOf(o);
  const fin = o.finisher && o.finisher.minutes > 0 ? o.finisher : null;
  const box = o.boxing && o.boxing.minutes > 0 ? Math.round(o.boxing.minutes) : 0;
  const times = timing(coreOptions(o), plan);
  const warnings: string[] = [];
  // material the coach wants used for sure (and has): every piece gets an exercise in the core
  const wanted = new Set((o.must ?? []).filter((k) => (o.mats[k] ?? 0) > 0));
  const fits = new Map([...wanted].map((k) => [k, materialFit(k, o, data).blocks]));
  const blocks: Block[] = plan.map((b, bi) => {
    const left = { ...o.mats };
    // a piece of material waits for the block it fits best: battle ropes go to the cardio block, not the strength block
    const here = new Set([...wanted].filter((k) => { const f = fits.get(k)!; return f[bi] > 0 && f[bi] >= Math.max(...f.slice(bi)); }));
    const ctx: Ctx = { o, b, rand, used, roots, recent, left, need: here, needLoose: [...here].some((k) => fits.get(k)![bi] === 1) };
    const repsForm = repsFormOf(b);
    const total = b.count;
    const fs = focusesOf(b);
    const rotOf = (f: Focus) => (GOAL_SLOTS[b.goal] && f === 'full' ? GOAL_SLOTS[b.goal]! : FOCUS[f].slots);
    const gs = goalsOf(b);
    const pool = gs.includes('mobiliteit') ? data.ex.concat(data.stretch) : data.ex;
    const items: Item[] = [];
    let loose = false;
    for (let k = 0; k < total; k++) {
      // several focus areas take turns: upper, lower, core, upper, ... each in its own pattern order
      const f = fs[k % fs.length], rot = rotOf(f);
      const slot = rot[(Math.floor(k / fs.length) + bi) % rot.length];
      const g = gs[k % gs.length];
      const got = pick(g === b.goal && f === b.focus ? ctx : { ...ctx, b: { ...b, goal: g, focus: f } }, slot, g === 'mobiliteit' ? pool : data.ex, repsForm);
      if (!got) break;
      loose ||= got.loose;
      for (const a of got.use) wanted.delete(a);
      used.add(got.e.n); roots.set(root(got.e.n), (roots.get(root(got.e.n)) ?? 0) + 1);
      if (b.form === 'circuit') for (const a of got.use) left[a] -= perStation(a, true, need('circuit', o.people, total));
      items.push({ ...item(got.e, got.use, slot, b, o, times[bi].work, times[bi].rest), ...(gs.length > 1 ? { goal: g } : {}), ...(fs.length > 1 ? { focus: f } : {}) });
    }
    // strength: compound lifts first, then the rest in pattern order
    if (b.form === 'klassikaal' && b.goal === 'kracht') {
      const mc = (it: Item) => (data.ex.find((e) => e.n === it.name)?.mc ? 0 : 1);
      items.sort((x, y) => mc(x) - mc(y));
    }
    if (items.length < total) warnings.push(`Blok ${bi + 1}: maar ${items.length} van de ${total} oefeningen passen bij je materiaal, ruimte en blessures.`);
    const block: Block = { form: b.form, goal: b.goal, ...(gs.length > 1 ? { goals: gs.slice(1) } : {}), focus: b.focus, ...(fs.length > 1 ? { focuses: fs.slice(1) } : {}), rounds: b.rounds, count: items.length, ...(b.reps ? { reps: b.reps } : {}), ...(b.teams ? { teams: true } : {}), work: times[bi].work, rest: times[bi].rest, items, seconds: 0, how: '', loose };
    block.seconds = blockSeconds(block, o.level);
    block.how = how(block, o);
    return block;
  });
  if (box) blocks.push({ ...roundsBlock(o.mode === 'pt' ? 'pads' : o.mode === 'duo' ? 'partner' : 'bag', o.level, box * 60, rand), gap: BLOCK_GAP });
  if (fin) {
    const f = finisherBlock(o, fin, data, rand, [...used], legsHeavy(o));
    if (f.block) { blocks.push(f.block); for (const it of f.block.items) for (const a of it.use) wanted.delete(a); }
    if (f.warning) warnings.push(f.warning);
  }
  if (box) for (const g of boxGear(o)) wanted.delete(g.key);
  for (const k of wanted) warnings.push(mustWarning(k, o, data));
  const coreSeconds = coreOf(blocks);
  warnings.push(...coreCheck(coreSeconds + (o.talk ?? 0), o));
  const wu = warmup(o.warmup * 60, o, data, rand, recent).concat(o.talk ? [{ name: 'Uitleg van de oefeningen', cue: 'Toon elke oefening kort, met een makkelijke en een zware versie. Verdeel de groep en zeg hoe jullie wisselen.', seconds: o.talk }] : []), cd = cooldown(o.cooldown * 60, o, data, rand);
  const goals = [...new Set(o.blocks.map((b) => b.goal))];
  const what = o.want && WANT_NL[o.want.goal] ? WANT_NL[o.want.goal] : goals.length === 1 ? GOAL_NL[goals[0]] : goals.map((g) => GOAL_NL[g]).join(' en ');
  const title = o.mode === 'pt' ? `Personal training: ${what}` : o.mode === 'duo' ? `Duotraining: ${what}` : `Groepstraining voor ${o.people}: ${what}`;
  return {
    title, warmup: wu, blocks, cooldown: cd, coreSeconds,
    seconds: wu.reduce((a, s) => a + s.seconds, 0) + coreSeconds + cd.reduce((a, s) => a + s.seconds, 0),
    materials: materials(o, blocks).concat(box ? boxGear(o) : []), warnings,
  };
}

/** Gloves for everyone, pads for the one or two who hold them, a bag for every two people in a group. */
function boxGear(o: Options): { key: string; count: number }[] {
  const n = o.mode === 'pt' ? 1 : o.mode === 'duo' ? 2 : Math.max(1, o.people);
  return [{ key: 'bokshand', count: n }, o.mode === 'group' ? { key: 'bokszak', count: Math.ceil(n / 2) } : { key: 'pads', count: 1 }];
}

/** Seconds of the core: the blocks and the pauses between them. */
export const coreOf = (blocks: Block[]) => blocks.reduce((a, b, i) => a + b.seconds + (i ? b.gap ?? BLOCK_GAP : 0), 0);

// ── finisher ────────────────────────────────────────────────────────────────────────────────────────────
type FinForm = 'tabata' | 'emom' | 'amrap' | 'piramide' | 'fortime' | 'partner' | 'interval';
const FIN: Record<FinFocus, { goal: Goal; focus: Focus; slots: string[]; forms: FinForm[]; nl: string }> = {
  core: { goal: 'uithouding', focus: 'core', slots: ['abs', 'obliques', 'abs', 'lowerback'], forms: ['tabata', 'emom', 'amrap', 'piramide', 'fortime', 'partner'], nl: 'buik en core' },
  armen: { goal: 'uithouding', focus: 'armen', slots: ['biceps', 'triceps', 'biceps', 'triceps'], forms: ['tabata', 'emom', 'amrap', 'piramide', 'partner'], nl: 'armen' },
  benen: { goal: 'uithouding', focus: 'legs', slots: ['squat', 'lunge', 'glutes', 'squat'], forms: ['tabata', 'emom', 'amrap', 'fortime', 'partner'], nl: 'benen en billen' },
  conditie: { goal: 'cardio', focus: 'full', slots: ['cardio', 'cardio', 'cardio'], forms: ['tabata', 'emom', 'amrap', 'fortime', 'piramide', 'partner'], nl: 'conditie' },
  explosief: { goal: 'power', focus: 'full', slots: ['power', 'power', 'power'], forms: ['emom'], nl: 'explosiviteit' },
  grip: { goal: 'uithouding', focus: 'armen', slots: ['grip', 'grip', 'grip'], forms: ['interval'], nl: 'grip' },
};
const FIN_GAP = 60;
/** Was the main work heavy on the legs? (No blocks: Hyrox, always.) */
export const legsHeavy = (o: Pick<Options, 'blocks'>) => !o.blocks.length || o.blocks.some((b) => focusesOf(b).some((f) => ['lower', 'legs', 'post'].includes(f) || (f === 'full' && b.goal === 'kracht')));

/** The closer: a short block for one thing, with exercises not yet in the session.
 *  legs: the session was already heavy on the legs, so a conditioning finisher leaves out the jumps. */
export function finisherBlock(o: Omit<Options, 'blocks'>, f: Finisher, data: GenData, rand: () => number, taken: string[], legs: boolean): { block: Block | null; warning?: string } {
  useData(data);
  const spec = FIN[f.focus], min = Math.max(2, Math.min(20, Math.round(f.minutes)));
  const oo: Options = { ...o, blocks: [], injuries: o.injuries + (legs && f.focus === 'conditie' && !o.injuries.includes('j') ? 'j' : '') };
  const used = new Set(taken), roots = new Map<string, number>();
  for (const n of used) roots.set(root(n), (roots.get(root(n)) ?? 0) + 1);
  const recent = new Set(o.recent ?? []);
  const fail = { block: null, warning: `Geen finisher voor ${spec.nl}: er passen geen oefeningen bij je materiaal, ruimte en blessures.` };

  // a team target on a cardio machine for duo and group conditioning, when there is one
  const machine = Object.keys(o.mats).find((k) => isCardioMachine(k) && (o.mats[k] ?? 0) > 0);
  const team = f.focus === 'conditie' && o.mode !== 'pt' && !!machine && rand() < 0.5;
  if (team) {
    const ctx: Ctx = { o: { ...oo, people: 1 }, b: { form: 'fortime', goal: 'cardio', focus: 'full', rounds: 1, count: 1 }, rand, used, roots, recent, left: { ...o.mats } };   // one machine is enough: they take turns
    const got = pick(ctx, 'cardio', data.ex.filter((e) => e.m.some((g) => g.split('|').includes(machine!))), true);
    if (got && got.use.includes(machine!)) {
      const machines = Math.min(o.mats[machine!], o.people);
      const total = Math.max(20, Math.round((machines * min * 15 * [0.8, 1, 1.2][lvIndex(o.level)]) / 10) * 10);
      const it: Item = { ...item(got.e, got.use, 'fin:team', ctx.b, oo, 0), dose: `${total} cal samen`, reps: total, cal: true, perSide: false, est: min * 60,
        cue: machines < o.people ? 'Wissel af wanneer je wil. Wie niet op het toestel zit, houdt een plank of rust actief.' : 'Iedereen tegelijk, tel jullie calorieën samen op.' };
      const how = `Teamdoel: samen ${total} calorieën zo snel mogelijk · time cap ${min} min · ${machines} ${machines === 1 ? 'toestel' : 'toestellen'}`;
      return { block: { form: 'fortime', goal: 'cardio', focus: 'full', rounds: 1, count: 1, work: 0, rest: 0, items: [it], seconds: min * 60, how, loose: false, title: 'Finisher', gap: FIN_GAP, finisher: f.focus } };
    }
  }

  const forms = spec.forms.filter((x) => (x !== 'tabata' || min % 4 === 0) && (x !== 'partner' || o.mode !== 'pt'));
  const form = forms.length ? forms[Math.floor(rand() * forms.length)] : 'emom';
  const n = form === 'amrap' || form === 'fortime' ? 3 : 2;
  const rounds = form === 'tabata' ? min / 4 : form === 'emom' ? Math.max(1, Math.round(min / n)) : form === 'amrap' || form === 'piramide' ? min
    : form === 'partner' ? Math.max(1, Math.round((min * 60 + 5) / 140)) : form === 'interval' ? Math.max(1, Math.round((min * 60 + 30) / 120)) : 1;
  const count = form === 'tabata' ? Math.max(2, rounds) : n;   // a tabata of one exercise, alternating two when there is one
  const real: Form = form === 'interval' ? 'klassikaal' : form;
  const b: BlockOptions = { form: real, goal: spec.goal, focus: spec.focus, rounds, count };
  const work = form === 'partner' || form === 'interval' ? 30 : form === 'tabata' ? 20 : 0;
  const ctx: Ctx = { o: oo, b, rand, used, roots, recent, left: { ...o.mats } };
  const repsForm = form === 'emom' || form === 'amrap' || form === 'piramide' || form === 'fortime';
  // combined moves (a lunge with a curl) belong in a full-body block, not in a short closer for one thing
  const skip = f.focus === 'armen' ? /lunge|squat|plank|burpee|uitval/i : f.focus === 'benen' ? /push-?up|opdruk|burpee|plank/i : null;
  const pool = (f.focus === 'grip' ? data.ex.concat(data.stretch.filter(SLOT.grip)) : data.ex).filter((e) => !skip?.test(e.n));
  const items: Item[] = [];
  for (let k = 0; k < count; k++) {
    const got = pick(ctx, spec.slots[k % spec.slots.length], pool, repsForm);
    if (!got) break;
    used.add(got.e.n); roots.set(root(got.e.n), (roots.get(root(got.e.n)) ?? 0) + 1);
    items.push(finItem(item(got.e, got.use, spec.slots[k % spec.slots.length], b, oo, work), b, oo, min, count));
  }
  if (!items.length) return fail;
  const block: Block = { ...b, count: items.length, work, rest: form === 'partner' ? 5 : form === 'interval' ? 30 : form === 'tabata' ? 10 : 0,
    roundRest: form === 'partner' ? 5 : form === 'interval' ? 30 : undefined, items, seconds: 0, how: '', loose: false, title: 'Finisher', gap: FIN_GAP, finisher: f.focus };
  block.seconds = form === 'fortime' ? min * 60 : blockSeconds(block, o.level);
  block.how = finHow(form, block, oo, min);
  return { block };
}
/** Doses for the closer: for time spreads a rep target over the minutes, the rest is like any block. */
function finItem(it: Item, b: BlockOptions, o: Options, min: number, count: number): Item {
  if (b.form !== 'fortime') return it;
  const perRep = it.cal ? 4 : it.perSide ? 5 : 3.5;   // seconds per rep, roughly
  const reps = Math.max(5, Math.round((min * 60 * [0.75, 0.85, 0.95][lvIndex(o.level)]) / count / perRep / 5) * 5);
  return { ...it, reps, dose: `${reps}${it.cal ? ' cal' : it.perSide ? ' per kant' : ''}`, est: Math.round((min * 60) / count) };
}
function finHow(form: FinForm, b: Block, o: Options, min: number): string {
  switch (form) {
    case 'tabata': return `${b.rounds} × tabata: 8 × 20 s alles geven / 10 s rust${b.rounds > 1 ? ' · 1 min rust ertussen' : ''}`;
    case 'emom': return b.goal === 'power'
      ? `EMOM ${b.rounds * b.count} min: elke minuut een korte, explosieve set, de rest van de minuut rust · elke herhaling maximaal`
      : `EMOM ${b.rounds * b.count} min: elke minuut de herhalingen, de rest van de minuut is rust`;
    case 'amrap': return `AMRAP ${min} min: zoveel mogelijk rondes · tel je rondes en probeer het de volgende keer beter te doen`;
    case 'piramide': return `Ladder ${min} min: ${LADDER[o.level].join('-')} herhalingen, oefeningen na elkaar`;
    case 'fortime': return `For time: werk de lijst af van boven naar onder, zo snel mogelijk · time cap ${min} min · noteer je tijd`;
    case 'partner': return `Ik ga, jij gaat: de ene werkt ${b.work} s, de andere rust, meteen wisselen · ${b.rounds} ${b.rounds === 1 ? 'ronde' : 'rondes'}`;
    case 'interval': return `${b.rounds} ${b.rounds === 1 ? 'ronde' : 'rondes'}: ${b.work} s vasthouden of dragen, ${b.rest} s rust · stop pas als je grip het opgeeft`;
  }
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
export function swap(s: Session, given: Options, data: GenData, bi: number, ii: number, seed: number): Session {
  const o = calmly(given);
  useData(data);
  const b = s.blocks[bi], old = b.items[ii];
  if (b.form === 'segments') return s;   // rounds (boxing) are swapped as a whole: generate again
  const used = new Set(s.blocks.flatMap((x) => x.items.map((i) => i.name)));
  const roots = new Map<string, number>();
  for (const n of used) roots.set(root(n), (roots.get(root(n)) ?? 0) + 1);
  const left = { ...o.mats };
  if (b.form === 'circuit') for (const it of b.items) if (it !== old) for (const a of it.use) left[a] -= perStation(a, true, need('circuit', o.people, b.items.length));
  const opts: BlockOptions = { form: b.form, goal: b.goal, focus: b.focus, rounds: b.rounds, count: b.items.length, ...(b.reps ? { reps: b.reps } : {}) };
  const pickOpts: BlockOptions = { ...opts, ...(old.goal ? { goal: old.goal } : {}), ...(old.focus ? { focus: old.focus } : {}) };
  const oo = b.finisher === 'conditie' && legsHeavy(o) && !o.injuries.includes('j') ? { ...o, injuries: o.injuries + 'j' } : o;
  const tried = [...(old.tried ?? []), old.name].slice(-6);
  const ctx: Ctx = { o: oo, b: pickOpts, rand: rng(seed), used: new Set([...used, ...tried]), roots, recent: new Set([...(o.recent ?? []), ...tried]), left };
  const repsForm = repsFormOf(b);
  const pool = b.goal === 'mobiliteit' ? data.ex.concat(data.stretch) : data.ex;
  // first a similar movement (burpees for devil press), else anything that fits the slot
  const me = pool.find((e) => e.n === old.name), g = me ? similarGroup(me) : -1;
  const near = g === 99 ? [99, 4, 0] : g >= 0 ? [g] : [];   // no other cardio machine: climbers, jacks or burpees
  let got: ReturnType<typeof pick> = null;
  for (const k of near) if (!got) got = pick(ctx, old.slot, pool.filter((e) => similarGroup(e) === k), repsForm);
  // tried them all: start over with the similar ones, only the current one left out
  if (!got && tried.length > 1) for (const k of near) if (!got) got = pick({ ...ctx, used }, old.slot, pool.filter((e) => similarGroup(e) === k), repsForm);
  got ??= pick(ctx, old.slot, pool, repsForm);
  if (!got) return s;
  const items = b.items.slice();
  items[ii] = { ...(b.finisher ? finItem(item(got.e, got.use, old.slot, opts, o, b.work), opts, o, Math.round(b.seconds / 60), b.items.length) : item(got.e, got.use, old.slot, opts, o, b.work, b.rest)), tried, ...(old.goal ? { goal: old.goal } : {}), ...(old.focus ? { focus: old.focus } : {}) };
  const blocks = s.blocks.slice();
  blocks[bi] = { ...b, items };
  return { ...s, blocks, materials: materials(o, blocks) };
}

/** Movements that can stand in for each other: a swap tries these first, so burpees become devil press, not a curl.
 *  The first group that matches a name wins, so the order matters (squat thrusts before squats). */
const SIMILAR: RegExp[] = [
  /burpee|devil press|squat thrust|sprawl|man maker/i,
  /thruster|wall ball|squat met armstoot/i,
  /swing|snatch|hang clean|power clean/i,
  /slam|battle rope/i,
  /mountain climber|high knees|jumping jack|touwtjespringen|skipping|shuttle run|sprint en terug/i,
  /box jump|jump squat|tuck jump|broad jump|skater|squat jump|sprongen/i,
  /farmer|carry/i,
  /shoulder press|overhead press|push press|military press/i,
  /pull-?ups?\b|chin-?ups?\b|pulldown/i,
  /\brows?\b|bent-over|t-bar/i,
  /push-?ups?\b|opdrukken|bench press|bankdrukken|borstdrukken|floor press|chest press|borstpress/i,
  /deadlift|good morning/i,
  /hip thrust|glute bridge|bridge/i,
  /lunge|uitvalspas|split squat|step-?ups?\b/i,
  /squat|beenpers|leg press/i,
  /crunch|sit-?ups?\b|v-ups?\b|leg raise|knieheffen|toes to bar|hollow/i,
  /plank|bear crawl|dead bug/i,
  /curl/i,
  /triceps|dips\b|skull crusher|kickback/i,
];
const isCardioExercise = (e: GenExercise) => e.m.some((g) => g.split('|').some(isCardioMachine));
/** Which group of similar movements an exercise is in: -1 for none, 99 for the cardio machines. */
export function similarGroup(e: GenExercise): number {
  if (isCardioExercise(e)) return 99;
  return SIMILAR.findIndex((r) => r.test(e.n));
}

/** Exercises that can stand in for this one (the rack is taken, no kettlebell here): the same movement, well-known
 *  versions first, on different material where possible, at most two on the same material. */
export function similarTo(name: string, data: GenData, n = 6, fits?: (e: GenExercise) => boolean): GenExercise[] {
  const key = name.trim().toLowerCase().split(/ of | or /)[0].trim();   // "Back squat of goblet squat": the first
  const me = data.ex.find((e) => e.n.toLowerCase() === key) ?? data.ex.find((e) => e.n.toLowerCase().startsWith(`${key} `));
  // a name not in the list: its movement group from the name alone
  const g = me ? similarGroup(me) : SIMILAR.findIndex((r) => r.test(key));
  if (!me && g < 0) return [];
  const NL: Record<string, string> = { bankdrukken: 'bench press', schouderdrukken: 'shoulder press', optrekken: 'pull-up' };   // Dutch names, English list
  const words = `${key} ${NL[key] ?? ''}`.split(/[^a-zà-ÿ]+/).filter((w) => w.length > 3);
  const same = (e: GenExercise) => e.n.toLowerCase() !== key && e !== me && (g >= 0 ? similarGroup(e) === g : e.mu[0] === me!.mu[0] && e.c === me!.c);
  const score = (e: GenExercise) => (STAPLE.test(e.n) ? 4 : 0) + (me && e.mu[0] === me.mu[0] ? 2 : 0) + words.filter((w) => e.n.toLowerCase().includes(w)).length
    - (TECHNICAL.test(e.n) ? 4 : 0) - (/,|\(|variant|kettingen|weerstandsband|gorilla|handdoek|reik|op de knie|bosu|stoel|360/i.test(e.n) ? 3 : 0)
    - (e.lvl === 'gevorderd' ? 1 : 0) - (e.n.length > 32 ? 1 : 0);
  const sorted = data.ex.filter(same).filter((e) => e.lvl !== 'expert' && (!fits || fits(e))).sort((a, b) => score(b) - score(a) || a.n.length - b.n.length || a.n.localeCompare(b.n));
  const out: GenExercise[] = [], per = new Map<string, number>();
  for (const e of sorted) {
    const k = [...e.m].sort().join('+') || 'none';
    if ((per.get(k) ?? 0) >= (fits ? 3 : 2)) continue;   // variety: not six barbell versions
    per.set(k, (per.get(k) ?? 0) + 1);
    out.push(e);
    if (out.length >= n) break;
  }
  return out;
}

/** The exercise names of a session, to pass back as `recent` next time. */
export const names = (s: Session) => s.blocks.flatMap((b) => b.items.map((i) => i.name)).concat(s.warmup.map((w) => w.name));

// ── timer ───────────────────────────────────────────────────────────────────────────────────────────────
/** One step of the timer. seconds null: the athlete taps Done (a strength set). */
export type TimerStep = { part: string; name: string; detail: string; seconds: number | null; rest?: boolean; est?: number };   // est: expected seconds of a part without a clock

export function timeline(s: Session, o: Options): TimerStep[] {
  const out: TimerStep[] = [];
  for (const w of s.warmup) out.push({ part: 'Opwarming', name: w.name, detail: [w.muscle, w.dose, w.cue].filter(Boolean).join(' · '), seconds: w.seconds });
  s.blocks.forEach((b, bi) => {
    if (b.list) return;
    const part = b.title ?? `Blok ${bi + 1}`;
    const gap = b.gap ?? BLOCK_GAP;
    if (bi > 0 && gap) out.push({ part, name: gap >= 90 ? 'Pauze, drinken en klaarzetten' : 'Drinkpauze', detail: b.how, seconds: gap, rest: true });
    const line = (it: Item) => [it.dose, it.cue].filter(Boolean).join(' · ');
    if (b.form === 'klassikaal' && b.goal === 'kracht') {
      b.items.forEach((it, ii) => {
        for (let set = 1; set <= b.rounds; set++) {
          out.push({ part, name: it.name, detail: `Set ${set} van ${b.rounds} · ${it.reps == null ? it.dose : `${it.reps}${it.perSide ? ' per kant' : ''} herhalingen`}${it.cue ? ' · ' + it.cue : ''}`, seconds: null });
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
      for (const it of b.items) {
        const t = it.times, one = it.name.replace(/^\d+× /, '').replace(/, [^,]+$/, '');   // "4× 5 min hard, 2 min rustig" is one repetition of "5 min hard"
        if (!t) { out.push({ part, name: it.name, detail: [it.dose, it.cue].filter(Boolean).join(' · '), seconds: it.open ? null : it.est ?? 60, est: it.est, rest: it.slot === 'rest' }); continue; }
        for (let k = 1; k <= t.n; k++) {
          out.push({ part, name: t.easy ? one : it.name, detail: [`${k} van ${t.n}`, t.sides ? (k % 2 ? 'Links' : 'Rechts') : '', it.cue].filter(Boolean).join(' · '), seconds: it.open ? null : t.work, est: t.work });
          if (k < t.n && t.rest) out.push({ part, name: t.easy ?? (t.sides ? 'Wissel van kant' : 'Rust'), detail: `Volgende: ${k + 1} van ${t.n}`, seconds: t.rest, rest: true });
        }
      }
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
  for (const c of s.cooldown) out.push({ part: 'Cooldown', name: c.name, detail: [c.muscle, c.dose, c.cue].filter(Boolean).join(' · '), seconds: c.seconds });
  return out;
}

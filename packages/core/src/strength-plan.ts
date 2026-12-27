// A gym program of several weeks made to measure: strength, muscle, fat loss, general fitness or power.
// The build-up follows the personal trainer course: the phases of the OPT model (phases.ts) in blocks of about four
// weeks, every block builds up and ends lighter when another one follows, core first, then the big lifts, then the
// small ones, about an hour with warm-up and cool-down. The exercises are well-known ones, chosen per movement, by the
// material, the level and the body parts to spare; within a block they stay the same so you can progress on them.
import type { Phase } from './phases.ts';
import { type TimedRow, fitTime, timeOption, workoutMinutes } from './session-time.ts';
import type { Say } from './running.ts';

export type GymGoal = 'fit' | 'cardio' | 'restart' | 'senior' | 'fat_loss' | 'muscle' | 'athletic' | 'glutes' | 'upper' | 'core' | 'posture' | 'strength' | 'power' | 'runner' | 'cyclist' | 'team_sport' | 'hyrox';
export const GYM_GOALS: GymGoal[] = ['fit', 'cardio', 'restart', 'senior', 'fat_loss', 'athletic', 'muscle', 'glutes', 'upper', 'core', 'posture', 'strength', 'power', 'runner', 'cyclist', 'team_sport', 'hyrox'];
export type Gear = 'gym' | 'dumbbells' | 'kettlebell' | 'bands' | 'pull_up_bar';   // gym: everything
export type GymInput = { goal: GymGoal; level: 1 | 2 | 3; weeks: number; days: number[]; minutes: number; gear: Gear[]; injuries: string; seed?: number; sex?: string | null };   // injuries: k knee, e ankle, s shoulder, p wrist, r lower back, j no jumping
export type GymRow = TimedRow & { rpe: number | null; tempo: string | null; notes: string; group_label: string | null };
export type GymSession = { day: number; title: string; minutes: number; items: GymRow[] };
export type GymWeek = { week: number; phase: Phase; light: boolean; sets: number; sessions: GymSession[] };
export type GymPlan = { weeks: GymWeek[]; warnings: Say[] };
export const GYM_WEEKS = [4, 6, 8, 10, 12, 16] as const;
export const GEAR_OF: Record<Gear, string> = { gym: 'gdkbpc', dumbbells: 'd', kettlebell: 'k', bands: 'b', pull_up_bar: 'p' };   // c: cable, ball, TRX …: only in a gym

// ── exercises: name, material (one of), injuries it loads, from which level ──────────────────────────────
type Ex = [name: string, gear: string, load: string, level: 1 | 2 | 3, note?: string];
const PK = 'Per kant.', PB = 'Per been.', PA = 'Per arm.';
const POOL: Record<string, Ex[]> = {
  squat: [['Back squat', 'g', 'kr', 2], ['Goblet squat', 'gdk', 'k', 1], ['Leg press', 'g', 'k', 1], ['Squat met lichaamsgewicht', '', 'k', 1], ['Squat naar een bank', '', '', 1]],
  squat2: [['Front squat', 'g', 'krp', 3], ['Leg press', 'g', 'k', 1], ['Goblet squat', 'gdk', 'k', 1], ['Squat met lichaamsgewicht', '', 'k', 1], ['Squat naar een bank', '', '', 1]],
  hinge: [['Deadlift', 'g', 'r', 2], ['Hip thrust', 'g', '', 1], ['Roemeense deadlift met dumbbells', 'd', 'r', 1], ['Kettlebell deadlift', 'k', 'r', 1], ['Glute bridge op één been', '', '', 1, PB]],
  hinge2: [['Roemeense deadlift', 'g', 'r', 2], ['Roemeense deadlift met dumbbells', 'gd', 'r', 1], ['Hip thrust', 'g', '', 1], ['Kettlebell deadlift', 'k', 'r', 1], ['Glute bridge op één been', '', '', 1, PB]],
  hpush: [['Bench press', 'g', 'sp', 2], ['Dumbbell bench press', 'gd', 's', 1], ['Push-ups', '', 'p', 1], ['Incline push-ups', '', '', 1]],
  hpush2: [['Incline dumbbell press', 'gd', 's', 1], ['Push-ups', '', 'p', 1], ['Incline push-ups', '', '', 1]],
  row: [['Barbell row', 'g', 'r', 2], ['Seated cable row', 'c', '', 1], ['One-arm dumbbell row', 'd', '', 1, PA], ['Inverted row', 'p', 'p', 1], ['Band pull-apart', 'b', '', 1], ['Superman', '', 'r', 1]],
  row2: [['Chest-supported row', 'g', '', 1], ['One-arm dumbbell row', 'gd', '', 1, PA], ['Inverted row', 'p', 'p', 1], ['Band pull-apart', 'b', '', 1], ['Superman', '', 'r', 1]],
  pull: [['Pull-ups', 'gp', 's', 2], ['Lat pulldown', 'c', '', 1], ['One-arm dumbbell row', 'd', '', 1, PA], ['Inverted row', 'p', 'p', 1], ['Band pull-apart', 'b', '', 1], ['Superman', '', 'r', 1]],
  vpush: [['Overhead press', 'g', 'srp', 2], ['Dumbbell shoulder press', 'gd', 's', 1], ['Pike push-up', '', 'sp', 1], ['Incline push-ups', '', '', 1]],
  vpush2: [['Dumbbell shoulder press', 'gd', 's', 1], ['Arnold press', 'gd', 's', 2], ['Pike push-up', '', 'sp', 1]],
  lunge: [['Bulgarian split squat', 'gdk', 'k', 2, PB], ['Reverse lunges', '', 'k', 1, PB], ['Step-ups', '', 'k', 1, PB], ['Glute bridge op één been', '', '', 1, PB]],
  lunge2: [['Walking lunges', '', 'k', 1, PB], ['Lateral lunges', '', 'k', 1, PB], ['Step-ups', '', 'k', 1, PB], ['Glute bridge op één been', '', '', 1, PB]],
  glute: [['Hip thrust', 'g', '', 1], ['Glute bridge op één been', '', '', 1, PB], ['Glute bridge', '', '', 1]],
  ham: [['Seated leg curl', 'g', '', 1], ['Lying leg curl', 'g', '', 1], ['Glute bridge', '', '', 1]],
  calf: [['Seated calf raise', 'g', '', 1], ['Single-leg calf raise', '', 'e', 1, PB]],
  biceps: [['Barbell curl', 'g', 'p', 1], ['Hammer curls', 'gd', '', 1]],
  triceps: [['Triceps pushdown', 'c', '', 1], ['Overhead triceps extension', 'gd', 's', 1], ['Dips', 'g', 's', 2]],
  lateral: [['Lateral raises', 'gd', 's', 1], ['Band pull-apart', 'b', '', 1]],
  rear: [['Face pull', 'c', '', 1], ['Band pull-apart', 'b', '', 1]],
  core: [['Dead bug', '', '', 1, PK], ['Pallof press', 'cb', '', 1, PK], ['Bird dog', '', 'p', 1, PK], ['Hanging knee raises', 'p', 's', 2], ['Plank', '', 's', 1], ['Zijplank', '', 's', 1, PK]],
  core2: [['Cable crunch', 'c', 'r', 1], ['Zijplank', '', 's', 1, PK], ['Pallof press', 'cb', '', 1, PK], ['Hollow hold', '', 'r', 2], ['Dead bug', '', '', 1, PK], ['Plank shoulder taps', '', 'sp', 1, PK], ['Glute bridge', '', '', 1]],
  abduct: [['Abductorentoestel', 'g', '', 1], ['Zijwaartse band walk', 'b', '', 1, PK], ['Clamshell met miniband', 'b', '', 1, PK], ['Heupabductie met gestrekt been', '', '', 1, PB]],
  kick: [['Kickback aan de kabel op één been', 'c', '', 1, PB], ['Glute kickback', '', 'p', 1, PB]],
  back: [['Back extensions', 'g', 'r', 1], ['Superman', '', 'r', 1], ['Bird dog', '', 'p', 1, PK]],
  cuff: [['Externe rotatie aan de kabel', 'c', 's', 1, PA], ['Externe rotatie met weerstandsband', 'b', 's', 1, PA], ['Wall slides', '', 's', 1]],
  mobility: [['Open boek (thoracale rotatie)', '', '', 1, PK], ['Kat-koe', '', 'p', 1], ['Wall slides', '', 's', 1]],
  balance: [['Balans op één been', '', 'e', 1, PB], ['Step-ups', '', 'k', 1, PB]],
  carry: [['Farmers carry', 'gdk', 'r', 1], ['Mountain climbers', '', 'sp', 1]],
  nordic: [['Nordic hamstring curls', 'g', '', 2], ['Seated leg curl', 'g', '', 1], ['Glute bridge op één been', '', '', 1, PB]],
  adduct: [['Copenhagen plank', '', 'ks', 2, PK], ['Adductorentoestel', 'g', '', 1], ['Heupadductie in zijlig', '', '', 1, PB]],
  jump: [['Box jumps', 'g', 'kej', 1], ['Pogo jumps', '', 'kej', 1], ['Skater jumps', '', 'kej', 1, PK], ['Kettlebell swings', 'gk', 'r', 1]],
  throw: [['Medicijnbal slam', 'c', 's', 1], ['Power clean', 'g', 'rkp', 3], ['Dumbbell push press', 'gd', 's', 2], ['Kettlebell swings', 'gk', 'r', 1], ['Skater jumps', '', 'kej', 1, PK]],
  crawl: [['Bear crawl', '', 'sp', 1], ['Mountain climbers', '', 'sp', 1], ['Dead bug', '', '', 1, PK]],
};
// phase 2: straight after the strength exercise, the same movement in a less stable position
const STABLE: Record<string, Ex[]> = {
  squat: [['Step-ups', '', 'k', 1, PB], ['Glute bridge op één been', '', '', 1, PB]], hinge: [['Single-leg deadlift', '', 'r', 1, PB], ['Glute bridge op één been', '', '', 1, PB]],
  hpush: [['Push-ups', '', 'p', 1], ['Bird dog', '', 'p', 1, PK]], row: [['TRX row', 'c', '', 1], ['Bird dog', '', 'p', 1, PK]], pull: [['TRX row', 'c', '', 1], ['Bird dog', '', 'p', 1, PK]],
  vpush: [['Bird dog', '', 'p', 1, PK]],
};
// phase 5: straight after the heavy exercise, an explosive one
const FAST: Record<string, Ex[]> = {
  squat: [['Box jumps', 'g', 'kej', 1], ['Skater jumps', '', 'kej', 1, PK]], hinge: [['Kettlebell swings', 'gk', 'r', 1], ['Pogo jumps', '', 'kej', 1]],
  hpush: [['Medicijnbal slam', 'c', 's', 1]], vpush: [['Medicijnbal slam', 'c', 's', 1]], row: [], pull: [],
};

// ── the week ─────────────────────────────────────────────────────────────────────────────────────────────
type Day = { t: string; main: string[]; more: string[] };
const FULL: Day[] = [
  { t: 'Full body A', main: ['squat', 'hpush', 'row'], more: ['hinge2', 'vpush2', 'biceps', 'calf'] },
  { t: 'Full body B', main: ['hinge', 'vpush', 'pull'], more: ['lunge', 'hpush2', 'triceps', 'lateral'] },
  { t: 'Full body C', main: ['squat2', 'hpush2', 'row2'], more: ['glute', 'rear', 'lateral', 'biceps'] },
];
const UA: Day = { t: 'Bovenlichaam A', main: ['hpush', 'row', 'vpush2'], more: ['pull', 'lateral', 'biceps', 'triceps'] }, UB: Day = { t: 'Bovenlichaam B', main: ['vpush', 'pull', 'hpush2'], more: ['row2', 'rear', 'triceps', 'biceps'] };
const LA: Day = { t: 'Onderlichaam A', main: ['squat', 'hinge2', 'lunge'], more: ['ham', 'calf', 'glute'] }, LB: Day = { t: 'Onderlichaam B', main: ['hinge', 'squat2', 'lunge2'], more: ['glute', 'calf', 'ham'] };
const PUSH: Day = { t: 'Push: borst, schouders, triceps', main: ['hpush', 'vpush', 'hpush2'], more: ['lateral', 'triceps', 'vpush2'] }, PULL: Day = { t: 'Pull: rug, biceps', main: ['pull', 'row', 'row2'], more: ['rear', 'biceps', 'lateral'] };
const LEGS: Day = { t: 'Benen', main: ['squat', 'hinge2', 'lunge'], more: ['ham', 'calf', 'glute'] };
const SPLIT: Record<number, Day[]> = { 2: FULL.slice(0, 2), 3: FULL, 4: [UA, LA, UB, LB], 5: [UA, LA, PUSH, PULL, LEGS], 6: [PUSH, PULL, LEGS, PUSH, PULL, { ...LB, t: 'Benen' }] };

// Goals with a week of their own. Up to three days it is always the whole body; from four days on upper and lower take turns.
const full = (...d: [string[], string[]][]): Day[] => d.map(([main, more], i) => ({ t: `Full body ${'ABC'[i]}`, main, more }));
const GA: Day = { t: 'Billen en benen A', main: ['glute', 'squat', 'lunge'], more: ['abduct', 'row', 'ham'] }, GB: Day = { t: 'Billen en benen B', main: ['hinge', 'lunge2', 'glute'], more: ['kick', 'abduct', 'hpush2'] };
const GC: Day = { t: 'Billen en benen C', main: ['glute', 'squat2', 'hinge2'], more: ['kick', 'abduct', 'calf'] };
const ARMS: Day = { t: 'Schouders en armen', main: ['vpush', 'row2', 'hpush2'], more: ['lateral', 'biceps', 'triceps', 'rear'] };
const HA: Day = { t: 'Bovenlichaam A', main: ['row', 'hpush', 'pull'], more: ['rear', 'cuff', 'back', 'biceps'] }, HB: Day = { t: 'Bovenlichaam B', main: ['row2', 'vpush2', 'pull'], more: ['cuff', 'rear', 'back'] };
const ENDURE = full([['squat', 'hinge2', 'row'], ['calf', 'lunge', 'hpush', 'abduct']], [['hinge', 'lunge', 'pull'], ['calf', 'ham', 'vpush2', 'glute']], [['squat2', 'glute', 'hpush2'], ['calf', 'lunge2', 'row2']]);
// Athletic build: muscular and fit to move. Every workout goes from fast to strong to conditioning: a jump or throw, big lifts
// and work on one leg, something to carry or crawl. No machines (NO_MACHINE), hardly any isolation.
const AL: Day = { t: 'Onderlichaam A', main: ['squat', 'hinge2', 'lunge'], more: ['carry', 'calf', 'glute'] }, AU: Day = { t: 'Bovenlichaam A', main: ['hpush', 'pull', 'vpush'], more: ['row2', 'crawl', 'rear', 'biceps'] };
const BL: Day = { t: 'Onderlichaam B', main: ['hinge', 'squat2', 'lunge2'], more: ['carry', 'glute', 'calf'] }, BU: Day = { t: 'Bovenlichaam B', main: ['vpush', 'row', 'hpush2'], more: ['pull', 'crawl', 'lateral', 'triceps'] };
const ATHLETE = full([['squat', 'hpush', 'pull'], ['lunge2', 'carry', 'rear', 'biceps']], [['hinge', 'vpush', 'row'], ['lunge', 'crawl', 'hpush2', 'lateral']], [['squat2', 'hpush2', 'row2'], ['carry', 'hinge2', 'crawl', 'lateral']]);
const NO_MACHINE = /^(leg press|seated leg curl|lying leg curl|seated calf raise|seated cable row|lat pulldown|chest-supported row)$/i;
const OWN_WEEK: Partial<Record<GymGoal, Record<number, Day[]>>> = {
  glutes: { 2: [GA, GB], 3: [GA, UA, GB], 4: [GA, UA, GB, UB], 5: [GA, UA, GB, UB, GC], 6: [GA, UA, GB, UB, GC, UA] },
  upper: { 2: [{ ...UA, more: ['squat', 'biceps', 'triceps', 'lateral'] }, { ...UB, more: ['hinge2', 'triceps', 'biceps', 'rear'] }], 3: [UA, LA, UB], 4: [UA, LA, UB, ARMS], 5: [PUSH, PULL, LEGS, UA, ARMS], 6: [PUSH, PULL, LEGS, PUSH, PULL, ARMS] },
  posture: { 2: full([['row', 'hinge2', 'hpush'], ['rear', 'cuff', 'lunge', 'back']], [['pull', 'squat', 'row2'], ['cuff', 'rear', 'glute', 'vpush2']]), 3: full([['row', 'hinge2', 'hpush'], ['rear', 'cuff', 'lunge', 'back']], [['pull', 'squat', 'row2'], ['cuff', 'rear', 'glute', 'vpush2']], [['row2', 'hinge', 'hpush2'], ['back', 'rear', 'lunge2']]),
    4: [HA, LA, HB, LB], 5: [HA, LA, HB, LB, HA], 6: [HA, LA, HB, LB, HA, LA] },
  runner: { 2: ENDURE.slice(0, 2), 3: ENDURE }, cyclist: { 2: ENDURE.slice(0, 2), 3: ENDURE },
  team_sport: { 2: full([['squat', 'hinge2', 'hpush'], ['nordic', 'row', 'adduct', 'calf']], [['hinge', 'lunge', 'pull'], ['adduct', 'vpush', 'nordic']]), 3: full([['squat', 'hinge2', 'hpush'], ['nordic', 'row', 'adduct', 'calf']], [['hinge', 'lunge', 'pull'], ['adduct', 'vpush', 'nordic']], [['squat2', 'hpush2', 'row2'], ['nordic', 'lunge2', 'adduct']]) },
  athletic: { 2: ATHLETE.slice(0, 2), 3: ATHLETE, 4: [AL, AU, BL, BU], 5: [AL, AU, BL, BU, ATHLETE[2]], 6: [AL, AU, ATHLETE[2], BL, BU, ATHLETE[0]] },
  hyrox: { 2: full([['squat', 'hinge2', 'row'], ['carry', 'lunge2', 'hpush']], [['hinge', 'lunge2', 'pull'], ['carry', 'vpush', 'calf']]), 3: full([['squat', 'hinge2', 'row'], ['carry', 'lunge2', 'hpush']], [['hinge', 'lunge2', 'pull'], ['carry', 'vpush', 'calf']], [['squat2', 'hpush2', 'row2'], ['carry', 'lunge', 'glute']]) },
};
const OWN_SLOT = ['abduct', 'kick', 'rear', 'cuff', 'calf', 'nordic', 'adduct', 'carry', 'crawl'];
const GENTLE: GymGoal[] = ['restart', 'senior', 'posture'], GROW: GymGoal[] = ['muscle', 'glutes', 'upper'], FASTER: GymGoal[] = ['power', 'team_sport'], LIFT: GymGoal[] = ['strength', 'runner', 'cyclist'], JUMPS: GymGoal[] = ['power', 'team_sport', 'runner', 'athletic'];

// ── the phases ───────────────────────────────────────────────────────────────────────────────────────────
type Seq = Record<1 | 2 | 3, Phase[]>;
const BASIC: Seq = { 1: [1, 2, 2, 2], 2: [1, 2, 2, 2], 3: [1, 2, 2, 3] }, SIZE: Seq = { 1: [1, 2, 3, 3], 2: [1, 2, 3, 3], 3: [2, 3, 3, 4] }, SPEED: Seq = { 1: [1, 2, 5, 5], 2: [1, 2, 4, 5], 3: [2, 4, 5, 5] };
const SLOW: Seq = { 1: [1, 1, 2, 2], 2: [1, 1, 2, 2], 3: [1, 1, 2, 2] }, ENDURANCE: Seq = { 1: [1, 2, 2, 2], 2: [1, 2, 2, 2], 3: [1, 2, 2, 2] }, SUPPORT: Seq = { 1: [1, 2, 2, 4], 2: [1, 2, 4, 5], 3: [2, 4, 4, 5] };
const SEQ: Record<GymGoal, Seq> = {
  fit: BASIC, fat_loss: BASIC, core: BASIC, cardio: ENDURANCE, hyrox: ENDURANCE, restart: SLOW, posture: SLOW, senior: { 1: [1, 1, 2, 2], 2: [1, 2, 2, 2], 3: [1, 2, 2, 3] },
  athletic: { 1: [1, 2, 3, 5], 2: [2, 3, 4, 5], 3: [2, 3, 4, 5] }, muscle: SIZE, glutes: SIZE, upper: SIZE, strength: { 1: [1, 2, 3, 4], 2: [1, 2, 4, 4], 3: [2, 3, 4, 4] }, runner: SUPPORT, cyclist: SUPPORT, power: SPEED, team_sport: SPEED,
};
const LENGTHS: Record<number, number[]> = { 4: [4], 6: [3, 3], 8: [4, 4], 10: [3, 3, 4], 12: [4, 4, 4], 16: [4, 4, 4, 4] };
/** Which phase each block is. Beginners start at the base; with fewer blocks an experienced person skips the first one. */
export function phasesFor(goal: GymGoal, level: 1 | 2 | 3, blocks: number): Phase[] {
  const s = SEQ[goal][level];
  if (blocks === 1) return [level === 1 || GENTLE.includes(goal) ? 1 : GROW.includes(goal) && level === 3 ? 3 : 2];   // heavy or explosive work never without a base before it
  if (blocks === 2 && GENTLE.includes(goal)) return [1, 2];
  if (level === 1) return s.slice(0, blocks);
  if (goal === 'athletic' && blocks < 4) return blocks === 2 ? [2, 5] : level === 2 ? [2, 3, 5] : [3, 4, 5];   // always ends explosive
  if (FASTER.includes(goal) && blocks === 3) return level === 2 ? [2, 4, 5] : s.slice(0, 3);
  if (blocks === 2 && (LIFT.includes(goal) || FASTER.includes(goal))) return [2, LIFT.includes(goal) ? 4 : 5];
  if (blocks === 2 && GROW.includes(goal)) return [2, 3];
  return s.slice(0, blocks);
}

// reps and sets as in the phases of the course; week 1-3 build up, the last one is lighter when a phase follows
type Kind = 'big' | 'mid' | 'small' | 'core' | 'fast' | 'stable';
type Dose = { reps: [number, number]; rest: number; tempo: string | null };
const DOSE: Record<Phase, { sets: number[]; rpe: number; big: Dose; mid: Dose; small: Dose; core: Dose }> = {
  1: { sets: [2, 2, 3, 2], rpe: 6, big: { reps: [12, 15], rest: 60, tempo: '4/2/1' }, mid: { reps: [12, 15], rest: 60, tempo: '4/2/1' }, small: { reps: [12, 15], rest: 60, tempo: '4/2/1' }, core: { reps: [12, 15], rest: 45, tempo: '4/2/1' } },
  2: { sets: [3, 3, 4, 2], rpe: 7, big: { reps: [8, 12], rest: 60, tempo: '2/0/2' }, mid: { reps: [8, 12], rest: 60, tempo: '2/0/2' }, small: { reps: [10, 12], rest: 60, tempo: '2/0/2' }, core: { reps: [8, 12], rest: 45, tempo: '2/0/2' } },
  3: { sets: [3, 4, 4, 3], rpe: 7.5, big: { reps: [8, 10], rest: 60, tempo: '2/0/2' }, mid: { reps: [8, 10], rest: 60, tempo: '2/0/2' }, small: { reps: [10, 12], rest: 60, tempo: '2/0/2' }, core: { reps: [8, 12], rest: 45, tempo: '2/0/2' } },
  4: { sets: [4, 5, 5, 3], rpe: 8, big: { reps: [3, 5], rest: 180, tempo: 'X/X/X' }, mid: { reps: [6, 8], rest: 90, tempo: '2/0/2' }, small: { reps: [8, 10], rest: 90, tempo: '2/0/2' }, core: { reps: [8, 12], rest: 45, tempo: '2/0/2' } },
  5: { sets: [3, 4, 4, 3], rpe: 8, big: { reps: [3, 5], rest: 90, tempo: 'X/X/X' }, mid: { reps: [6, 8], rest: 90, tempo: '2/0/2' }, small: { reps: [8, 10], rest: 60, tempo: '2/0/2' }, core: { reps: [8, 12], rest: 45, tempo: '2/0/2' } },
};
const HEAVY = /^(back squat|front squat|deadlift|bench press|overhead press|barbell row|hip thrust|leg press|pull-ups)$/i;   // only these go to 3-5 reps
const OWN_BODY = /push-?up|pull-?ups|inverted row|dips|trx row|lichaamsgewicht|naar een bank|superman|^step-ups|glute bridge op/i;
const HOLD = /^(plank|zijplank|hollow hold|copenhagen plank|balans op één been|farmers carry|mountain climbers|bear crawl)$/i, NORDIC = /^nordic/i, TWO = /[23]$/;

/** What takes turns per block: exercises with weight when there is any, never a band next to dumbbells. */
function turns(slot: string, can: (e: Ex) => boolean): Ex[] {
  const l = POOL[slot].slice(0, slot === 'lateral' || slot === 'nordic' ? 1 : slot === 'crawl' ? 2 : 3).filter(can), w = l.filter((e) => e[1]);
  return w.length ? w : l;
}

// Exercises with your whole body weight on the arms ask much more of most women: less muscle in the upper body, and no lighter
// setting. They come one level later; until then the pool gives the same movement with a weight that can be chosen.
const LATER: Record<string, 2 | 3> = { 'Pull-ups': 3, Dips: 3, 'Push-ups': 2, 'Pike push-up': 2, 'Overhead press': 3, 'Hanging knee raises': 3 };

export function gymPlan(o: GymInput): GymPlan {
  const weeks = (GYM_WEEKS as readonly number[]).includes(o.weeks) ? o.weeks : 8, len = LENGTHS[weeks], phases = phasesFor(o.goal, o.level, len.length);
  const days = [...new Set(o.days)].filter((d) => d >= 1 && d <= 7).sort((a, b) => a - b).slice(0, 6), light = !o.gear.includes('gym') && !o.gear.includes('dumbbells');
  // without weights there are too few pulling exercises for a day of its own: upper and lower body take turns
  const split = light && days.length > 4 && o.goal !== 'glutes' && o.goal !== 'posture' ? [UA, LA, UB, LB, UA, LB].slice(0, days.length) : OWN_WEEK[o.goal]?.[days.length] ?? SPLIT[days.length] ?? FULL.slice(0, 2);
  const gear = new Set(o.gear.flatMap((g) => [...GEAR_OF[g]])), seed = o.seed ?? 0, out: GymWeek[] = [];

  const special = !!OWN_WEEK[o.goal] && o.goal !== 'upper';   // one superset less, so there is room for what makes this goal special
  let week = 0;
  phases.forEach((phase, b) => {
    const easy = o.goal === 'senior' || o.goal === 'restart';
    const level = easy ? (o.goal === 'restart' && b === 0 ? 1 : Math.min(2, o.level)) : Math.min(3, o.level + (o.level === 1 && b >= 1 ? 1 : 0)), n = len[b], follows = b < phases.length - 1;
    const can = (e: Ex) => !(o.goal === 'athletic' && NO_MACHINE.test(e[0])) && (!e[1] || [...e[1]].some((g) => gear.has(g))) && ![...e[2]].some((x) => o.injuries.includes(x)) && Math.max(e[3], o.sex === 'female' ? LATER[e[0]] ?? 1 : 1) <= level;
    // the exercises of this block: the big lifts stay the same through the program, the small ones change per block
    const enough = (d: Day) => new Set([...d.main, ...d.more].flatMap((x) => POOL[x].filter(can).slice(0, 1).map((e) => e[0]))).size >= 4;
    const sessions = split.map((x, di) => (enough(x) ? x : FULL[di % 3])).map((d, di) => {   // too little possible (material, injuries): the whole body instead
      const used = new Set<string>();
      const get = (slot: string, list: Ex[], turn: number): Ex | null => { const l = list.filter((e) => can(e) && !used.has(e[0])); const e = l.length ? l[turn % l.length] : null; if (e) used.add(e[0]); return e; };
      const again = split.slice(0, di).filter((x) => x.t === d.t).length;             // the second push or pull day gets other exercises
      const mains = d.main.map((slot) => ({ slot, e: get(slot, POOL[slot], TWO.test(slot) ? again : phase === 1 && slot !== 'row' && slot !== 'pull' ? 0 : again) })).filter((x): x is { slot: string; e: Ex } => !!x.e);
      const extra = d.more.map((slot) => ({ slot, e: get(slot, turns(slot, can), b + seed + again) ?? get(slot, POOL[slot], 0) })).filter((x): x is { slot: string; e: Ex } => !!x.e);
      const pairs = phase === 2 || phase === 5 ? mains.slice(0, special ? 1 : 2).map((m) => { const map = phase === 2 ? STABLE : FAST; return get(m.slot, map[m.slot.replace(TWO, '')] ?? [], 0); }) : [];
      const core = [get('core', POOL.core, di + b + seed), get('core', POOL.core, di + b + seed + 1), ...(o.goal === 'core' ? [get('core', POOL.core2, di + b + seed), get('core', POOL.core2, di + b + seed + 2)] : [])].filter((x): x is Ex => !!x);
      const jump = JUMPS.includes(o.goal) && phase >= 2 && phase !== 5 ? (o.goal === 'athletic' ? /push/.test(d.main[0]) || (split.length <= 3 && di % 2 === 1) ? get('throw', turns('throw', can), b + (di >> 1) + seed) ?? get('throw', POOL.throw, 0) : get('jump', POOL.jump, b + (di >> 1) + seed) : get('jump', o.goal === 'power' ? POOL.jump : POOL.jump.slice(1, 3), di)) : null;
      const pre = o.goal === 'posture' ? get('mobility', POOL.mobility, di) : o.goal === 'senior' ? get('balance', POOL.balance, 0) : null;
      if (special) extra.sort((x, y) => Number(OWN_SLOT.includes(y.slot)) - Number(OWN_SLOT.includes(x.slot)));
      return { title: d.t, mains, extra, pairs, core, jump, pre, hard: split.length <= 3 || di % 2 === 0 };   // never more than three hard conditioning blocks a week
    });

    const build = (s: (typeof sessions)[number], w: number, few: number): GymRow[] => {
      const last = w === n - 1, light = last && follows, at = light ? 3 : n === 3 ? (w === 0 ? 0 : 2) : Math.min(w, 2), D = DOSE[phase], sets = D.sets[at];
      const effort = Math.max(5, Math.min(o.goal === 'senior' ? 7 : 9, D.rpe - (o.goal === 'restart' && b === 0 ? 1 : 0) + (light ? -1.5 : at === 0 ? 0 : at === 1 ? 0.5 : 1)));
      const rows: GymRow[] = [];
      const add = (e: Ex, k: Kind, label: string | null = null, first = false) => {
        const heavy = HEAVY.test(e[0]), dose: Dose = k === 'fast' ? { reps: phase === 5 ? [8, 10] : [5, 8], rest: 90, tempo: null } : k === 'stable' ? { reps: [8, 12], rest: 60, tempo: '4/2/1' } : k === 'big' && phase >= 4 && !heavy ? D.mid : D[k as 'big'];
        const own = NORDIC.test(e[0]), count = k === 'core' ? Math.min(3, sets) : k === 'fast' && !label ? 3 : (phase >= 4 && (k !== 'big' || !heavy) && !label) || k === 'small' ? Math.min(3, sets) : sets, hold = HOLD.test(e[0]);
        rows.push({ position: 0, exercise_name: e[0], group_label: label, sets: count, reps_min: hold ? null : own ? 4 : dose.reps[0], reps_max: hold ? null : own ? 6 : dose.reps[1], duration_s: hold ? 30 + 10 * Math.min(2, b) : null,
          rest_s: first ? 0 : dose.rest, tempo: hold || own ? null : dose.tempo, rpe: k === 'core' || k === 'fast' || hold ? null : k === 'small' ? Math.min(8, effort) : effort,
          notes: [e[4], k === 'fast' ? 'Zo snel mogelijk, met een zachte landing of controle.' : OWN_BODY.test(e[0]) && !hold ? 'Te zwaar of te licht? Kies een makkelijkere of moeilijkere versie.' : ''].filter(Boolean).join(' ') });
      };
      rows.push(timed('Opwarming 10 min', 10, 'Rustig opwarmen, daarna dynamische mobiliteit voor de spieren van vandaag.'));
      if (s.pre) add(s.pre, 'core');
      if (o.goal === 'core') s.core.slice(0, 3).forEach((e) => add(e, 'core')); else if (s.core[0]) add(s.core[0], 'core');
      if (s.jump) add(s.jump, 'fast');
      let made = 0;
      s.mains.forEach((m, i) => { const p = s.pairs[i], l = p ? 'ABC'[made++] : ''; if (p) { add(m.e, 'big', `${l}1`, true); add(p, phase === 2 ? 'stable' : 'fast', `${l}2`); } else add(m.e, special && i === 2 && phase >= 4 ? 'mid' : 'big'); });
      s.extra.slice(0, few).forEach((m) => add(m.e, ['biceps', 'triceps', 'lateral', 'rear', 'calf', 'ham', 'abduct', 'kick', 'cuff', 'back', 'adduct', 'nordic', 'carry', 'crawl'].includes(m.slot) ? 'small' : 'mid'));
      if (few >= s.extra.length && s.core[o.goal === 'core' ? 3 : 1]) add(s.core[o.goal === 'core' ? 3 : 1], 'core');
      const end = finish(o, phase, light, s.hard, sessions.indexOf(s)); if (end) rows.push(end);
      rows.push(timed('Cooldown 5 min', 5, 'Rustig uitstappen en de spieren van vandaag rekken.'));
      return rows.map((r, i) => ({ ...r, position: i }));
    };

    // as many small exercises as fit in an hour in the heaviest week; the same ones all block long
    const few = sessions.map((s) => { let k = s.extra.length; while (k > 0 && workoutMinutes(build(s, Math.min(2, n - 1), k), s.title) > 62) k--;
      if (!special) return k;
      const fits = (x: number) => x <= s.extra.length && Array.from({ length: n }, (_, w) => workoutMinutes(hour(build(s, w, x), s.title), s.title)).every((m) => m <= 63.5);
      for (const x of o.goal === 'glutes' || o.goal === 'team_sport' ? [2, 1] : [1]) if (k < x && fits(x)) return x;   // what makes the goal special always gets a place
      return k; });
    for (let w = 0; w < n; w++) {
      week++;
      const light = w === n - 1 && follows;
      const made = sessions.map((s, i): GymSession => {
        const trim = hour(build(s, w, few[i]), s.title);
        const items = fitTime(trim, { title: s.title, kind: 'strength', notes: light ? 'Lichtere week.' : '' }, o.minutes).map((r, k) => ({ ...r, position: k }));
        return { day: days[i], title: s.title, minutes: timeOption(o.minutes), items: coolLast(items) };
      });
      out.push({ week, phase, light, sessions: made, sets: made.reduce((a, s) => a + s.items.reduce((x, r) => x + (r.sets ?? 0), 0), 0) });
    }
  });

  const warnings: Say[] = [];
  if (days.length <= 3 && days.some((d, i) => i > 0 && d - days[i - 1] === 1)) warnings.push({ k: 'Full body workouts need a day of rest in between. Choose days that do not follow each other.' });
  if (!o.gear.includes('gym') && !o.gear.includes('dumbbells') && (GROW.includes(o.goal) || o.goal === 'strength' || o.goal === 'athletic')) warnings.push({ k: 'Without weights you get stronger more slowly. With dumbbells this program works much better.' });
  if (o.level === 1 && len.length < 3 && (o.goal === 'strength' || FASTER.includes(o.goal) || GROW.includes(o.goal) || o.goal === 'athletic')) warnings.push({ k: 'In this short time a beginner builds the base first. The specific work for this goal comes from 12 weeks on.' });
  if ((o.goal === 'runner' || o.goal === 'cyclist' || o.goal === 'team_sport') && days.length > 3) warnings.push({ k: 'Two or three strength workouts a week are enough next to your sport.' });
  if (o.goal === 'hyrox' && !o.gear.includes('gym')) warnings.push({ k: 'In a gym you can also practise the race stations. At home we use exercises that come close.' });
  if (o.sex === 'female' && o.level < 3 && ['gym', 'pull_up_bar'].some((g) => o.gear.includes(g as Gear)) || o.sex === 'female' && o.level === 1) warnings.push({ k: 'Push-ups, pull-ups and dips start as an easier version at this level. Already able to do them? Choose a higher level or swap the exercise.' });
  return { weeks: out, warnings };
}
const timed = (exercise_name: string, min: number, notes: string): GymRow => ({ position: 0, exercise_name, group_label: null, sets: null, reps_min: null, reps_max: null, rest_s: null, duration_s: min * 60, tempo: null, rpe: null, notes });
/** The conditioning at the end of a workout, for the goals that need it. */
function finish(o: GymInput, phase: Phase, light: boolean, hard: boolean, day: number): GymRow | null {
  const calm = (min: number) => timed(`Rustig fietsen of wandelen ${min} min`, min, 'Praattempo: je kan nog volzinnen zeggen.');
  const laps = (a: number, b: number, min: number) => timed(`Intervallen ${a} min hard, ${b} min rustig: ${min} min`, min, 'Op de fiets, roeier of loopband, of buiten.');
  if (o.goal === 'fat_loss') return phase === 1 || light || !hard ? calm(8) : laps(1, 1, 8);
  if (o.goal === 'cardio') return !hard ? calm(15) : phase === 1 || light ? laps(1, 2, 12) : laps(2, 2, 16);
  if (o.goal === 'athletic') {
    if (!hard) return null;
    if (phase === 1 || light) return calm(8);
    if (/[kesprj]/.test(o.injuries)) return laps(1, 1, 8);
    const g = (x: Gear) => o.gear.includes(x), kb = g('gym') || g('kettlebell');
    const work = kb ? ['10 kettlebell swings, 10 push-ups', '200 m lopen, 10 kettlebell swings', '8 burpees, 20 m farmers carry'] : g('dumbbells') ? ['8 burpees, 20 m farmers carry', '200 m lopen, 10 push-ups', '10 burpees, 20 lunges'] : ['200 m lopen, 10 burpees', '10 burpees, 20 lunges', '200 m lopen, 10 push-ups'];
    return timed(`AMRAP 8 min: ${work[day % 3]}`, 8, 'Zoveel mogelijk rondes, in een tempo dat je kan volhouden.');
  }
  if (o.goal !== 'hyrox') return null;
  if (!hard) return calm(12);
  if (phase === 1 || light || /[kesprj]/.test(o.injuries)) return laps(1, 2, 12);   // the stations load the whole body
  const gym = o.gear.includes('gym');
  const work = gym ? ['400 m lopen, 15 wall balls', '400 m lopen, 20 m sandbag lunges', '400 m lopen, 10 burpee broad jumps'] : ['400 m lopen, 10 burpees', '400 m lopen, 20 lunges', '400 m lopen, 15 squats'];
  return timed(`AMRAP 15 min: ${work[day % 3]}`, 15, 'Zoveel mogelijk rondes, in een tempo dat je kan volhouden.');
}
const EASY = /^Rustig fietsen of wandelen/;
/** Brings a workout to an hour: a set less on the last exercises, or easy cardio at the end. */
function hour(rows: GymRow[], title: string): GymRow[] {
  const out = rows.map((r) => ({ ...r })), min = () => workoutMinutes(out, title), group = (r: GymRow) => (r.group_label ? out.filter((x) => x.group_label?.[0] === r.group_label![0]) : [r]);
  for (let k = 0; k < 3 && min() > 63; k++) for (const r of [...out].reverse()) if (min() > 63 && (r.sets ?? 0) > (k < 1 ? 3 : 2) && !/1$/.test(r.group_label ?? '')) for (const x of group(r)) x.sets!--;
  const gap = Math.round(60 - min());
  if (gap >= 3) {
    const easy = out.find((r) => EASY.test(r.exercise_name)), add = Math.min(30, gap);
    if (easy) { easy.duration_s! += add * 60; easy.exercise_name = `Rustig fietsen of wandelen ${easy.duration_s! / 60} min`; }
    else out.splice(out.length - 1, 0, timed(`Rustig fietsen of wandelen ${add} min`, add, 'Praattempo: je kan nog volzinnen zeggen.'));
  }
  return out.map((r, i) => ({ ...r, position: i }));
}
const coolLast = (rows: GymRow[]) => { const c = rows.filter((r) => /^Cooldown/.test(r.exercise_name)); return [...rows.filter((r) => !/^Cooldown/.test(r.exercise_name)), ...c].map((r, i) => ({ ...r, position: i })); };

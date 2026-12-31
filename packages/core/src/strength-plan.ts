// A gym program of several weeks made to measure: strength, muscle, fat loss, general fitness or power.
// The build-up follows the personal trainer course: the phases of the OPT model (phases.ts) in blocks of about four
// weeks, every block builds up and ends lighter when another one follows, core first, then the big lifts, then the
// small ones, about an hour with warm-up and cool-down. The exercises are well-known ones, chosen per movement, by the
// material, the level and the body parts to spare; within a block they stay the same so you can progress on them.
import type { Phase } from './phases.ts';
import { type Load, clash } from './rest.ts';
import { MOST_LANDINGS, type Stage, type Way, landings, isJump, jumpDays, jumpOf, jumpsFor, stageOf } from './plyo.ts';
import { DRILLS, MOST_METRES, type Room, isSprint, metres, sprintOf, sprintsFor } from './sprint.ts';
import { type TimedRow, SIX, fitTime, isLift, timeOption, workoutMinutes } from './session-time.ts';
import type { Say } from './running.ts';

export type GymGoal = 'fit' | 'cardio' | 'restart' | 'senior' | 'fat_loss' | 'muscle' | 'athletic' | 'glutes' | 'upper' | 'core' | 'posture' | 'strength' | 'power' | 'jump' | 'speed' | 'speed_jump' | 'runner' | 'cyclist' | 'team_sport' | 'hyrox';
export const GYM_GOALS: GymGoal[] = ['fit', 'cardio', 'restart', 'senior', 'fat_loss', 'athletic', 'muscle', 'glutes', 'upper', 'core', 'posture', 'strength', 'power', 'jump', 'speed', 'speed_jump', 'runner', 'cyclist', 'team_sport', 'hyrox'];
export type Gear = 'gym' | 'dumbbells' | 'kettlebell' | 'bands' | 'pull_up_bar' | 'barbell' | 'bench' | 'box' | 'medicine_ball' | 'trx' | 'fitball';   // gym: everything
export type GymInput = { goal: GymGoal; level: 1 | 2 | 3; weeks: number; days: number[]; minutes: number; gear: Gear[]; injuries: string; seed?: number; sex?: string | null; begin?: Begin | null; test?: boolean; room?: Room };   // injuries: k knee, e ankle, s shoulder, p wrist, r lower back, j no jumping
/** How it starts. base: four calm weeks first (new, after a break or with pain). on: straight after another program, so one calm week and then on. Empty: the level decides. */
export type Begin = 'base' | 'on';
export type GymRow = TimedRow & { rpe: number | null; tempo: string | null; notes: string; group_label: string | null };
export type GymSession = { day: number; title: string; minutes: number; items: GymRow[] };
export type GymWeek = { week: number; phase: Phase; light: boolean; test?: boolean; sets: number; sessions: GymSession[] };
export type GymPlan = { weeks: GymWeek[]; warnings: Say[] };
export const GYM_WEEKS = [4, 6, 8, 10, 12, 16] as const;
export const GEAR_OF: Record<Gear, string> = { gym: 'gdkbpc', dumbbells: 'd', kettlebell: 'k', bands: 'b', pull_up_bar: 'p', barbell: 'h', bench: 'n', box: 'x', medicine_ball: 'm', trx: 't', fitball: 'f' };   // c: cable, ball, TRX …: only in a gym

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
  row2: [['Chest-supported row', 'g', '', 1], ['One-arm dumbbell row', 'gd', '', 1, PA], ['Inverted row', 'p', 'p', 1], ['Barbell row', 'h', 'r', 2], ['Band pull-apart', 'b', '', 1], ['Superman', '', 'r', 1]],
  pull: [['Pull-ups', 'gp', 's', 2], ['Lat pulldown', 'c', '', 1], ['Pull-up met hulp', 'g', 's', 1], ['Pull-up met hulpband', 'p', 's', 1], ['Lat pulldown met weerstandsband', 'b', '', 1], ['One-arm dumbbell row', 'd', '', 1, PA], ['Inverted row', 'p', 'p', 1], ['Barbell row', 'h', 'r', 2], ['Band pull-apart', 'b', '', 1], ['Superman', '', 'r', 1]],
  vpush: [['Overhead press', 'g', 'srp', 2], ['Dumbbell shoulder press', 'gd', 's', 1], ['Shoulder press met weerstandsbanden', 'b', 's', 1], ['Pike push-up', '', 'sp', 1], ['Incline push-ups', '', '', 1]],
  vpush2: [['Dumbbell shoulder press', 'gd', 's', 1], ['Arnold press', 'gd', 's', 2], ['Shoulder press met weerstandsbanden', 'b', 's', 1], ['Pike push-up', '', 'sp', 1]],
  lunge: [['Bulgarian split squat', 'gdk', 'k', 2, PB], ['Reverse lunges', '', 'k', 1, PB], ['Step-ups', '', 'k', 1, PB], ['Glute bridge op één been', '', '', 1, PB]],
  lunge2: [['Walking lunges', '', 'k', 1, PB], ['Lateral lunges', '', 'k', 1, PB], ['Step-ups', '', 'k', 1, PB], ['Glute bridge op één been', '', '', 1, PB]],
  glute: [['Hip thrust', 'g', '', 1], ['Glute bridge op één been', '', '', 1, PB], ['Glute bridge', '', '', 1]],
  ham: [['Seated leg curl', 'g', '', 1], ['Lying leg curl', 'g', '', 1], ['Glute bridge', '', '', 1]],
  calf: [['Seated calf raise', 'g', '', 1], ['Single-leg calf raise', '', 'e', 1, PB]],
  biceps: [['Barbell curl', 'g', 'p', 1], ['Hammer curls', 'gd', '', 1]],
  triceps: [['Triceps pushdown', 'c', '', 1], ['Overhead triceps extension', 'gd', 's', 1], ['Dips', 'g', 's', 2]],
  lateral: [['Lateral raises', 'gd', 's', 1], ['Band pull-apart', 'b', '', 1]],
  rear: [['Face pull', 'c', '', 1], ['Band pull-apart', 'b', '', 1]],
  abduct: [['Abductorentoestel', 'g', '', 1], ['Zijwaartse band walk', 'b', '', 1, PK], ['Clamshell met miniband', 'b', '', 1, PK], ['Heupabductie met gestrekt been', '', '', 1, PB]],
  kick: [['Kickback aan de kabel op één been', 'c', '', 1, PB], ['Glute kickback', '', 'p', 1, PB]],
  back: [['Back extensions', 'g', 'r', 1], ['Superman', '', 'r', 1], ['Bird dog', '', 'p', 1, PK]],
  cuff: [['Externe rotatie aan de kabel', 'c', 's', 1, PA], ['Externe rotatie met weerstandsband', 'b', 's', 1, PA], ['Wall slides', '', 's', 1]],
  mobility: [['Open boek (thoracale rotatie)', '', '', 1, PK], ['Kat-koe', '', 'p', 1], ['Wall slides', '', 's', 1]],
  balance: [['Balans op één been', '', 'e', 1, PB], ['Step-ups', '', 'k', 1, PB]],
  carry: [['Farmers carry', 'gdk', 'r', 1], ['Mountain climbers', '', 'sp', 1]],
  nordic: [['Nordic hamstring curls', 'g', '', 2], ['Seated leg curl', 'g', '', 1], ['Glute bridge op één been', '', '', 1, PB]],
  adduct: [['Copenhagen plank', '', 'ks', 2, PK], ['Adductorentoestel', 'g', '', 1], ['Heupadductie in zijlig', '', '', 1, PB]],
  throw: [['Medicijnbal slam', 'c', 's', 1], ['Power clean', 'g', 'rkp', 3], ['Dumbbell push press', 'gd', 's', 2], ['Kettlebell swings', 'gk', 'r', 1], ['Plyo push-up', '', 'sp', 3]],
  crawl: [['Bear crawl', '', 'sp', 1], ['Mountain climbers', '', 'sp', 1], ['Dead bug', '', '', 1, PK]],
};
// More of the same movement, to take turns with the ones above. Kept apart, so what comes first (and what is left when there
// is little material) stays as it was.
const MORE: Record<string, Ex[]> = {
  squat2: [['Hack squat', 'g', 'k', 2], ['Box squat', 'g', 'kr', 2]], hinge2: [['Pull-through', 'c', 'r', 1], ['Sumo deadlift', 'g', 'r', 2]],
  hpush2: [['Chest press machine', 'g', 's', 1], ['Floor press met dumbbells', 'gd', 's', 1], ['Incline bench press', 'g', 'sp', 2]], row2: [['Seated row machine', 'g', '', 1], ['T-bar row', 'g', 'r', 2]],
  vpush2: [['Shoulder press machine', 'g', 's', 1]], pull: [['Close-grip lat pulldown', 'c', '', 1]], lunge: [['Dumbbell split squat', 'gd', 'k', 1, PB], ['Dumbbell lunges', 'gd', 'k', 1, PB], ['Barbell step-ups', 'g', 'k', 2, PB]],
  glute: [['Barbell glute bridge', 'g', '', 1], ['Pull-through', 'c', 'r', 1]], ham: [['Leg curl op fitbal', 'c', '', 1]], calf: [['Standing calf raise machine', 'g', 'e', 1], ['Kuitpress op de beenpers', 'g', 'e', 1]],
  biceps: [['Cable curl', 'c', '', 1], ['Preacher curl', 'g', 'p', 2]], triceps: [['Rope triceps pushdown', 'c', '', 1], ['Close-grip bench press', 'g', 'sp', 2], ['Skull crusher met EZ-stang', 'g', 'sp', 2]],
  lateral: [['Cable lateral raise', 'c', 's', 1], ['Lateral raise machine', 'g', 's', 1]], rear: [['Rear delt fly', 'gd', 's', 1], ['Reverse fly machine', 'g', 's', 1]], carry: [['Suitcase carry', 'gdk', 'r', 1, PK]],
};
// The core has five jobs: not arching (front), not bending sideways (side), turning or not turning (turn), curling up (curl)
// and the back. They take turns, so a week trains all of them. STILL: the trunk stays still, for the first phase (as in the
// course) and for the gentle goals; MOVE is added from the second phase on.
type Job = 'front' | 'turn' | 'side' | 'curl' | 'back';
const JOBS: Job[] = ['front', 'turn', 'side', 'curl', 'back'];
const STILL: Record<Job, Ex[]> = {
  front: [['Dead bug', '', '', 1, PK], ['Plank', '', 's', 1], ['Plank shoulder taps', '', 'sp', 1, PK], ['Hollow hold', '', 'r', 2]],
  turn: [['Pallof press', 'cb', '', 1, PK], ['Bird dog', '', 'p', 1, PK], ['Pallof press met rotatie', 'c', 's', 2, PK]],
  side: [['Zijplank op de knieën', '', 's', 1, PK], ['Suitcase carry', 'gdk', 'r', 1, PK], ['Zijplank', '', 's', 1, PK]],
  curl: [], back: [['Glute bridge met marcheren', '', '', 1, PK], ['Superman', '', 'r', 1]],
};
const MOVE: Record<Job, Ex[]> = {
  front: [['Knieën intrekken op een fitbal', 'c', 'sp', 2], ['Ab wheel rollout', 'c', 'rs', 2], ['Fallout aan de TRX', 'c', 'rs', 3], ['Hollow rocks', '', 'r', 3], ['Plank punches', '', 'sp', 2, PK]],
  turn: [['Staande houthakker aan de kabel', 'c', 'r', 1, PK], ['Staande lift aan de kabel (van laag naar hoog)', 'c', 'r', 1, PK], ['Fietscrunch', '', 'r', 1, PK], ['Elleboog naar knie', '', 'r', 1, PK], ['Russian twist', 'gd', 'r', 2, PK]],
  side: [['Zijwaarts buigen met dumbbell', 'gd', 'r', 1, PK], ['Zijbrug met heupabductie', '', 's', 2, PK], ['Afwisselend hielen tikken', '', 'r', 1, PK]],
  curl: [['Reverse crunch', '', 'r', 1], ['Cable crunch', 'c', 'r', 1], ['Crunch op een fitbal', 'c', 'r', 1], ['Hanging knee raises', 'p', 's', 2], ['Crunches', '', 'r', 1], ['Schaarbewegingen met de benen', '', 'r', 2], ['Reverse crunch aan de TRX', 'c', 'rsp', 3], ['Hanging leg raises', 'p', 'rs', 3]],
  back: [['Back extensions', 'g', 'r', 1], ['Rugstrekking op een fitbal', 'c', 'r', 1], ['Omgekeerde plank met been heffen', '', 'sp', 2, PK]],
};
// phase 2: straight after the strength exercise, the same movement in a less stable position
const STABLE: Record<string, Ex[]> = {
  squat: [['Step-ups', '', 'k', 1, PB], ['Reverse lunges', '', 'k', 1, PB], ['Lateral lunges', '', 'k', 1, PB], ['Glute bridge op één been', '', '', 1, PB]], hinge: [['Single-leg deadlift', '', 'r', 3, PB], ['Glute bridge op één been', '', '', 1, PB]],
  // no partner that fits (material, injury)? Then the lift stands on its own: bird dogs belong to the core work, not after a press
  hpush: [['Push-ups', '', 'p', 1], ['Push-up op een fitbal', 'c', 'ps', 2]], row: [['TRX row', 'c', '', 1], ['Face pull', 'c', '', 1]], pull: [['TRX row', 'c', '', 1], ['Face pull', 'c', '', 1]],
  vpush: [['Shoulder press met één dumbbell', 'gd', 's', 1, PA]],
};
// phase 5: straight after the heavy exercise, an explosive one
const FAST: Record<string, Ex[]> = {
  squat: [['Box jumps', 'g', 'kej', 1], ['Squat jumps', '', 'kej', 1], ['Skater jumps', '', 'kej', 1, PK]], hinge: [['Broad jumps', '', 'kej', 1], ['Kettlebell swings', 'gk', 'r', 1], ['Pogo jumps', '', 'kej', 1]],
  hpush: [['Medicijnbal slam', 'c', 's', 1]], vpush: [['Medicijnbal slam', 'c', 's', 1]], row: [], pull: [],
};

// Outside a gym: what these need exactly, in the letters of GEAR_OF. Every letter of one of the options has to be there.
const AT_HOME: Record<string, string[]> = {
  'Back squat': ['h'], 'Front squat': ['h'], 'Box squat': ['hn', 'hx'], Deadlift: ['h'], 'Sumo deadlift': ['h'], 'Roemeense deadlift': ['h'], 'Hip thrust': ['hn'], 'Barbell glute bridge': ['h'], 'Barbell step-ups': ['hn', 'hx'],
  'Bench press': ['hn'], 'Close-grip bench press': ['hn'], 'Overhead press': ['h'], 'Barbell row': ['h'], 'Barbell curl': ['h'], 'Incline dumbbell press': ['dn'], 'Chest-supported row': ['dn'],
  'Dumbbell bench press': ['d'], 'Floor press met dumbbells': ['dn'],   // without a bench the bench press becomes the floor press, see add()
  'Box jumps': ['x'], 'Depth jumps': ['x'], 'Medicijnbal slam': ['m'], 'TRX row': ['t'], 'Fallout aan de TRX': ['t'], 'Reverse crunch aan de TRX': ['t'],
  'Push-up op een fitbal': ['f'], 'Knieën intrekken op een fitbal': ['f'], 'Crunch op een fitbal': ['f'], 'Rugstrekking op een fitbal': ['f'], 'Leg curl op fitbal': ['f'],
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
const SPLIT: Record<number, Day[]> = { 2: FULL.slice(0, 2), 3: FULL, 4: [UA, LA, UB, LB], 5: [UA, LA, PUSH, PULL, { ...LB, t: 'Benen' }], 6: [PUSH, PULL, LEGS, PUSH, PULL, { ...LB, t: 'Benen' }] };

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
const NO_MACHINE = /machine|^(hack squat|kuitpress op de beenpers|close-grip lat pulldown|leg press|seated leg curl|lying leg curl|seated calf raise|seated cable row|lat pulldown|chest-supported row)$/i;
// Building muscle: arms and calves get their own sets every week. Biceps and triceps on one day take turns (a superset), so it costs little time.
const MU = (d: Day, ...more: string[]): Day => ({ ...d, more });
const MUA = MU(UA, 'biceps', 'triceps', 'lateral', 'pull'), MUB = MU(UB, 'triceps', 'biceps', 'rear', 'row2'), MLA = MU(LA, 'calf', 'ham', 'glute'), MLB = MU(LB, 'calf', 'glute', 'ham');
const MPUSH = MU(PUSH, 'triceps', 'lateral', 'vpush2'), MPULL = MU(PULL, 'biceps', 'rear', 'lateral'), MLEGS = MU(LEGS, 'calf', 'ham', 'glute'), MFULL = [MU(FULL[0], 'biceps', 'triceps', 'calf', 'hinge2'), MU(FULL[1], 'triceps', 'biceps', 'calf', 'lunge'), MU(FULL[2], 'biceps', 'triceps', 'calf', 'lateral')];
// strong legs that push, and hamstrings that can take a sprint
const SPRINTER: Record<number, Day[]> = { 2: full([['squat', 'hinge2', 'row'], ['nordic', 'calf', 'hpush']], [['hinge', 'lunge', 'pull'], ['nordic', 'glute', 'vpush2']]), 3: full([['squat', 'hinge2', 'row'], ['nordic', 'calf', 'hpush']], [['hinge', 'lunge', 'pull'], ['nordic', 'glute', 'vpush2']], [['squat2', 'glute', 'row2'], ['nordic', 'calf', 'hpush2']]) };
for (const n of [4, 5, 6]) SPRINTER[n] = SPLIT[n].map((d) => (d.main.includes('squat') || d.main.includes('hinge') ? { ...d, more: ['nordic', ...d.more.filter((x) => x !== 'nordic' && x !== 'ham')] } : d));
const OWN_WEEK: Partial<Record<GymGoal, Record<number, Day[]>>> = {
  glutes: { 2: [GA, GB], 3: [GA, UA, GB], 4: [GA, UA, GB, UB], 5: [GA, UA, GB, UB, GC], 6: [GA, UA, GB, UB, GC, UA] },
  muscle: { 2: MFULL.slice(0, 2), 3: MFULL, 4: [MUA, MLA, MUB, MLB], 5: [MUA, MLA, MPUSH, MPULL, { ...MLB, t: 'Benen' }], 6: [MPUSH, MPULL, MLEGS, MPUSH, MPULL, { ...MLB, t: 'Benen' }] },
  upper: { 2: [{ ...UA, more: ['squat', 'biceps', 'triceps', 'lateral'] }, { ...UB, more: ['hinge2', 'triceps', 'biceps', 'rear'] }], 3: [MUA, LA, MUB], 4: [MUA, LA, MUB, ARMS], 5: [MPUSH, MPULL, LEGS, MUA, ARMS], 6: [MPUSH, MPULL, LEGS, MPUSH, MPULL, ARMS] },
  posture: { 2: full([['row', 'hinge2', 'hpush'], ['rear', 'cuff', 'lunge', 'back']], [['pull', 'squat', 'row2'], ['cuff', 'rear', 'glute', 'vpush2']]), 3: full([['row', 'hinge2', 'hpush'], ['rear', 'cuff', 'lunge', 'back']], [['pull', 'squat', 'row2'], ['cuff', 'rear', 'glute', 'vpush2']], [['row2', 'hinge', 'hpush2'], ['back', 'rear', 'lunge2']]),
    4: [HA, LA, HB, LB], 5: [HA, LA, HB, LB, HA], 6: [HA, LA, HB, LB, HA, LA] },
  jump: { 2: full([['squat', 'hinge2', 'row'], ['calf', 'hpush', 'ham']], [['hinge', 'lunge', 'pull'], ['calf', 'vpush2', 'glute']]), 3: full([['squat', 'hinge2', 'row'], ['calf', 'hpush', 'ham']], [['hinge', 'lunge', 'pull'], ['calf', 'vpush2', 'glute']], [['squat2', 'glute', 'hpush2'], ['calf', 'lunge2', 'row2']]) },
  speed: SPRINTER, speed_jump: SPRINTER,
  runner: { 2: ENDURE.slice(0, 2), 3: ENDURE }, cyclist: { 2: ENDURE.slice(0, 2), 3: ENDURE },
  team_sport: { 2: full([['squat', 'hinge2', 'row'], ['nordic', 'hpush', 'adduct', 'calf']], [['hinge', 'lunge', 'pull'], ['adduct', 'vpush', 'nordic']]), 3: full([['squat', 'hinge2', 'row'], ['nordic', 'hpush', 'adduct', 'calf']], [['hinge', 'lunge', 'pull'], ['adduct', 'vpush', 'nordic']], [['squat2', 'hpush2', 'row2'], ['nordic', 'lunge2', 'adduct']]) },
  athletic: { 2: ATHLETE.slice(0, 2), 3: ATHLETE, 4: [AL, AU, BL, BU], 5: [AL, AU, BL, BU, ATHLETE[2]], 6: [AL, AU, ATHLETE[2], BL, BU, ATHLETE[0]] },
  hyrox: { 2: full([['squat', 'hinge2', 'row'], ['carry', 'lunge2', 'hpush']], [['hinge', 'lunge2', 'pull'], ['carry', 'vpush', 'calf']]), 3: full([['squat', 'hinge2', 'row'], ['carry', 'lunge2', 'hpush']], [['hinge', 'lunge2', 'pull'], ['carry', 'vpush', 'calf']], [['squat2', 'hpush2', 'row2'], ['carry', 'lunge', 'glute']]) },
};
// ── rest: never the same muscles two days in a row ──
const PART: Record<string, Load> = { squat: 'legs', hinge: 'legs', lunge: 'legs', glute: 'legs', ham: 'legs', hpush: 'push', vpush: 'push', row: 'pull', pull: 'pull' };
const partsOf = (d: Day): Load[] => [...new Set(d.main.map((s) => PART[s.replace(/[23]$/, '')]).filter(Boolean))];
const apart = (a: number, b: number) => { const x = Math.abs(a - b); return Math.min(x, 7 - x); };
/** How many pairs of days in a row (also from Sunday to Monday) ask the same of the body. */
export const backToBack = (week: Day[], days: number[]): number => { let n = 0; week.forEach((a, i) => week.forEach((b, j) => { if (j > i && apart(days[i], days[j]) === 1 && clash(partsOf(a), partsOf(b))) n++; })); return n; };
/** The best order of these days: as they were made when that gives enough rest, otherwise the order closest to it. */
function inOrder(week: Day[], days: number[]): { week: Day[]; n: number } {
  let best = week, low = backToBack(week, days);
  const walk = (got: Day[], left: Day[], moved: number) => {
    if (low === 0) return;
    if (!left.length) { const c = backToBack(got, days); if (c < low) { low = c; best = got; } return; }
    left.forEach((x, i) => walk([...got, x], left.filter((_, j) => j !== i), moved + i));
  };
  if (low) walk([], week, 0);
  return { week: best, n: low };
}
/** The days of the week for somebody who trains on these weekdays. Days in a row take turns between upper and lower body; a day on its own is for the whole body. */
function weekFor(goal: GymGoal, plain: Day[], days: number[]): { week: Day[]; changed: boolean } {
  const first = inOrder(plain, days);
  if (!first.n) return { week: first.week, changed: first.week !== plain };
  const four = OWN_WEEK[goal]?.[4] ?? SPLIT[4], ups = four.filter((d) => !partsOf(d).includes('legs')).slice(0, 2), lows = four.filter((d) => partsOf(d).length === 1 && partsOf(d)[0] === 'legs'), whole = OWN_WEEK[goal]?.[3]?.filter((d) => partsOf(d).length === 3) ?? [];
  const up = ups.length ? ups : [UA, UB], low = lows.length ? lows : [LA, LB], full = whole.length ? whole : FULL, n = { u: 0, l: 0, f: 0 };
  const out: (Day | null)[] = days.map(() => null), next = (i: number) => days.findIndex((d) => d === (days[i] % 7) + 1), start = days.map((_, i) => i).filter((i) => !days.includes(((days[i] + 5) % 7) + 1));
  const take = (k: 'u' | 'l' | 'f') => { const l = k === 'u' ? up : k === 'l' ? low : full; return l[n[k]++ % l.length]; };
  for (const s of start) {
    const run = [s]; for (let i = next(s); i >= 0 && i !== s; i = next(i)) run.push(i);
    if (run.length === 1) { out[s] = take('f'); continue; }
    let k: 'u' | 'l' = goal === 'glutes' || goal === 'runner' || goal === 'cyclist' || (goal !== 'upper' && n.l < n.u) ? 'l' : 'u';
    for (const i of run) { out[i] = take(k); k = k === 'u' ? 'l' : 'u'; }
  }
  const week = out.map((d, i) => d ?? plain[i]);
  return backToBack(week, days) < first.n ? { week, changed: true } : { week: first.week, changed: first.week !== plain };
}
const OWN_SLOT = ['abduct', 'kick', 'rear', 'cuff', 'calf', 'nordic', 'adduct', 'carry', 'crawl'];
const GENTLE: GymGoal[] = ['restart', 'senior', 'posture'], GROW: GymGoal[] = ['muscle', 'glutes', 'upper'], FASTER: GymGoal[] = ['power', 'jump', 'speed', 'speed_jump', 'team_sport'], SPRINTS: GymGoal[] = ['speed', 'speed_jump'], LIFT: GymGoal[] = ['strength', 'runner', 'cyclist'], JUMPS: GymGoal[] = ['power', 'jump', 'team_sport', 'runner', 'athletic', 'speed', 'speed_jump'];
// the direction that counts most for the goal comes first
const WAYS: Partial<Record<GymGoal, Way[]>> = { power: ['up', 'far', 'side'], jump: ['up', 'far'], speed: ['far', 'side'], speed_jump: ['up', 'far'], team_sport: ['side', 'far', 'up'], runner: ['far', 'side'], athletic: ['up', 'side', 'far'] };

// ── the phases ───────────────────────────────────────────────────────────────────────────────────────────
type Seq = Record<1 | 2 | 3, Phase[]>;
const BASIC: Seq = { 1: [1, 2, 2, 2], 2: [1, 2, 2, 2], 3: [1, 2, 2, 3] }, SIZE: Seq = { 1: [1, 2, 3, 3], 2: [1, 2, 3, 3], 3: [2, 3, 3, 4] }, SPEED: Seq = { 1: [1, 2, 5, 5], 2: [1, 2, 4, 5], 3: [2, 4, 5, 5] };
const SLOW: Seq = { 1: [1, 1, 2, 2], 2: [1, 1, 2, 2], 3: [1, 1, 2, 2] }, ENDURANCE: Seq = { 1: [1, 2, 2, 2], 2: [1, 2, 2, 2], 3: [1, 2, 2, 2] }, SUPPORT: Seq = { 1: [1, 2, 2, 4], 2: [1, 2, 4, 5], 3: [2, 4, 4, 5] };
const SEQ: Record<GymGoal, Seq> = {
  fit: BASIC, fat_loss: BASIC, core: BASIC, cardio: ENDURANCE, hyrox: ENDURANCE, restart: SLOW, posture: SLOW, senior: { 1: [1, 1, 2, 2], 2: [1, 2, 2, 2], 3: [1, 2, 2, 3] },
  athletic: { 1: [1, 2, 3, 5], 2: [2, 3, 4, 5], 3: [2, 3, 4, 5] }, muscle: SIZE, glutes: SIZE, upper: SIZE, strength: { 1: [1, 2, 3, 4], 2: [1, 2, 4, 4], 3: [2, 3, 4, 4] }, runner: SUPPORT, cyclist: SUPPORT, power: SPEED, jump: SPEED, speed: SPEED, speed_jump: SPEED, team_sport: SPEED,
};
const LENGTHS: Record<number, number[]> = { 4: [4], 6: [3, 3], 8: [4, 4], 10: [3, 3, 4], 12: [4, 4, 4], 16: [4, 4, 4, 4] };
/** Goals where the start is not a choice: after a break and for posture the calm work is the program itself. */
export const OWN_START: GymGoal[] = ['restart', 'posture'];
/** The phases with the chosen start. Whoever did the base a short while ago does not do all of it again; whoever comes back from a break or has pain does. */
export function phasesWith(goal: GymGoal, level: 1 | 2 | 3, blocks: number, begin?: Begin | null): Phase[] {
  const p = phasesFor(goal, level, blocks);
  if (!begin || OWN_START.includes(goal)) return p;
  if (begin === 'base') return p[0] === 1 ? p : blocks === 1 ? [1] : blocks === 2 ? [1, 2] : [1, 2, ...p.slice(2)];
  if (p[0] !== 1) return p;
  let after = SEQ[goal][level].filter((x) => x !== 1);
  if (blocks > 2 && after[1] === 4 && after[2] === 4) after = [after[0], 3, 4, 4];   // not two heavy blocks in a row when there is room for muscle first
  return Array.from({ length: blocks }, (_, i) => after[Math.min(i, after.length - 1)]);
}
/** A test at the end: only for the goal to become stronger, after the heavy phase, with a barbell and nothing to spare. All the others simply train on. */
export const canTest = (o: Pick<GymInput, 'goal' | 'level' | 'weeks' | 'gear' | 'injuries' | 'begin'>) => o.goal === 'strength' && (o.gear.includes('gym') || o.gear.includes('barbell') && o.gear.includes('bench')) && !o.injuries && phasesWith(o.goal, o.level, (LENGTHS[o.weeks] ?? [4, 4]).length, o.begin).at(-1) === 4;
const TESTED = /^(Back squat|Bench press|Deadlift)$/;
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
const HOLD = /^(plank|zijplank|zijplank op de knieën|suitcase carry|hollow hold|copenhagen plank|balans op één been|farmers carry|mountain climbers|bear crawl)$/i, NORDIC = /^nordic/i, TWO = /[23]$/;

/** What takes turns per block: exercises with weight when there is any, never a band next to dumbbells. */
function turns(slot: string, can: (e: Ex) => boolean): Ex[] {
  const l = POOL[slot].slice(0, slot === 'lateral' || slot === 'nordic' ? 1 : slot === 'crawl' ? 2 : 3).filter(can), w = l.filter((e) => e[1]);
  return w.length ? [...w, ...(MORE[slot] ?? []).filter(can)] : l;
}

// Exercises with your whole body weight on the arms ask much more of most women: less muscle in the upper body, and no lighter
// setting. They come one level later; until then the pool gives the same movement with a weight that can be chosen.
// From 55 and after a break: nothing with the head down or all the body weight on the wrists; the wall or a bench does the same.
const STEEP = /^(Pike push-up|Push-ups|Mountain climbers|Bear crawl)$/;
const LATER: Record<string, 2 | 3> = { 'Pull-ups': 3, Dips: 3, 'Push-ups': 2, 'Push-up op een fitbal': 3, 'Pike push-up': 2, 'Overhead press': 3, 'Hanging knee raises': 3 };
const KIN: Record<string, Ex[]> = {
  squat2: [['Front squat', 'g', 'krp', 3], ['Box squat', 'g', 'kr', 2]], hpush2: [['Close-grip bench press', 'g', 'sp', 2], ['Incline bench press', 'g', 'sp', 2]], hinge2: [['Roemeense deadlift', 'g', 'r', 2]],
};

/** The goals a pull-up belongs to. Everybody else pulls down a bar or a band. */
export const PULL_UP: GymGoal[] = ['athletic', 'muscle', 'strength', 'team_sport', 'hyrox'];
// to come to six exercises when material or an injury leaves too few
const SPARE = ['glute', 'calf', 'back', 'row2', 'hpush2', 'abduct', 'lateral', 'lunge2', 'squat2', 'cuff', 'balance'];

export function gymPlan(o: GymInput): GymPlan {
  const weeks = (GYM_WEEKS as readonly number[]).includes(o.weeks) ? o.weeks : 8, len = LENGTHS[weeks], phases = phasesWith(o.goal, o.level, len.length, o.begin), calmStart = o.begin === 'on' && !OWN_START.includes(o.goal) && phases[0] !== 1, testing = o.test !== false && canTest({ ...o, weeks });
  const days = [...new Set(o.days)].filter((d) => d >= 1 && d <= 7).sort((a, b) => a - b).slice(0, 6), light = !['gym', 'dumbbells', 'barbell'].some((x) => o.gear.includes(x as Gear));
  // without weights there are too few pulling exercises for a day of its own: upper and lower body take turns
  const few = !o.gear.includes('gym') && !['barbell', 'bench', 'dumbbells'].every((x) => o.gear.includes(x as Gear)) && (!OWN_WEEK[o.goal]?.[days.length] || o.goal === 'muscle');   // with only dumbbells too
  const plain = (light || few) && days.length > 4 && o.goal !== 'glutes' && o.goal !== 'posture' ? [UA, LA, UB, LB, UA, LB].slice(0, days.length) : OWN_WEEK[o.goal]?.[days.length] ?? SPLIT[days.length] ?? FULL.slice(0, 2);
  const { week: split, changed } = weekFor(o.goal, plain, days);
  const gear = new Set(o.gear.flatMap((g) => [...GEAR_OF[g]])), home = !o.gear.includes('gym'), seed = o.seed ?? 0, out: GymWeek[] = [];
  const there = (e: Ex) => (home && AT_HOME[e[0]] ? AT_HOME[e[0]].some((l) => [...l].every((x) => gear.has(x))) : !e[1] || [...e[1]].some((x) => gear.has(x))) || SPRINTS.includes(o.goal) && NORDIC.test(e[0]);   // sprinting asks for strong hamstrings: this one works at home too, with the feet held

  const arms = o.goal === 'muscle' || o.goal === 'upper', special = !!OWN_WEEK[o.goal] && !arms;   // one superset less, so there is room for what makes this goal special
  // how often an exercise came already, so the one that waited longest goes next: over the days of a week and over the blocks
  const seen = new Map<string, number>(), times = (e: Ex) => seen.get(e[0]) ?? 0;
  let week = 0, job = seed, close = false;
  phases.forEach((phase, b) => {
    const easy = o.goal === 'senior' || o.goal === 'restart';
    const level = easy ? (o.goal === 'restart' && b === 0 ? 1 : Math.min(2, o.level)) : Math.min(3, o.level + (o.level === 1 && b >= 1 ? 1 : 0)), n = len[b], follows = b < phases.length - 1;
    // a pull-up is a hard exercise: only for the advanced, and only for the goals that ask for it. The versions with help too belong to those goals.
    const pullUp = (x: string) => (x === 'Pull-ups' ? PULL_UP.includes(o.goal) && o.level === 3 && phase > (o.sex === 'female' ? 2 : 1) : x === 'Pull-up met hulp' ? o.goal === 'athletic' : x !== 'Pull-up met hulpband' || PULL_UP.includes(o.goal) && gear.has('b'));
    const can = (e: Ex) => !(easy && STEEP.test(e[0])) && !(o.goal === 'athletic' && NO_MACHINE.test(e[0])) && there(e) && ![...e[2]].some((x) => o.injuries.includes(x)) && Math.max(e[3], o.sex === 'female' ? LATER[e[0]] ?? 1 : 1) <= level && pullUp(e[0]);
    // the exercises of this block: the big lifts stay the same through the program, the small ones change per block
    const kinds = (d: Day) => new Set([...d.main, ...d.more].flatMap((x) => POOL[x].filter(can).slice(0, 1).map((e) => e[0]))).size;
    // next to another training day a short upper body day is better than the whole body twice in a row
    const next2 = (di: number) => days.some((d) => apart(d, days[di]) === 1);
    const chosen = split.map((x, di) => (kinds(x) >= (next2(di) ? 2 : 4) ? x : FULL[di % 3]));
    if (backToBack(chosen, days)) close = true;
    const springy = jumpDays(days, chosen.map((d) => partsOf(d).includes('legs')));
    const sessions = chosen.map((d, di) => {   // too little possible (material, injuries): the whole body instead
      const used = new Set<string>();
      const take = (e: Ex | null) => { if (e) { used.add(e[0]); seen.set(e[0], times(e) + 1); } return e; };
      const next = (list: Ex[], from = 0): Ex | null => { const l = list.filter((e) => can(e) && !used.has(e[0])); return take(l.map((e, i) => ({ e, n: times(e), i: (i - (from % l.length) + l.length) % l.length })).sort((x, y) => x.n - y.n || x.i - y.i)[0]?.e ?? null); };
      const get = (slot: string, list: Ex[], turn: number): Ex | null => { const l = list.filter((e) => can(e) && !used.has(e[0])); return take(l.length ? l[turn % l.length] : null); };
      // the second push or pull day gets other exercises (again); a second leg day with other movements starts with its own first one
      // for strength the third day keeps to the squat, bench and deadlift family, lighter and for more reps
      const kin = o.goal === 'strength' && o.level > 1 && phase >= 3 ? KIN : null;
      const mains = d.main.map((slot) => { const again = split.slice(0, di).filter((x) => x.t === d.t && x.main.includes(slot)).length; return { slot, e: kin?.[slot]?.some((e) => can(e) && !used.has(e[0])) ? get(slot, kin[slot], 0) : TWO.test(slot) && b > 0 ? next(turns(slot, can)) ?? get(slot, POOL[slot], 0) : get(slot, POOL[slot], TWO.test(slot) ? again : phase === 1 && slot !== 'row' && slot !== 'pull' ? 0 : again) }; }).filter((x): x is { slot: string; e: Ex } => !!x.e);
      const extra = d.more.map((slot) => ({ slot, e: next(turns(slot, can), seed) ?? get(slot, POOL[slot], 0) })).filter((x): x is { slot: string; e: Ex } => !!x.e);
      const pairs = phase === 2 || phase === 5 ? mains.slice(0, special || arms || o.level === 1 && phase === 5 ? 1 : 2).map((m) => { const map = phase === 2 ? STABLE : FAST; return next((map[m.slot.replace(TWO, '')] ?? []).filter((e) => springy.has(di) || !isJump(e[0]))); }) : [];
      // the core changes halfway through a block too: with so many good exercises there is no need to do the same four weeks long
      const calm = phase === 1 || GENTLE.includes(o.goal);
      const from = (j: Job) => (calm ? STILL[j] : [...MOVE[j], ...STILL[j]]), jobs = JOBS.filter((j) => from(j).some(can));
      // the first one of a workout always gets a place, the others only when there is time: so the first ones take turns over all the jobs
      const pick = (half: number) => { const l: Ex[] = [], at = job + di + half * split.length; for (let k = 0; jobs.length && k < jobs.length * 3 && l.length < (o.goal === 'core' ? 4 : 2); k++) { const e = next(from(jobs[(at + 2 * k + (jobs.length % 2 ? 0 : k >> 1)) % jobs.length]), seed); if (e) l.push(e); if (e && l.length > 1 && o.goal !== 'core') seen.set(e[0], times(e) - 0.5); } return l; };
      const core = [pick(0), pick(1)];
      // jumps: on days with 48 hours in between; on the other days a throw or a swing, when there is something to throw
      // for speed the days take turns: accelerating, then top speed with a jump. For speed and jumping: a sprint day, then a jump day with a few short sprints
      const fast = SPRINTS.includes(o.goal), turn = [...springy].sort((x, y) => x - y).indexOf(di), odd = (springy.size === 1 ? b : turn) % 2 === 1;
      const runs = fast && turn >= 0 && (turn < 2 || o.level > 1);
      const leap = JUMPS.includes(o.goal) && springy.has(di) && (!fast || springy.size === 1 || odd && turn < 2), blocks = phases.slice(0, b).filter((x) => x !== 1).length, far = stageOf(o.level, blocks, phase === 1), stage = (o.goal === 'runner' ? Math.min(2, far) : far) as Stage, ways: Way[] = o.goal === 'runner' && phase > 1 && di % 2 === 0 ? ['quick'] : WAYS[o.goal] ?? ['up'], at = b + di + seed;
      const jumps = (st: Stage, w: Way[]) => { const l = jumpsFor(st, w, (e) => can(e) && !used.has(e[0])); return take(l.map((e, i) => ({ e, n: times(e), i: (i - (at % l.length) + l.length) % l.length })).sort((x, y) => x.n - y.n || x.i - y.i)[0]?.e ?? null); };
      const hurl = () => { const l = turns('throw', can).filter((e) => !used.has(e[0])); return l.length ? get('throw', l, b + (di >> 1) + seed) : null; };
      const throwing = o.goal === 'athletic' && (/push/.test(d.main[0]) || split.length <= 3 && di % 2 === 1 && springy.size > 1);
      const jump = !JUMPS.includes(o.goal) ? null : phase === 5 ? (leap && stage === 3 && !throwing && ['power', 'jump', 'speed_jump'].includes(o.goal) ? jumps(3, o.level === 3 ? ['quick', 'up'] : ['up', 'far']) : null)
        : throwing && phase > 1 ? hurl() ?? (leap ? jumps(stage, ways) : null) : leap ? jumps(stage, ways) : phase > 1 && !runs ? hurl() : null;
      // some experience and a first block without a base: two weeks of landing, then the real jumps
      const later = leap && jump && jumpOf(jump[0]) && stage === 1 && phase > 1 && phase !== 5 && o.goal !== 'runner' ? jumps(2, ways) : null;
      // to jump higher or become more explosive: a second, quick one for the ankles
      const hop = leap && jump && phase > 1 && phase !== 5 && ['power', 'jump', 'speed_jump'].includes(o.goal) ? jumps(1, ['quick']) : null;
      const dash = (st: Stage) => { const both = o.goal === 'speed_jump'; return runs ? sprintsFor(st, !both && odd ? 'top' : 'start', o.room ?? 40, b + seed + (turn >> 1), odd || st === 1 ? 1 : 2, can) : []; };
      const sprints = dash(stage), sprintsLater = stage === 1 && phase > 1 ? dash(2) : sprints, drill = runs ? DRILLS.filter(can)[odd ? 1 : 0] ?? null : null;
      if (runs) [...sprints, ...sprintsLater].forEach((e) => used.add(e[0]));
      const pre = o.goal === 'posture' ? get('mobility', POOL.mobility, di) : o.goal === 'senior' ? get('balance', POOL.balance, 0) : null;
      if (special) extra.sort((x, y) => Number(OWN_SLOT.includes(y.slot)) - Number(OWN_SLOT.includes(x.slot)));
      const spare = [...SPARE.flatMap((x) => POOL[x]), ...JOBS.flatMap((j) => STILL[j]), ...JOBS.flatMap((j) => (calm ? [] : MOVE[j])), ...POOL.mobility].filter((e, i, l) => can(e) && !used.has(e[0]) && l.findIndex((x) => x[0] === e[0]) === i).slice(0, 5);
      return { title: d.t, mains, extra, pairs, core, jump, later, hop, sprints, sprintsLater, drill, pre, spare, hard: split.length <= 3 || di % 2 === 0 };   // never more than three hard conditioning blocks a week
    });

    job += 2 * split.length;
    const tested = new Set<string>();   // every lift is tested once, in the first workout of the week that has it
    const tests = sessions.map((s) => new Set(testing && !follows ? s.mains.map((m) => m.e[0]).filter((x) => TESTED.test(x) && !tested.has(x) && !!tested.add(x)) : []));

    const build = (s: (typeof sessions)[number], w: number, few: number, plus = 0): GymRow[] => {
      const settle = calmStart && b === 0 && w === 0, phase = settle ? 1 : phases[b], test = testing && !follows && w === n - 1, trial = tests[sessions.indexOf(s)];
      const core = s.core[w * 2 >= n && s.core[1].length >= s.core[0].length ? 1 : 0];
      const last = w === n - 1, light = last && follows || settle || test, at = settle ? 0 : light ? 3 : n === 3 ? (w === 0 ? 0 : 2) : Math.min(w, 2), D = DOSE[phase], sets = test ? 2 : D.sets[at];
      const effort = Math.max(5, Math.min(o.goal === 'senior' ? 7 : 9, D.rpe - (o.goal === 'restart' && b === 0 ? 1 : 0) + (settle ? 0 : light ? -1.5 : at === 0 ? 0 : at === 1 ? 0.5 : 1)));
      const rows: GymRow[] = [];
      const add = (e: Ex, k: Kind, label: string | null = null, first = false) => {
        const heavy = HEAVY.test(e[0]), leap = k === 'fast' ? jumpOf(e[0]) : null, dose: Dose = k === 'fast' ? { reps: leap ? leap.reps : phase === 5 ? [8, 10] : [5, 8], rest: leap ? Math.max(leap.rest, phase === 5 ? 90 : 0) : 90, tempo: null } : k === 'stable' ? { reps: [8, 12], rest: 60, tempo: '4/2/1' } : k === 'big' && phase >= 4 && !heavy ? D.mid : D[k as 'big'];
        const own = NORDIC.test(e[0]), free = settle && e[0] === 'Pull-ups', count = k === 'core' ? Math.min(3, sets) : k === 'fast' && !label ? (leap && (light || at === 0) ? 2 : 3) : (phase >= 4 && (k !== 'big' || !heavy) && !label) || k === 'small' ? Math.min(3, sets) : sets, hold = HOLD.test(e[0]);
        rows.push({ position: 0, exercise_name: home && !gear.has('n') && e[0] === 'Dumbbell bench press' ? 'Floor press met dumbbells' : e[0], group_label: label, sets: count, reps_min: hold ? null : own ? 4 : free ? 5 : dose.reps[0], reps_max: hold ? null : own ? 6 : free ? 8 : dose.reps[1], duration_s: hold ? 30 + 10 * Math.min(2, b) : null,
          rest_s: first ? 0 : dose.rest, tempo: hold || own ? null : dose.tempo, rpe: k === 'core' || k === 'fast' || hold ? null : k === 'small' ? Math.min(8, effort) : effort,
          notes: [home && own ? 'Klem je voeten onder iets zwaars dat niet kan schuiven, of laat iemand je enkels vasthouden.' : '', leap ? leap.e[4] : e[4], leap ? '' : k === 'fast' ? 'Zo snel mogelijk, met een zachte landing of controle.' : OWN_BODY.test(e[0]) && !hold ? 'Te zwaar of te licht? Kies een makkelijkere of moeilijkere versie.' : ''].filter(Boolean).join(' ') });
      };
      const runs = w * 2 >= n ? s.sprintsLater : s.sprints;
      rows.push(timed('Opwarming 10 min', 10, runs.length ? 'Rustig joggen, daarna beenzwaaien en lunges. Eindig met 3 versnellingen tot 80 %.' : 'Rustig opwarmen, daarna dynamische mobiliteit voor de spieren van vandaag.'));
      // sprints come first of all, with a full rest: a tired sprint is slow and asks too much of the hamstrings
      const quick = (e: Ex, count: number, reps: [number, number], rest: number) => rows.push({ position: 0, exercise_name: e[0], group_label: null, sets: count, reps_min: reps[0], reps_max: reps[1], duration_s: null, rest_s: rest, tempo: null, rpe: null, notes: e[4] ?? '' });
      if (s.drill) quick(s.drill, 2, [6, 8], 45);
      runs.forEach((e) => { const x = sprintOf(e[0])!; quick(e, light ? x.sets[0] : Math.min(x.sets[1], x.sets[0] + at), [1, 1], x.rest); });
      for (const r of [...rows].reverse()) while (metres(rows) > MOST_METRES[o.level] && sprintOf(r.exercise_name) && r.sets! > 2) r.sets!--;
      if (s.pre) add(s.pre, 'core');
      if (s.jump) add(s.later && w * 2 >= n ? s.later : s.jump, 'fast');   // jumping comes first, with fresh legs and a fresh trunk
      if (s.hop) add(s.hop, 'fast');
      if (o.goal === 'core') core.slice(0, 3).forEach((e) => add(e, 'core')); else if (core[0] && phase < 4) add(core[0], 'core');   // heavy or explosive work first, with a fresh trunk; the core comes after it
      let made = 0;
      s.mains.forEach((m, i) => { if (test && trial.has(m.e[0])) { add(m.e, 'big'); rows[rows.length - 1] = { ...rows[rows.length - 1], sets: 1, reps_min: 3, reps_max: 5, rpe: 9, rest_s: 180, notes: TEST_NOTE }; return; }
        const p = settle ? null : s.pairs[i], l = p ? 'ABC'[made++] : ''; if (p) { add(m.e, 'big', `${l}1`, true); add(p, phase === 2 ? 'stable' : 'fast', `${l}2`); } else add(m.e, i >= 2 && phase >= 4 || o.goal === 'strength' && TWO.test(m.slot) && phase >= 4 || test ? 'mid' : 'big'); });
      const extras = s.extra.slice(0, few), duo = arms && extras.some((m) => m.slot === 'biceps') && extras.some((m) => m.slot === 'triceps') ? 'ABC'[made] : '';
      extras.forEach((m) => add(m.e, ['biceps', 'triceps', 'lateral', 'rear', 'calf', 'ham', 'abduct', 'kick', 'cuff', 'back', 'adduct', 'nordic', 'carry', 'crawl'].includes(m.slot) ? 'small' : 'mid', duo && /ceps/.test(m.slot) ? `${duo}${extras.findIndex((x) => /ceps/.test(x.slot)) === extras.indexOf(m) ? 1 : 2}` : null, !!duo && extras.findIndex((x) => /ceps/.test(x.slot)) === extras.indexOf(m)));
      if (o.goal !== 'core' && phase >= 4 && core[0]) add(core[0], 'core');
      s.spare.slice(0, plus).forEach((e) => add(e, 'small'));
      if (few >= s.extra.length && core[o.goal === 'core' ? 3 : 1]) add(core[o.goal === 'core' ? 3 : 1], 'core');
      for (const r of [...rows].reverse()) if (landings(rows) > MOST_LANDINGS[o.level] && !r.group_label && (r.sets ?? 0) > 2 && jumpOf(r.exercise_name)) r.sets = 2;   // never too many landings in one workout
      const end = finish(o, phase, light, s.hard, sessions.indexOf(s)); if (end) rows.push(end);
      rows.push(timed('Cooldown 5 min', 5, 'Rustig uitstappen en de spieren van vandaag rekken.'));
      return rows.map((r, i) => ({ ...r, position: i }));
    };

    // as many small exercises as fit in an hour in the heaviest week; the same ones all block long
    const few = sessions.map((s) => { let k = s.extra.length; while (k > 0 && workoutMinutes(build(s, Math.min(2, n - 1), k), s.title) > 62 && build(s, Math.min(2, n - 1), k - 1).filter(isLift).length >= SIX) k--;
      if (!special) return k;
      const fits = (x: number) => x <= s.extra.length && Array.from({ length: n }, (_, w) => workoutMinutes(hour(build(s, w, x), s.title), s.title)).every((m) => m <= 63.5);
      for (const x of o.goal === 'glutes' || o.goal === 'team_sport' ? [2, 1] : [1]) if (k < x && fits(x)) return x;   // what makes the goal special always gets a place
      return k; });
    // always six exercises, and one or two more when there is a lot of time left
    const plus = sessions.map((s, i) => { let k = 0; const at = Math.min(2, n - 1); while (k < s.spare.length) { const r = build(s, at, few[i], k), l = r.filter(isLift).length; if (l >= SIX && (l >= SIX + 2 || workoutMinutes(r, s.title) >= 54)) break; k++; } return k; });
    for (let w = 0; w < n; w++) {
      week++;
      const settle = calmStart && b === 0 && w === 0, test = testing && !follows && w === n - 1, light = w === n - 1 && follows || settle || test;
      const made = sessions.map((s, i): GymSession => {
        let f = few[i], k = plus[i];   // the calm first week has no supersets: another small exercise instead
        while (build(s, w, f, k).filter(isLift).length < SIX && (f < s.extra.length || k < s.spare.length)) if (f < s.extra.length) f++; else k++;
        const trim = hour(build(s, w, f, k), s.title);
        const items = fitTime(trim, { title: s.title, kind: 'strength', notes: light ? 'Lichtere week.' : '' }, o.minutes).map((r, k) => ({ ...r, position: k }));
        return { day: days[i], title: s.title, minutes: timeOption(o.minutes), items: coolLast(items) };
      });
      out.push({ week, phase: settle ? 1 : phase, light, ...(test ? { test } : {}), sessions: made, sets: made.reduce((a, s) => a + s.items.reduce((x, r) => x + (r.sets ?? 0), 0), 0) });
    }
  });

  const warnings: Say[] = [];
  if (close) warnings.push({ k: 'Full body workouts need a day of rest in between. Choose days that do not follow each other.' });
  if (light && (GROW.includes(o.goal) || o.goal === 'strength' || o.goal === 'athletic')) warnings.push({ k: 'Without weights you get stronger more slowly. With dumbbells this program works much better.' });
  if (o.level === 1 && len.length < 3 && (o.goal === 'strength' || FASTER.includes(o.goal) || GROW.includes(o.goal) || o.goal === 'athletic')) warnings.push({ k: 'In this short time a beginner builds the base first. The specific work for this goal comes from 12 weeks on.' });
  if ((o.goal === 'runner' || o.goal === 'cyclist' || o.goal === 'team_sport') && days.length > 3) warnings.push({ k: 'Two or three strength workouts a week are enough next to your sport.' });
  if (o.goal === 'hyrox' && !o.gear.includes('gym')) warnings.push({ k: 'In a gym you can also practise the race stations. At home we use exercises that come close.' });
  if (SPRINTS.includes(o.goal) && /[kej]/.test(o.injuries)) warnings.push({ k: 'With a knee or ankle to spare, or without jumping, there are no sprints or jumps in this program. First get strong and free of pain, then sprint.' });
  else if (SPRINTS.includes(o.goal) && (o.room ?? 40) < 40) warnings.push({ k: 'With 20 m you train your start and first steps. For top speed you need at least 40 m.' });
  if (o.sex === 'female' && o.level < 3 && ['gym', 'pull_up_bar'].some((g) => o.gear.includes(g as Gear)) || o.sex === 'female' && o.level === 1) warnings.push({ k: 'Push-ups, pull-ups and dips start as an easier version at this level. Already able to do them? Choose a higher level or swap the exercise.' });
  if (changed && !close && days.some((d) => days.includes((d % 7) + 1))) warnings.unshift({ k: 'Some of your days follow each other. On those days upper and lower body take turns, so every muscle gets about 48 hours of rest.' });
  return { weeks: out, warnings };
}
const TEST_NOTE = 'Test. Werk op met steeds meer gewicht: 5, 3, 2 en 1 herhaling. Doe dan één zware set van 3 tot 5 herhalingen, met iemand erbij of met de veiligheidspinnen. Stop zodra je techniek minder wordt.';
const timed = (exercise_name: string, min: number, notes: string): GymRow => ({ position: 0, exercise_name, group_label: null, sets: null, reps_min: null, reps_max: null, rest_s: null, duration_s: min * 60, tempo: null, rpe: null, notes });
/** The conditioning at the end of a workout, for the goals that need it. */
function finish(o: GymInput, phase: Phase, light: boolean, hard: boolean, day: number): GymRow | null {
  const laps = (a: number, b: number, min: number) => timed(`Intervallen ${a} min hard, ${b} min rustig: ${min} min`, min, 'Op de fiets, roeier of loopband, of buiten.');
  if (o.goal === 'fat_loss') return phase === 1 || light || !hard ? null : laps(1, 1, 8);
  if (o.goal === 'cardio') return !hard ? null : phase === 1 || light ? laps(1, 2, 9) : laps(2, 2, 12);
  if (o.goal === 'athletic') {
    if (!hard) return null;
    if (phase === 1 || light) return null;
    if (/[kesprj]/.test(o.injuries)) return laps(1, 1, 8);
    const g = (x: Gear) => o.gear.includes(x), kb = g('gym') || g('kettlebell');
    const work = kb ? ['10 kettlebell swings, 10 push-ups', '200 m lopen, 10 kettlebell swings', '8 burpees, 20 m farmers carry'] : g('dumbbells') ? ['8 burpees, 20 m farmers carry', '200 m lopen, 10 push-ups', '10 burpees, 20 lunges'] : ['200 m lopen, 10 burpees', '10 burpees, 20 lunges', '200 m lopen, 10 push-ups'];
    return timed(`AMRAP 8 min: ${work[day % 3]}`, 8, 'Zoveel mogelijk rondes, in een tempo dat je kan volhouden.');
  }
  if (o.goal !== 'hyrox') return null;
  if (!hard) return null;
  if (phase === 1 || light || /[kesprj]/.test(o.injuries)) return laps(1, 2, 9);   // the stations load the whole body
  const gym = o.gear.includes('gym');
  const work = gym ? ['400 m lopen, 15 wall balls', '400 m lopen, 20 m sandbag lunges', '400 m lopen, 10 burpee broad jumps'] : ['400 m lopen, 10 burpees', '400 m lopen, 20 lunges', '400 m lopen, 15 squats'];
  return timed(`AMRAP 12 min: ${work[day % 3]}`, 12, 'Zoveel mogelijk rondes, in een tempo dat je kan volhouden.');
}
/** Brings a workout to an hour without losing an exercise: first fewer sets, the last exercises first, then two small ones in turns, then a shorter rest. Never filled up with easy cardio. */
function hour(rows: GymRow[], title: string): GymRow[] {
  const out = rows.map((r) => ({ ...r })), over = () => workoutMinutes(out, title) > 63, group = (r: GymRow) => (r.group_label ? out.filter((x) => x.group_label?.[0] === r.group_label![0]) : [r]);
  const less = (cap: number, which: (r: GymRow) => boolean) => { for (const r of [...out].reverse()) if (over() && which(r) && !isSprint(r.exercise_name) && (r.sets ?? 0) > cap && !/1$/.test(r.group_label ?? '')) for (const x of group(r)) x.sets!--; };
  const big = (r: GymRow) => group(r).some((x) => HEAVY.test(x.exercise_name)), lifts = () => out.filter(isLift);
  less(3, (r) => !big(r)); less(4, big); less(2, (r) => !big(r)); less(3, big);
  const burst = (r: GymRow) => isSprint(r.exercise_name) || isJump(r.exercise_name);   // a sprint or a jump keeps its full rest, also when the workout is long
  // two small exercises after each other become one round: the rest comes after the second
  for (let i = out.length - 1; i > 0 && over(); i--) {
    const [a, b] = [out[i - 1], out[i]];
    if (![a, b].every((r) => isLift(r) && !r.group_label && !HEAVY.test(r.exercise_name)) || a.sets !== b.sets || a === lifts().find((r) => !isJump(r.exercise_name)) || isJump(a.exercise_name) || isJump(b.exercise_name) || isSprint(a.exercise_name) || isSprint(b.exercise_name) || /bird dog|single-leg deadlift/i.test(a.exercise_name + b.exercise_name) || /^Test\. /.test(a.notes + b.notes)) continue;
    const l = 'ABCDEF'.split('').find((x) => !out.some((r) => r.group_label?.[0] === x))!;
    a.group_label = `${l}1`; b.group_label = `${l}2`; a.rest_s = 0;
  }
  for (const r of lifts().reverse()) if (over() && !HEAVY.test(r.exercise_name) && !burst(r) && (r.rest_s ?? 0) > 60) r.rest_s = 60;
  for (const r of lifts().reverse()) if (over() && !burst(r) && (r.rest_s ?? 0) > 120) r.rest_s = 120;
  less(2, (r) => r !== lifts().find((x) => HEAVY.test(x.exercise_name)));
  for (const r of lifts().reverse()) if (over() && !HEAVY.test(r.exercise_name) && !burst(r) && (r.rest_s ?? 0) > 45) r.rest_s = 45;
  while (over() && lifts().length > SIX) {   // more than six and still too long: the last small one goes
    const r = lifts().reverse().find((x) => !HEAVY.test(x.exercise_name) && !isSprint(x.exercise_name) && !(out.some((y) => isSprint(y.exercise_name)) && NORDIC.test(x.exercise_name))); if (!r) break;
    for (const x of group(r)) if (x !== r) { x.group_label = null; x.rest_s = Math.max(x.rest_s ?? 0, r.rest_s ?? 45); }
    out.splice(out.indexOf(r), 1);
  }
  return relabel(out);
}
/** Supersets get their letters in the order of the workout. */
function relabel(rows: GymRow[]): GymRow[] {
  const to = new Map<string, string>();
  return rows.map((r, i) => { const l = r.group_label?.[0]; if (l && !to.has(l)) to.set(l, 'ABCDEF'[to.size]); return { ...r, group_label: l ? to.get(l)! + r.group_label!.slice(1) : null, position: i }; });
}
const coolLast = (rows: GymRow[]) => { const c = rows.filter((r) => /^Cooldown/.test(r.exercise_name)); return [...rows.filter((r) => !/^Cooldown/.test(r.exercise_name)), ...c].map((r, i) => ({ ...r, position: i })); };

// A gym program of several weeks made to measure: strength, muscle, fat loss, general fitness or power.
// The build-up follows the personal trainer course: the phases of the OPT model (phases.ts) in blocks of about four
// weeks, every block builds up and ends lighter when another one follows, core first, then the big lifts, then the
// small ones, about an hour with warm-up and cool-down. The exercises are well-known ones, chosen per movement, by the
// material, the level and the body parts to spare; within a block they stay the same so you can progress on them.
import type { Phase } from './phases.ts';
import { type TimedRow, fitTime, timeOption, workoutMinutes } from './session-time.ts';
import type { Say } from './running.ts';

export type GymGoal = 'fit' | 'fat_loss' | 'muscle' | 'strength' | 'power';
export type Gear = 'gym' | 'dumbbells' | 'kettlebell' | 'bands' | 'pull_up_bar';   // gym: everything
export type GymInput = { goal: GymGoal; level: 1 | 2 | 3; weeks: number; days: number[]; minutes: number; gear: Gear[]; injuries: string; seed?: number };   // injuries: k knee, e ankle, s shoulder, p wrist, r lower back, j no jumping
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
  jump: [['Box jumps', 'g', 'kej', 1], ['Pogo jumps', '', 'kej', 1], ['Skater jumps', '', 'kej', 1, PK], ['Kettlebell swings', 'gk', 'r', 1]],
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

// ── the phases ───────────────────────────────────────────────────────────────────────────────────────────
const SEQ: Record<GymGoal, Record<1 | 2 | 3, Phase[]>> = {
  fit: { 1: [1, 2, 2, 2], 2: [1, 2, 2, 2], 3: [1, 2, 2, 3] }, fat_loss: { 1: [1, 2, 2, 2], 2: [1, 2, 2, 2], 3: [1, 2, 2, 3] },
  muscle: { 1: [1, 2, 3, 3], 2: [1, 2, 3, 3], 3: [2, 3, 3, 4] }, strength: { 1: [1, 2, 3, 4], 2: [1, 2, 4, 4], 3: [2, 3, 4, 4] }, power: { 1: [1, 2, 5, 5], 2: [1, 2, 4, 5], 3: [2, 4, 5, 5] },
};
const LENGTHS: Record<number, number[]> = { 4: [4], 6: [3, 3], 8: [4, 4], 10: [3, 3, 4], 12: [4, 4, 4], 16: [4, 4, 4, 4] };
/** Which phase each block is. Beginners start at the base; with fewer blocks an experienced person skips the first one. */
export function phasesFor(goal: GymGoal, level: 1 | 2 | 3, blocks: number): Phase[] {
  const s = SEQ[goal][level];
  if (blocks === 1) return [level === 1 ? 1 : goal === 'muscle' && level === 3 ? 3 : 2];   // heavy or explosive work never without a base before it
  if (level === 1) return s.slice(0, blocks);
  if (goal === 'power' && blocks === 3) return level === 2 ? [2, 4, 5] : s.slice(0, 3);
  if (blocks === 2 && (goal === 'strength' || goal === 'power')) return [2, goal === 'strength' ? 4 : 5];
  if (blocks === 2 && goal === 'muscle') return [2, 3];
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
const HOLD = /^(plank|zijplank)$/i, TWO = /[23]$/;

/** What takes turns per block: exercises with weight when there is any, never a band next to dumbbells. */
function turns(slot: string, can: (e: Ex) => boolean): Ex[] {
  const l = POOL[slot].slice(0, slot === 'lateral' ? 1 : 3).filter(can), w = l.filter((e) => e[1]);
  return w.length ? w : l;
}

export function gymPlan(o: GymInput): GymPlan {
  const weeks = (GYM_WEEKS as readonly number[]).includes(o.weeks) ? o.weeks : 8, len = LENGTHS[weeks], phases = phasesFor(o.goal, o.level, len.length);
  const days = [...new Set(o.days)].filter((d) => d >= 1 && d <= 7).sort((a, b) => a - b).slice(0, 6), light = !o.gear.includes('gym') && !o.gear.includes('dumbbells');
  // without weights there are too few pulling exercises for a day of its own: upper and lower body take turns
  const split = light && days.length > 4 ? [UA, LA, UB, LB, UA, LB].slice(0, days.length) : SPLIT[days.length] ?? FULL.slice(0, 2);
  const gear = new Set(o.gear.flatMap((g) => [...GEAR_OF[g]])), seed = o.seed ?? 0, out: GymWeek[] = [];

  let week = 0;
  phases.forEach((phase, b) => {
    const level = Math.min(3, o.level + (o.level === 1 && b >= 1 ? 1 : 0)), n = len[b], follows = b < phases.length - 1;
    const can = (e: Ex) => (!e[1] || [...e[1]].some((g) => gear.has(g))) && ![...e[2]].some((x) => o.injuries.includes(x)) && e[3] <= level;
    // the exercises of this block: the big lifts stay the same through the program, the small ones change per block
    const enough = (d: Day) => new Set([...d.main, ...d.more].flatMap((x) => POOL[x].filter(can).slice(0, 1).map((e) => e[0]))).size >= 4;
    const sessions = split.map((x, di) => (enough(x) ? x : FULL[di % 3])).map((d, di) => {   // too little possible (material, injuries): the whole body instead
      const used = new Set<string>();
      const get = (slot: string, list: Ex[], turn: number): Ex | null => { const l = list.filter((e) => can(e) && !used.has(e[0])); const e = l.length ? l[turn % l.length] : null; if (e) used.add(e[0]); return e; };
      const again = split.slice(0, di).filter((x) => x.t === d.t).length;             // the second push or pull day gets other exercises
      const mains = d.main.map((slot) => ({ slot, e: get(slot, POOL[slot], TWO.test(slot) ? again : phase === 1 && slot !== 'row' && slot !== 'pull' ? 0 : again) })).filter((x): x is { slot: string; e: Ex } => !!x.e);
      const extra = d.more.map((slot) => ({ slot, e: get(slot, turns(slot, can), b + seed + again) ?? get(slot, POOL[slot], 0) })).filter((x): x is { slot: string; e: Ex } => !!x.e);
      const pairs = phase === 2 || phase === 5 ? mains.slice(0, 2).map((m) => { const map = phase === 2 ? STABLE : FAST; return get(m.slot, map[m.slot.replace(TWO, '')] ?? [], 0); }) : [];
      const core = [get('core', POOL.core, di + b + seed), get('core', POOL.core, di + b + seed + 1)].filter((x): x is Ex => !!x);
      const jump = o.goal === 'power' && phase >= 2 && phase !== 5 ? get('jump', POOL.jump, di) : null;
      return { title: d.t, mains, extra, pairs, core, jump };
    });

    const build = (s: (typeof sessions)[number], w: number, few: number): GymRow[] => {
      const last = w === n - 1, light = last && follows, at = light ? 3 : n === 3 ? (w === 0 ? 0 : 2) : Math.min(w, 2), D = DOSE[phase], sets = D.sets[at];
      const effort = Math.max(5, Math.min(9, D.rpe + (light ? -1.5 : at === 0 ? 0 : at === 1 ? 0.5 : 1)));
      const rows: GymRow[] = [];
      const add = (e: Ex, k: Kind, label: string | null = null, first = false) => {
        const heavy = HEAVY.test(e[0]), dose: Dose = k === 'fast' ? { reps: phase === 5 ? [8, 10] : [5, 8], rest: 90, tempo: null } : k === 'stable' ? { reps: [8, 12], rest: 60, tempo: '4/2/1' } : k === 'big' && phase >= 4 && !heavy ? D.mid : D[k as 'big'];
        const count = k === 'core' ? Math.min(3, sets) : k === 'fast' && !label ? 3 : (phase >= 4 && (k !== 'big' || !heavy) && !label) || k === 'small' ? Math.min(3, sets) : sets, hold = HOLD.test(e[0]);
        rows.push({ position: 0, exercise_name: e[0], group_label: label, sets: count, reps_min: hold ? null : dose.reps[0], reps_max: hold ? null : dose.reps[1], duration_s: hold ? 30 + 10 * Math.min(2, b) : null,
          rest_s: first ? 0 : dose.rest, tempo: hold ? null : dose.tempo, rpe: k === 'core' || k === 'fast' || hold ? null : k === 'small' ? Math.min(8, effort) : effort,
          notes: [e[4], k === 'fast' ? 'Zo snel mogelijk, met een zachte landing of controle.' : OWN_BODY.test(e[0]) && !hold ? 'Te zwaar of te licht? Kies een makkelijkere of moeilijkere versie.' : ''].filter(Boolean).join(' ') });
      };
      rows.push(timed('Opwarming 10 min', 10, 'Rustig opwarmen, daarna dynamische mobiliteit voor de spieren van vandaag.'));
      if (s.core[0]) add(s.core[0], 'core');
      if (s.jump) add(s.jump, 'fast');
      s.mains.forEach((m, i) => { const p = s.pairs[i], l = 'ABC'[i]; if (p) { add(m.e, 'big', `${l}1`, true); add(p, phase === 2 ? 'stable' : 'fast', `${l}2`); } else add(m.e, 'big'); });
      s.extra.slice(0, few).forEach((m) => add(m.e, ['biceps', 'triceps', 'lateral', 'rear', 'calf', 'ham'].includes(m.slot) ? 'small' : 'mid'));
      if (few >= s.extra.length && s.core[1]) add(s.core[1], 'core');
      if (o.goal === 'fat_loss') rows.push(phase === 1 || light ? timed('Rustig fietsen of wandelen 8 min', 8, 'Praattempo: je kan nog volzinnen zeggen.') : timed('Intervallen 1 min hard, 1 min rustig: 8 min', 8, 'Op de fiets, roeier of loopband, of buiten.'));
      rows.push(timed('Cooldown 5 min', 5, 'Rustig uitstappen en de spieren van vandaag rekken.'));
      return rows.map((r, i) => ({ ...r, position: i }));
    };

    // as many small exercises as fit in an hour in the heaviest week; the same ones all block long
    const few = sessions.map((s) => { let k = s.extra.length; while (k > 0 && workoutMinutes(build(s, Math.min(2, n - 1), k), s.title) > 62) k--; return k; });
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
  if (!o.gear.includes('gym') && !o.gear.includes('dumbbells') && (o.goal === 'muscle' || o.goal === 'strength')) warnings.push({ k: 'Without weights you get stronger more slowly. With dumbbells this program works much better.' });
  if (o.level === 1 && len.length < 3 && (o.goal === 'strength' || o.goal === 'power' || o.goal === 'muscle')) warnings.push({ k: 'In this short time a beginner builds the base first. The specific work for this goal comes from 12 weeks on.' });
  return { weeks: out, warnings };
}
const timed = (exercise_name: string, min: number, notes: string): GymRow => ({ position: 0, exercise_name, group_label: null, sets: null, reps_min: null, reps_max: null, rest_s: null, duration_s: min * 60, tempo: null, rpe: null, notes });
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

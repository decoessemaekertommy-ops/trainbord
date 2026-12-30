// How long a strength workout really takes, and making it fit the time someone has.
// The programs are written for an hour. With less time the extras go first (easy cardio, core work, sets of small
// exercises), the main lifts stay as long as possible; with more time the main lifts get their extra sets first.
// The program itself never changes: this runs on a copy when a session is shown or created.
import { programStretch } from './stretching.ts';
import { sections } from './workout.ts';

export type TimedRow = { position: number; exercise_name: string; group_label?: string | null; sets: number | null; reps_min: number | null; reps_max: number | null;
  rest_s: number | null; duration_s: number | null; distance_m?: number | null; pace_s_per_km?: number | null; tempo?: string | null; notes?: string | null };

export const SESSION_TIMES = [30, 45, 60, 75] as const;
const BASE = 60;

/** The version of a workout for the minutes someone has: the longest one that fits. */
export const timeOption = (minutes: number | null | undefined): number =>
  minutes ? [...SESSION_TIMES].reverse().find((x) => x <= minutes) ?? SESSION_TIMES[0] : BASE;

const WARM = /^(opwarming|dynamische opwarming|inlopen|warm[- ]?up)\b/i, COOL = /^(uitlopen|cooldown|cool[- ]?down|cooling|lichte cooldown|stretchen)\b/i;
const EASY = /^rustig fietsen of wandelen/i, OWN_STRETCH = /stretch|rekken|cool[- ]?down|mobility|mobiliteit/i;
const LIGHT = /deload|lichte|lichter|herstel|\btest|recovery|taper/i;
const BIG = /^(back |front |pause |speed |box |hack )?squats?\b(?! met (lichaam|overhead|band))|^(sumo |trap bar )?deadlift|^(speed |incline |close-grip )?bench press|^overhead press|^push press|power clean|jumps?\b(?!ing)|^bounds|sprong|^barbell row|^pull-ups|^trap bar/i;
const SMALL = /crunch|hollow|hielen tikken|elleboog naar knie|houthakker|lift aan de kabel|zijbrug|knieën intrekken|rollout|fallout|russian twist|zijwaarts buigen|schaarbeweging|knee raises|leg raises|rugstrekking|carry|marcheren|plank|pallof|dead bug|bird dog|raise|curl|face pull|clamshell|copenhagen|extension|pushdown|abduct|fly/i;

// A workout with a pull keeps it, also when it becomes shorter: otherwise only presses are left. Without material the back work on the floor is the pull.
const DRAW = /\brow\b|pull-?ups?\b|pulldown|chin-?up/i, FLOOR = /^superman|pull-apart/i, CARE = /^(balans op|open boek|kat-koe|wall slides)/i;

const TEST = /^Test\. /;   // a lift that is tested, in the last week of a strength program: never left out for the time
const tempoSeconds = (t?: string | null) => (t ? t.split('/').reduce((a, x) => a + (x === 'X' ? 1 : Number(x) || 0), 0) : 4);

/** Seconds of one row, rest included. */
export function rowSeconds(i: TimedRow): number {
  const n = i.sets || 1, note = i.notes ?? '', both = `${note} ${i.exercise_name}`;
  const sides = /per (been|arm|kant|zijde|voet|hand)|elke? (been|arm|kant)/i.test(both) && !/per kant \d+ s|totaal/i.test(note) ? 2 : 1;
  const reps = i.reps_min == null ? null : (i.reps_min + (i.reps_max ?? i.reps_min)) / 2;
  let work = 45;
  if (i.duration_s) work = i.duration_s * (i.duration_s <= 60 ? sides : 1);
  else if (reps != null) work = reps * tempoSeconds(i.tempo) * sides;
  else if (i.distance_m) work = (i.distance_m / n) * (i.pace_s_per_km ? i.pace_s_per_km / 1000 : i.distance_m / n >= 400 ? 0.36 : 0.9);
  return n * (work + (i.rest_s ?? (reps != null ? 60 : 0))) + (TEST.test(note) ? 420 : 0);   // working up to a test takes about four sets more
}

/** Minutes of a whole workout: the work, the rest, 40 s to set up each exercise, and the warm-up and stretches the app adds. */
export function workoutMinutes(rows: TimedRow[], title = ''): number {
  const names = rows.map((r) => r.exercise_name);
  let s = rows.reduce((a, r) => a + rowSeconds(r), 0) + rows.filter((r) => r.reps_min != null || (r.sets ?? 0) > 1).length * 40;
  if (!sections(rows).some((x) => x.key === 'warmup')) s += 300;
  if (!names.some((n) => OWN_STRETCH.test(n))) s += programStretch(names, title).after.length * 75;
  return s / 60;
}

export const isBig = (name: string) => BIG.test(name);
export const isLift = (r: TimedRow) => !!r.sets && !WARM.test(r.exercise_name) && !COOL.test(r.exercise_name) && (r.reps_min != null || (r.duration_s ? r.duration_s <= 60 : (r.distance_m ?? 0) / r.sets < 200));

/** Whether the length of this workout follows the time someone has: strength workouts written for an hour. */
const FIXED = /1RM|^test\b|simulatie|wedstrijd/i;   // a test or a race: its length is part of it
export const followsTime = (w: { title: string; kind: string; est_minutes: number | null }) => w.kind === 'strength' && !FIXED.test(w.title) && w.est_minutes != null && w.est_minutes >= 55 && w.est_minutes <= 65;

/** The minutes to show for a workout, for someone with this much time. */
export const shownMinutes = (w: { title: string; kind: string; est_minutes: number | null }, minutes: number | null | undefined) => (followsTime(w) ? timeOption(minutes) : w.est_minutes);

/** The workout for someone with this many minutes. Rows keep their position; the input is not changed. */
export function fitTime<T extends TimedRow>(rows: T[], w: { title: string; kind: string; notes?: string | null }, minutes: number | null | undefined): T[] {
  const target = timeOption(minutes);
  if (target === BASE || w.kind !== 'strength' || FIXED.test(w.title) || rows.filter(isLift).length < 3) return rows;
  const now = workoutMinutes(rows, w.title);
  if (now < 50 || now > 76) return rows;   // not written for an hour
  let out = rows.map((r) => ({ ...r })).sort((a, b) => a.position - b.position);
  const total = () => workoutMinutes(out, w.title), lifts = () => out.filter(isLift);
  const first = lifts(), wrote = new Map(rows.map((r) => [r.position, r.sets ?? 0]));
  const second = (r: T) => /2$/.test(r.group_label ?? '');   // the partner in a superset: extra work, so it is missed first
  const lead = first.filter((r) => !SMALL.test(r.exercise_name) && !CARE.test(r.exercise_name) && !second(r)).slice(0, 2);   // core work can come first; it is not the main lift
  const draws = first.some((r) => DRAW.test(r.exercise_name)) ? DRAW : FLOOR, draw = first.find((r) => draws.test(r.exercise_name)), pull = draw ? 1 : 0;
  const balanced = (l: T[], without: T) => !draws.test(without.exercise_name) || l.some((x) => x !== without && draws.test(x.exercise_name));
  const main = new Set(first.filter((r) => TEST.test(r.notes ?? '') || lead.includes(r) || r === draw || BIG.test(r.exercise_name) && !second(r)).map((r) => r.position));
  const rename = (r: T, min: number) => { r.duration_s = min * 60; r.exercise_name = r.exercise_name.replace(/\d+(?= ?min\b)/, String(min)); };
  const partners = (r: T) => (r.group_label ? out.filter((x) => x.group_label?.[0] === r.group_label![0]) : [r]);
  const leads = (r: T) => !r.group_label || /1$/.test(r.group_label);

  const addEasy = (min: number) => {
    const easy = out.find((r) => EASY.test(r.exercise_name));
    if (easy) return rename(easy, Math.min(30, Math.round(easy.duration_s! / 60) + min));
    out.push({ ...out[0], id: undefined, exercise_id: null, load_kg: null, load_pct_1rm: null, rpe: null, distance_m: null, pace_s_per_km: null, tempo: null, group_label: null,
      position: Math.max(...rows.map((r) => r.position)) + 1, exercise_name: `Rustig fietsen of wandelen ${min} min`, sets: null, reps_min: null, reps_max: null, rest_s: null, duration_s: min * 60,
      notes: 'Praattempo: je kan nog volzinnen zeggen.' });
  };

  if (target < BASE) {
    const over = () => total() - target > 2;
    const small = () => lifts().filter((r) => !main.has(r.position));
    // 1. easy cardio, then a shorter warm-up and cool-down
    const easy = out.find((r) => EASY.test(r.exercise_name));
    if (easy && over()) { const left = Math.round(easy.duration_s! / 60 - (total() - target)); if (left >= 3) rename(easy, left); else out = out.filter((r) => r !== easy); }
    for (const r of out) if (over() && r.duration_s && /\d+ ?min\b/.test(r.exercise_name)) {
      const least = WARM.test(r.exercise_name) ? (target <= 30 ? 5 : 8) : COOL.test(r.exercise_name) ? 3 : 0;
      if (least && r.duration_s > least * 60) rename(r, Math.max(least, Math.round(r.duration_s / 60 - (total() - target))));
    }
    // 2. one set less of the small exercises
    for (const r of small().reverse()) if (over() && leads(r) && partners(r).every((x) => x.sets! >= 3 && !main.has(x.position))) for (const x of partners(r)) x.sets!--;
    // 3. small exercises out, the last one first; at least three (or two in half an hour) exercises stay
    const keep = (target <= 30 ? 2 + pull : 3) + first.filter((r) => CARE.test(r.exercise_name)).length;
    // the last one that can be missed; a second press goes before the only pull
    const spare = (all: T[], l = all.some((r) => !TEST.test(r.notes ?? '')) ? all.filter((r) => !TEST.test(r.notes ?? '')) : all) => [...l].reverse().find((r) => balanced(lifts(), r)) ?? l.at(-1)!;
    while (over() && small().length && lifts().length > keep) {
      const r = spare(small()), pair = partners(r);
      if (pair.length > 1) for (const x of pair) if (x !== r) { x.group_label = null; x.rest_s = Math.max(x.rest_s ?? 0, r.rest_s ?? 45); }
      out = out.filter((x) => x !== r);
    }
    // 4. only then the main lifts: a set less, and in half an hour the last one goes
    for (const least of target <= 30 ? [3, 2] : [3]) for (let k = 0; k < 3; k++) for (const r of lifts().reverse()) if (over() && r.sets! > least) r.sets!--;
    const JUMP = /jump|bound|sprong/i;
    while (over() && lifts().length > keep) { const l = lifts(), j = l.filter((x) => JUMP.test(x.exercise_name)), r = j.length > 1 ? j.at(-1)! : spare(l); out = out.filter((x) => x !== r); }
    if (over()) for (const r of lifts().reverse()) if (over() && r.sets! > 2) r.sets!--;
    if (total() - target > 4) out = out.filter((r) => !CARE.test(r.exercise_name));   // half an hour: three lifts matter more
    while (total() - target > 4 && lifts().length > 3) { const r = spare(lifts()); out = out.filter((x) => x !== r); }
    if (over()) { const long = out.filter((r) => !isLift(r) && !WARM.test(r.exercise_name) && !COOL.test(r.exercise_name)).at(-1); if (long) out = out.filter((r) => r !== long); }
    // 5. minutes left over: sets that went come back, then the warm-up, then a little easy cardio
    for (let k = 0; k < 2; k++) for (const r of lifts()) {
      const p = partners(r); if (total() > target - 2.5 || !leads(r) || p.some((x) => x.sets! >= wrote.get(x.position)!)) continue;
      for (const x of p) x.sets!++; if (total() > target + 2) for (const x of p) x.sets!--;
    }
    const warm = out.find((r) => WARM.test(r.exercise_name) && r.duration_s && r.duration_s < 600 && /\d+ ?min\b/.test(r.exercise_name));
    if (warm && target - total() >= 1) rename(warm, Math.min(10, Math.round(warm.duration_s! / 60 + target - total())));
    if (target - total() >= 3) addEasy(Math.round(target - total()));
  } else {
    const gap = () => target - total();
    if (!LIGHT.test(w.title) && !/deload|lichtere week|taper/i.test(w.notes ?? '')) {
      const more = (list: T[], cap: number) => { for (const r of list) { if (gap() < 2 || !leads(r) || partners(r).some((x) => x.sets! >= cap)) continue; for (const x of partners(r)) x.sets!++; if (gap() < -2.5) for (const x of partners(r)) x.sets!--; } };
      more(lifts().filter((r) => main.has(r.position)), 5);
      more(lifts().filter((r) => !main.has(r.position)), 4);
      more(lifts().filter((r) => main.has(r.position)), 5);
    }
    if (gap() >= 2.5) addEasy(Math.min(30, Math.round(gap())));   // the rest is easy cardio
  }
  return out;
}

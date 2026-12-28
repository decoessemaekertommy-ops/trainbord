// A triathlon program made to measure: swim, bike, run, the two together (brick) and some strength.
// Running zones and the build-up (10 to 15% a week) are those of the running generator (the course). What is particular to
// triathlon follows common coaching practice: a base, build and race phase and a taper; about 80% of the time easy; never two
// hard workouts on one day; two days between demanding runs; long rides and runs that grow slowly; a lighter fourth week.
// Swim pace from two test swims (critical swim speed), bike power from the FTP. The numbers marked "choice" are ours.
import { gradeOf, gradeTime, worstOf, type Level, type RunZone, type Say, type ZoneKey, guide, predict, raceTime, tenKFrom, zones } from './running.ts';

export type TriGoal = 'sprint' | 'quarter' | 'olympic' | 'half' | 'full';
export type Sport = 'swim' | 'bike' | 'run';
export type TriInput = {
  goal: TriGoal; level: 1 | 2 | 3; weeks: number; days: number[]; hours: number;   // hours: the most a week
  now: { minutes: number; swim: number; bike: number; run: number };               // training a week; longest without stopping: m, km, km
  weak?: Sport | null; strength?: boolean; swimDays?: number[] | null;             // swimDays: when the pool is possible; empty: always
  swimTest?: { t400: number; t200: number } | null; ftp?: number | null;
  hrRest?: number | null; hrMax?: number | null; race?: { m: number; s: number } | null; raceDay?: number | null;
  sex?: string | null;                                              // for the speeds when there is no test
  water?: Water; hills?: { bike: Terrain; run: Terrain };          // the course of the race
  speed?: number | null;                                           // km/h on the bike now, ridden hard on flat roads
  aim?: Partial<Record<Sport, number | null>>;                     // a time to aim for in each part, in seconds
};
export type Water = 'pool' | 'lake' | 'sea';
export type Terrain = 'flat' | 'hilly' | 'mountain';
/** What somebody would need for one part now and after the program, on this course; null without a test. */
export type Part = { aim: number | null; now: number | null; can: number | null; level: Level | null };
export type TriItem = { exercise_name: string; sets: number | null; rest_s: number | null; duration_s: number | null; distance_m: number | null; pace_s_per_km: number | null; reps_min: number | null; reps_max: number | null; notes: string };
export type TriKind = Sport | 'brick' | 'strength' | 'race';
export type TriSession = { day: number; kind: TriKind; title: string; minutes: number; hard: number; by: Record<Sport, number>; items: TriItem[] };
export type TriPhase = 'base' | 'build' | 'peak' | 'taper' | 'race';
export type TriWeek = { week: number; phase: TriPhase; light: boolean; minutes: number; hard: number; by: Record<Sport | 'strength', number>; sessions: TriSession[] };
export type TriCheck = { level: Level; distance: Level; time: Level | null; sports: Record<Sport | 'time', Level>; reasons: Say[] };   // sports.time: hours a week; time: the time goals
export type TriPlan = { weeks: TriWeek[]; css: number | null; runZones: RunZone[]; bikeZones: { k: string; pct: string; watt: [number, number] | null }[]; most: { swim: number; bike: number; run: number; minutes: number }; parts: Record<Sport, Part>; warnings: Say[]; check: TriCheck };

export const TRI_DIST: Record<TriGoal, [swim: number, bike: number, run: number]> = { sprint: [750, 20, 5], quarter: [1000, 40, 10], olympic: [1500, 40, 10], half: [1900, 90, 21.1], full: [3800, 180, 42.2] };
export const TRI_WEEKS: Record<TriGoal, [least: number, most: number, usual: number]> = { sprint: [6, 16, 10], quarter: [8, 20, 12], olympic: [8, 20, 12], half: [12, 28, 16], full: [16, 32, 24] };   // choice
export const TRI_HOURS: Record<TriGoal, number> = { sprint: 4, quarter: 6, olympic: 6, half: 9, full: 13 };   // what the form starts with
// hours a week at the top of the program: under the first it does not work, from the second on it is comfortable (choice)
const NEED: Record<TriGoal, [number, number]> = { sprint: [2, 3.5], quarter: [3, 5], olympic: [3.5, 5.5], half: [6, 8.5], full: [9.5, 12.5] };
const SHARE: Record<TriGoal, Record<Sport, number>> = {
  sprint: { swim: 0.24, bike: 0.44, run: 0.32 }, quarter: { swim: 0.2, bike: 0.48, run: 0.32 }, olympic: { swim: 0.22, bike: 0.46, run: 0.32 }, half: { swim: 0.16, bike: 0.51, run: 0.33 }, full: { swim: 0.14, bike: 0.5, run: 0.36 },
};
const LONG_BIKE: Record<TriGoal, number> = { sprint: 100, quarter: 150, olympic: 160, half: 230, full: 340 };   // minutes at most
const LONG_RUN: Record<TriGoal, number> = { sprint: 60, quarter: 80, olympic: 80, half: 110, full: 160 };
const BRICK: Record<TriGoal, [first: number, last: number]> = { sprint: [10, 20], quarter: [10, 30], olympic: [10, 30], half: [10, 40], full: [15, 45] };
const RACE_MIN: Record<TriGoal, number> = { sprint: 85, quarter: 150, olympic: 165, half: 345, full: 720 };
const TAPER: Record<TriGoal, number[]> = { sprint: [0.5], quarter: [0.7, 0.45], olympic: [0.7, 0.45], half: [0.7, 0.45], full: [0.75, 0.55, 0.35] };
const RACE_NL: Record<TriGoal, string> = { sprint: 'sprinttriatlon', quarter: 'kwarttriatlon', olympic: 'olympische triatlon', half: 'halve triatlon', full: 'hele triatlon' };
const RACE_NOTE = 'Start het zwemmen rustig en zoek een voetenpaar, fiets gelijkmatig (RPE 6 à 7) en eet op de fiets, loop de eerste kilometer beheerst.';
const PEDAL = [24, 27, 31], SWIM_PACE = [140, 118, 100], RUN_PACE = [400, 350, 300];   // without a test: km/h, s per 100 m, s per km (choice)

const nl = (n: number) => String(n).replace('.', ',');
export const distText = (g: TriGoal) => { const [s, b, r] = TRI_DIST[g]; return `Afstand: ${s < 1000 ? `${s} m` : `${nl(s / 1000)} km`} zwemmen, ${b} km fietsen, ${nl(r)} km lopen.`; };
export const mss = (s: number) => `${Math.floor(Math.round(s) / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}`;
/** Critical swim speed: what somebody can hold for a long time, in seconds per 100 m. Null when the two times cannot belong together. */
export function swimSpeed(t: { t400: number; t200: number } | null | undefined): number | null {
  if (!t) return null;
  const css = (t.t400 - t.t200) / 2;
  return css >= 55 && css <= 240 && css >= t.t200 / 2 * 0.98 ? css : null;   // the second half of 400 m is not faster than 200 m on its own
}
// ── times on this course ───────────────────────────────────────────────────────────────────────
// All choices, careful averages: how much slower the race distance is than the test, what open water and climbing cost, and
// how much somebody gains in a week of training (as in the running generator; on the bike half of it, because of the wind).
const SWIM_FAR: Record<TriGoal, number> = { sprint: 1, quarter: 1.01, olympic: 1.03, half: 1.04, full: 1.08 }, RUN_TIRED: Record<TriGoal, number> = { sprint: 1.05, quarter: 1.06, olympic: 1.06, half: 1.08, full: 1.12 };
const BIKE_FAR: Record<TriGoal, number> = { sprint: 1, quarter: 1.03, olympic: 1.03, half: 1.08, full: 1.14 };
const WATER: Record<Water, number> = { pool: 1, lake: 1.05, sea: 1.1 }, BIKE_UP: Record<Terrain, number> = { flat: 1, hilly: 1.1, mountain: 1.28 }, RUN_UP: Record<Terrain, number> = { flat: 1, hilly: 1.04, mountain: 1.1 };
const GAIN = [0.005, 0.0035, 0.002], GAIN_MOST = [0.1, 0.06, 0.03];
export function partTimes(o: TriInput): Record<Sport, Part> {
  const [ds, db, dr] = TRI_DIST[o.goal], css = swimSpeed(o.swimTest), gain = Math.min(GAIN_MOST[o.level - 1], GAIN[o.level - 1] * o.weeks);
  const now: Record<Sport, number | null> = {
    swim: css && css * ds / 100 * SWIM_FAR[o.goal] * WATER[o.water ?? 'lake'],
    bike: o.speed ? db / o.speed * 3600 * BIKE_FAR[o.goal] * BIKE_UP[o.hills?.bike ?? 'flat'] : null,
    run: o.race ? predict(tenKFrom(o.race), dr * 1000) * RUN_TIRED[o.goal] * RUN_UP[o.hills?.run ?? 'flat'] : null,
  };
  const part = (k: Sport): Part => {
    const n = now[k], aim = o.aim?.[k] ?? null, can = n && n * (1 - gain * (k === 'bike' ? 0.5 : 1));
    return { aim, now: n && Math.round(n), can: can && Math.round(can), level: !aim || !n || !can ? null : aim < can * 0.998 ? 'no' : gradeTime(aim, n, can) };
  };
  return { swim: part('swim'), bike: part('bike'), run: part('run') };
}
/** A time typed for one part: "35" is minutes, "1:15" minutes or hours, whichever is possible on this distance. */
export function parsePart(v: string, k: Sport, goal: TriGoal): number | null {
  const p = v.trim().toLowerCase().replace(/\s*(?:uur|hours?|heures?|[uh])\s*/, ':').replace(/\s*(?:min(?:uten|utes)?|')\s*$/, '').replace(/:$/, '').split(/[:.]/).map((x) => x.trim());
  if (p.length > 3 || p.some((x) => !/^\d{1,3}$/.test(x)) || p.slice(1).some((x) => Number(x) > 59)) return null;
  const [a, b = 0, c = 0] = p.map(Number), d = TRI_DIST[goal], read = p.length === 3 ? [a * 3600 + b * 60 + c] : [a * 60 + b, a * 3600 + b * 60];
  const ok = (s: number) => (k === 'swim' ? s / d[0] * 100 >= 55 && s / d[0] * 100 <= 330 : k === 'bike' ? d[1] / s * 3600 >= 11 && d[1] / s * 3600 <= 55 : s / d[2] >= 160 && s / d[2] <= 800);
  return read.find(ok) ?? null;
}
const five = (m: number) => Math.round(m / 5) * 5, fifty = (m: number) => Math.max(50, Math.round(m / 50) * 50);
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const item = (exercise_name: string, o: Partial<TriItem> = {}): TriItem => ({ exercise_name, sets: null, rest_s: null, duration_s: null, distance_m: null, pace_s_per_km: null, reps_min: null, reps_max: null, notes: '', ...o });
const text = (...t: (string | false | 0 | null | undefined)[]) => t.filter(Boolean).join(' ');

// ── which workouts, and on which days ────────────────────────────────────────────────────────────
type Role = 'swimL' | 'swimT' | 'swimE' | 'bikeL' | 'bikeQ' | 'bikeE' | 'runL' | 'runQ' | 'runE' | 'gym';   // L long, T/Q hard, E easy
const sportOf = (r: Role): Sport | 'gym' => (r === 'gym' ? 'gym' : r.startsWith('swim') ? 'swim' : r.startsWith('bike') ? 'bike' : 'run');
/** The most important first: with little time the last ones drop out. */
function order(weak: Sport | null | undefined): Role[] {
  const next: Role[] = weak === 'swim' ? ['swimT', 'bikeQ', 'runQ', 'swimE', 'bikeE', 'runE'] : weak === 'run' ? ['runQ', 'swimT', 'bikeQ', 'runE', 'bikeE', 'swimE'] : weak === 'bike' ? ['bikeQ', 'swimT', 'bikeE', 'runQ', 'runE', 'swimE'] : ['bikeQ', 'swimT', 'runQ', 'bikeE', 'runE', 'swimE'];
  return ['bikeL', 'runL', 'swimL', ...next];
}
/** How many workouts: one on every day, two on some days when they would become longer than about 80 minutes on average. */
export function sessionsFor(days: number, minutes: number): number {
  let n = days;
  while (minutes / n > 80 && n < Math.min(9, days + 3)) n++;
  while (minutes / n < 35 && n > 3) n--;
  return Math.max(3, n);
}
const HARD: Role[] = ['bikeQ', 'runQ', 'swimT', 'bikeL'];
const placed = new Map<string, Map<Role, number>>();
/** The day of every workout: the best week of all possible ones, by what recovery asks. */
export function place(roles: Role[], days: number[], swimDays?: number[] | null): Map<Role, number> {
  const key = JSON.stringify([roles, days, swimDays]), old = placed.get(key);
  if (old) return old;
  const D = [...days].sort((a, b) => a - b), week = (a: number, b: number) => { const d = Math.abs(a - b); return Math.min(d, 7 - d); };
  const weekend = D.some((d) => d >= 6), pool = swimDays?.length ? swimDays : null;
  const alone = (r: Role, d: number) => (r === 'bikeL' ? (weekend && d < 6 ? 14 : 0) + (d === 7 && D.includes(6) ? 1 : 0) : r === 'runL' ? (weekend && d < 6 ? 1 : 0) : 0) + (pool && sportOf(r) === 'swim' && !pool.includes(d) ? 200 : 0);
  const pair = (a: Role, x: number, b: Role, y: number): number => {
    const A = sportOf(a), B = sportOf(b), g = week(x, y), has = (r: Role) => a === r || b === r;
    let c = 0;
    if (g === 0) {
      c += 3;
      if (A === B) c += 60;
      if (HARD.includes(a) && HARD.includes(b)) c += 30;
      if (has('bikeL')) c += A === 'swim' || B === 'swim' ? 10 : 40;
      if (has('runL')) c += A === 'swim' || B === 'swim' ? 4 : 16;
      if (has('gym') && (has('runQ') || has('bikeQ'))) c += 5;
    } else if (g === 1) {
      if (A === B) c += A === 'run' ? 8 : 3;
      if (has('runL') && has('runQ')) c += 25;
      if (has('runQ') && has('bikeL')) c += 8;          // the run after the long ride counts too
      if (has('runL') && has('bikeL')) c += 2;
      if (HARD.includes(a) && HARD.includes(b)) c += 4;
      if (has('gym') && (has('runL') || has('runQ') || has('bikeL')) && ((y - x + 7) % 7 === 1 ? a === 'gym' : b === 'gym')) c += 5;   // tired legs the day after strength
    }
    return c;
  };
  let best: number[] = [], low = Infinity;
  const got: number[] = [];
  const walk = (i: number, cost: number) => {
    if (cost >= low) return;
    if (i === roles.length) { const empty = D.filter((d) => !got.includes(d)).length, c = cost + (roles.length >= D.length ? empty * 25 : 0); if (c < low) { low = c; best = [...got]; } return; }
    for (const d of D) {
      if (got.filter((x) => x === d).length >= 2) continue;
      let c = cost + alone(roles[i], d);
      for (let j = 0; j < i; j++) c += pair(roles[j], got[j], roles[i], d);
      got.push(d); walk(i + 1, c); got.pop();
    }
  };
  walk(0, 0);
  const out = new Map(roles.map((r, i) => [r, best[i]]));
  placed.set(key, out);
  return out;
}

// ── how the weeks grow ──────────────────────────────────────────────────────────────────────────
function volume(o: TriInput): { minutes: number; phase: TriPhase; light: boolean }[] {
  const up = [0.1, 0.12, 0.15][o.level - 1], most = o.hours * 60, taper = TAPER[o.goal], n = o.weeks - taper.length;
  const base = Math.max(1, Math.round(n * 0.45)), peak = Math.max(1, Math.round(n * 0.18)), out: { minutes: number; phase: TriPhase; light: boolean }[] = [];
  let v = clamp(o.now.minutes, Math.min(90, most), most), rested = false;
  for (let w = 1; w <= n; w++) {
    const phase: TriPhase = w <= base ? 'base' : w > n - peak ? 'peak' : 'build';
    if (w % 4 === 0 && w < n) { out.push({ minutes: v * 0.7, phase, light: true }); rested = true; continue; }
    if (w > 1 && !rested) v = Math.min(most, v * (1 + up));
    rested = false;
    out.push({ minutes: v, phase, light: false });
  }
  taper.forEach((f, i) => out.push({ minutes: v * f, phase: i === taper.length - 1 ? 'race' : 'taper', light: false }));
  return out;
}

export const STEADY: [number, number][] = [[2, 6], [2, 8], [2, 10], [3, 8], [3, 10], [2, 15], [3, 12], [3, 15], [3, 20]];
export const THRESH: [number, number][] = [[3, 3], [3, 4], [3, 5], [4, 5], [3, 8], [4, 7], [3, 10], [4, 8], [3, 12], [4, 10], [3, 15], [4, 12], [3, 20]];
export const SHARP: [number, number][] = [[3, 2], [4, 2], [4, 3], [5, 3], [4, 4], [5, 4], [6, 4]];
const RUNS: [number, number][] = [[3, 2], [3, 3], [3, 4], [4, 4], [3, 6], [4, 5], [3, 8], [4, 6], [3, 10], [4, 8]];
/** The sets that fit the hard minutes; when several come close, they take turns from week to week. */
export const CLIMB: [number, number][] = [[3, 3], [4, 3], [4, 4], [5, 4], [4, 6], [5, 6], [6, 6]], LONG_CLIMB: [number, number][] = [[2, 6], [2, 8], [3, 8], [3, 10], [3, 12], [3, 15]], UPHILL: [number, number][] = [[3, 2], [4, 2], [5, 2], [4, 3], [5, 3], [6, 3]];
export const best = (l: [number, number][], budget: number, week = 0) => { const fit = l.filter(([a, b]) => a * b <= budget), top = Math.max(0, ...fit.map(([a, b]) => a * b)), near = fit.filter(([a, b]) => a * b >= top * 0.85); return near.length ? near[(near.length - 1 + week) % near.length] : null; };
export const BIKE_PCT: Record<string, [number, number]> = { easy: [56, 75], steady: [76, 88], race: [0, 0], hard: [91, 100], sharp: [106, 115] };
const RACE_PCT: Record<TriGoal, [number, number]> = { sprint: [85, 90], quarter: [80, 86], olympic: [80, 85], half: [70, 77], full: [65, 72] };
const TALK = 'Praattempo: je kan nog volzinnen zeggen.';
export const BIKE_FEEL: Record<string, string> = { easy: TALK, steady: 'RPE 6 à 7: stevig, je kan nog korte zinnen zeggen.', hard: 'RPE 8: zwaar maar vol te houden.', sharp: 'RPE 9: heel zwaar, je kan amper nog praten.' };
const RACE_FEEL: Record<TriGoal, string> = { sprint: 'RPE 8: stevig, maar je moet erna nog kunnen lopen.', quarter: 'RPE 7: stevig, maar je moet erna nog kunnen lopen.', olympic: 'RPE 7: stevig, maar je moet erna nog kunnen lopen.', half: 'RPE 6: dit moet je lang kunnen volhouden.', full: 'RPE 5: rustiger dan je denkt, je moet het lang kunnen volhouden.' };

export function triPlan(o: TriInput): TriPlan {
  const css = swimSpeed(o.swimTest), swimPace = css ? css * 1.08 : SWIM_PACE[o.level - 1] * (o.sex === 'female' ? 1.08 : 1);
  const zs = zones(o), Z = Object.fromEntries(zs.map((z) => [z.k, z])) as Record<ZoneKey, RunZone>;
  const runPace = Z.lsd.pace ? (Z.lsd.pace[0] + Z.lsd.pace[1]) / 2 : o.race ? tenKFrom(o.race) / 10 * 1.25 : RUN_PACE[o.level - 1] * (o.sex === 'female' ? 1.12 : 1);
  const kmh = PEDAL[o.level - 1] * (o.sex === 'female' ? 0.9 : 1),   // women are on average 8 to 12% slower (choice)
    [raceSwim, raceBike, raceRun] = TRI_DIST[o.goal], ftp = o.ftp ?? null;
  const watt = (k: string): [number, number] | null => { const p = k === 'race' ? RACE_PCT[o.goal] : BIKE_PCT[k]; return ftp ? [five(ftp * p[0] / 100), five(ftp * p[1] / 100)] : null; };
  const power = (k: string) => { const w = watt(k); return text(w && `Vermogen ${w[0]}–${w[1]} watt.`, k === 'race' ? RACE_FEEL[o.goal] : BIKE_FEEL[k]); };
  const per100 = (s: number) => css && `Tempo ${mss(css + s)} per 100 m.`;

  // the course, and the pace to aim for: never faster than what is realistic
  const water = o.water ?? 'lake', upBike = o.hills?.bike ?? 'flat', upRun = o.hills?.run ?? 'flat', parts = partTimes(o);
  const goalOf = (k: Sport) => { const p = parts[k]; return p.aim && p.level ? Math.max(p.aim, p.can ?? 0) : null; };   // without a test the goal is no reason to train at that pace
  const swimAim = goalOf('swim') && goalOf('swim')! / raceSwim * 100, bikeAim = goalOf('bike') && raceBike / goalOf('bike')! * 3600, runAim = goalOf('run') && Math.round(goalOf('run')! / raceRun);
  const special = (p: TriPhase) => p === 'build' || p === 'peak';

  // shares, a little more for the weakest sport
  const share = { ...SHARE[o.goal] };
  if (o.weak) for (const s of ['swim', 'bike', 'run'] as Sport[]) share[s] += s === o.weak ? 0.06 : -0.03;
  const plan = volume(o), days = [...new Set(o.days)].filter((d) => d >= 1 && d <= 7).sort((a, b) => a - b);
  // never more swims than there are days with a pool
  const pools = o.swimDays?.length ? Math.max(1, o.swimDays.filter((d) => days.includes(d)).length) : 9;
  let swims0 = 0;
  const all = order(o.weak).filter((r) => sportOf(r) !== 'swim' || ++swims0 <= pools).slice(0, sessionsFor(days.length, Math.max(...plan.map((p) => p.minutes))));
  const withGym = !!o.strength && all.length + 1 <= days.length * 2;
  const where = place(withGym ? [...all, 'gym'] : all, days, o.swimDays);

  // what was the longest so far; it only grows in normal weeks
  const last = { swim: clamp(fifty(o.now.swim), 50, 6000), bike: clamp((o.now.bike / kmh) * 60, 30, LONG_BIKE[o.goal]), run: clamp((o.now.run * runPace) / 60, 15, LONG_RUN[o.goal]) };
  const most = { swim: 0, bike: 0, run: 0, minutes: 0 }, swimGoal = o.goal === 'sprint' ? 1000 : raceSwim;
  let bricks = 0, turn = 0, week = 0, phaseNow: TriPhase = 'base';
  const nBricks = plan.filter((p, i) => i >= 1 && p.phase !== 'race' && !p.light).length;

  // ── a swim: warm-up, drills, the main part, cool-down ──
  const swim = (day: number, kind: 'swimL' | 'swimT' | 'swimE', minutes: number, D: number, hard: number, open: boolean): TriSession => {
    const weakSwimmer = D < 200, room = fifty(((minutes * 60) / swimPace) * 100 * 0.85);        // about 15% goes to rest and drills
    const warm = room >= 1400 ? 300 : room >= 900 ? 200 : 100, cool = room >= 1400 ? 200 : 100, drill = 200;
    const items = [item(`Inzwemmen ${warm} m`, { distance_m: warm, notes: 'Wisselend crawl en schoolslag, rustig.' }), item('Techniek 4× 50 m', { sets: 4, distance_m: drill, rest_s: 20, notes: 'Drills: catch-up en 6-kick zijligging, lange slag.' })];
    const left = room - warm - cool - drill; let core = 0, sec = 0, fast = 0;
    const reps = (n: number, m: number, rest: number, what: string, note: string) => { items.push(n === 1 ? item(`${m} m ${what}`, { distance_m: m, notes: note }) : item(`${n}× ${m} m ${what}`, { sets: n, distance_m: n * m, rest_s: rest, notes: note })); core += n * m; sec += n * rest; };
    const SAME = 'Stevig en gelijkmatig: alle herhalingen even snel.';
    if (kind === 'swimL') {
      items.push(item(`${D} m aan één stuk`, { distance_m: D, notes: text(per100(10), 'Rustig tempo, adem om de 3 slagen.', open && 'Kan het veilig in open water? Zwem daar nooit alleen en draag een opvallende badmuts.', open && 'Kijk om de 6 slagen even vooruit om recht te zwemmen.', open && water === 'sea' && 'Oefen in zee bij rustig weer en blijf dicht bij de kant.') })); core += D;
      const m = weakSwimmer ? 50 : 100, n = Math.floor((left - D) / m);
      if (n >= 2) reps(Math.min(n, 10), m, 20, 'borstcrawl', text(per100(5), SAME));
    } else if (kind === 'swimT' && hard > 0) {
      const m = weakSwimmer ? 50 : 100, n = clamp(Math.floor(Math.min(left, ((hard * 60) / swimPace) * 100) / m), 4, 20);
      if (swimAim && week % 2 && !weakSwimmer) reps(n, m, 10, 'op wedstrijdtempo', text(`Tempo ${mss(swimAim)} per 100 m.`, 'Korte rust: zo went je lichaam aan je wedstrijdtempo.'));
      else reps(n, m, weakSwimmer ? 20 : 15, 'borstcrawl', text(per100(0), SAME, water !== 'pool' && 'Kijk om de 6 slagen even vooruit, zoals in open water.')); fast = (n * m * swimPace) / 6000;
      const k = Math.floor((left - n * m) / 200); if (k >= 1 && !weakSwimmer) reps(Math.min(k, 6), 200, 20, 'rustig', text(per100(10), 'Rustig tempo, adem om de 3 slagen.'));
    } else {
      const m = weakSwimmer ? 50 : left >= 1200 ? 200 : 100; reps(clamp(Math.floor(left / m), 3, 12), m, 20, 'rustig', text(per100(10), 'Rustig tempo, adem om de 3 slagen.'));
    }
    items.push(item(`Uitzwemmen ${cool} m`, { distance_m: cool, notes: 'Rustig.' }));
    const min = Math.max(20, five(((warm + cool + core + drill * 1.3) * swimPace / 100 + sec + 80) / 60));
    return { day, kind: 'swim', title: kind === 'swimL' ? `Zwemmen: uithouding ${D} m` : fast ? 'Zwemmen: techniek en snelheid' : 'Zwemmen: techniek', minutes: min, hard: fast, by: { swim: min, bike: 0, run: 0 }, items };
  };
  // ── a ride ──
  const ride = (day: number, minutes: number, hard: number, phase: TriPhase, title = 'Fietsen'): TriSession => {
    const m = Math.max(30, five(minutes)), by = { swim: 0, bike: m, run: 0 };
    const climb = upBike !== 'flat' && special(phase) && week % 2 === 0;   // every other week uphill, for a race with hills
    const kind = phase === 'base' ? 'steady' : climb ? 'hard' : phase !== 'build' && o.level >= 2 && turn++ % 2 ? 'sharp' : 'hard';
    const p = hard > 0 ? best(climb ? (upBike === 'mountain' ? LONG_CLIMB : CLIMB) : kind === 'steady' ? STEADY : kind === 'sharp' ? SHARP : THRESH, Math.min(hard, (m - 20) * 0.65), week) : null;
    if (!p) return { day, kind: 'bike', title: `${title}: ${m} min`, minutes: m, hard: 0, by, items: [item(`${m} min fietsen`, { duration_s: m * 60, notes: text(power('easy'), m > 90 && 'Eet en drink elk half uur.') })] };
    const [k, x] = p, rest = climb ? Math.max(3, Math.round(x * 0.6)) : kind === 'sharp' ? x : Math.max(2, Math.round(x / 3)), left = m - k * x - (k - 1) * rest, warm = clamp(five(left * 0.6), 10, 30), cool = Math.max(5, left - warm);
    const word = climb ? 'bergop' : { steady: 'stevig', hard: 'hard', sharp: 'heel hard' }[kind];
    return { day, kind: 'bike', title: `${title}: ${k}× ${x} min ${word}`, minutes: warm + k * x + (k - 1) * rest + cool, hard: k * x, by: { ...by, bike: warm + k * x + (k - 1) * rest + cool }, items: [
      item(`Infietsen ${warm} min`, { duration_s: warm * 60, notes: text(power('easy'), 'Rustig opbouwen, 3× 30 s sneller.') }),
      item(`${k}× ${x} min ${word}, ${rest} min rustig${climb ? ' terug' : ''}`, { sets: k, duration_s: x * 60, rest_s: rest * 60, notes: text(power(kind), climb && 'Blijf zitten en trap rond. Geen helling in de buurt? Neem een zware versnelling, 60 tot 70 toeren per minuut.') }), item(`Uitfietsen ${cool} min`, { duration_s: cool * 60 })] };
  };
  // ── a run ──
  const run = (day: number, minutes: number, hard: number, role: 'runL' | 'runQ' | 'runE', spice: boolean): TriSession => {
    const m = Math.max(15, minutes >= 40 ? five(minutes) : Math.round(minutes)), by = { swim: 0, bike: 0, run: m };
    const forms = (['tempo', upRun !== 'flat' && special(phaseNow) && 'hills', runAim && phaseNow !== 'base' && 'race'] as const).filter(Boolean), form = forms[week % forms.length];
    const p = hard >= 6 ? best(form === 'hills' ? UPHILL : RUNS, Math.min(hard, (m - 12) * 0.6), week) : null;
    if (p) {
      const [k, x] = p, rest = 2, left = m - k * x - (k - 1) * rest, warm = clamp(five(left * 0.6), 8, 20), cool = Math.max(4, left - warm), word = form === 'hills' ? 'bergop' : form === 'race' ? 'op wedstrijdtempo' : 'op drempeltempo', sum = warm + k * x + (k - 1) * rest + cool;
      return { day, kind: 'run', title: `Lopen: ${k}× ${x} min ${word}`, minutes: sum, hard: k * x, by: { ...by, run: sum }, items: [item(`Inlopen ${warm} min`, { duration_s: warm * 60, notes: guide(Z.lsd) }),
        item(`${k}× ${x} min ${word}, ${rest} min ${form === 'hills' ? 'rustig terug' : 'joggen'}`, { sets: k, duration_s: x * 60, rest_s: rest * 60, ...(form === 'race' ? { pace_s_per_km: runAim } : {}),
          notes: form === 'hills' ? text(guide(Z.tempo, false), 'Loop bergop met korte passen. Geen helling in de buurt? Neem een brug of de loopband.') : form === 'race' ? `Tempo ${mss(runAim as number)} per km. Loop ontspannen: dit tempo moet je na het fietsen volhouden.` : guide(Z.tempo) }), item(cool > 15 ? `${cool} min rustig lopen` : `Uitlopen ${cool} min`, { duration_s: cool * 60, notes: guide(Z.lsd, false) })] };
    }
    if (spice && m >= 30) return { day, kind: 'run', title: `Duurloop: ${m} min + versnellingen`, minutes: m, hard: 0, by, items: [item(`Inlopen ${m - 23} min`, { duration_s: (m - 23) * 60, notes: guide(Z.lsd) }), item('5× 20 s versnellingen, 4 min rustig', { sets: 5, duration_s: 20, rest_s: 240, notes: 'Snel maar ontspannen, geen sprint.' }), item('Uitlopen 5 min', { duration_s: 300, notes: guide(Z.lsd, false) })] };
    const long = role === 'runL';
    return { day, kind: 'run', title: `${long ? 'Lange duurloop' : 'Duurloop'} ${m} min`, minutes: m, hard: 0, by, items: [item(`${m} min ${long ? 'lange duurloop' : 'rustig lopen'}`, { duration_s: m * 60, notes: text(guide(long ? Z.lsd : Z.recovery), m > 75 && 'Neem drinken mee.', long && upRun !== 'flat' && special(phaseNow) && 'Kies een heuvelachtig parcours.') })] };
  };
  // ── ride and run straight after each other ──
  const brick = (day: number, bike: number, legs: number, hard: number, first: boolean): TriSession => {
    const b = Math.max(30, five(bike)), fast = hard >= 8 && b >= 40 ? five(Math.min(hard, b * 0.4)) : 0;
    return { day, kind: 'brick', title: `Fiets ${b} min + meteen lopen ${legs} min`, minutes: b + legs, hard: fast, by: { swim: 0, bike: b, run: legs }, items: [
      item(`${b - fast} min fietsen`, { duration_s: (b - fast) * 60, notes: text(power('easy'), b > 90 && 'Eet en drink elk half uur.', b > 150 && 'Oefen je wedstrijdvoeding: bouw op naar 60 g koolhydraten per uur.', special(phaseNow) && upBike === 'hilly' && 'Kies een heuvelachtig parcours.', special(phaseNow) && upBike === 'mountain' && 'Zoek lange beklimmingen op en oefen ook rustig dalen.') }),
      ...(fast ? [item(`${fast} min fietsen op wedstrijdtempo`, { duration_s: fast * 60, notes: text(power('race'), bikeAim && `Je doel is gemiddeld ${nl(Math.round(bikeAim * 10) / 10)} km per uur op het parcours van de wedstrijd.`) })] : []),
      item(`Meteen ${legs} min lopen`, { duration_s: legs * 60, notes: text(guide(Z.lsd), runAim && special(phaseNow) && `Zoek op het einde je wedstrijdtempo: ${mss(runAim)} per km.`, 'Wissel snel: je benen voelen eerst zwaar, dat went.', first && 'Leg je loopschoenen vooraf klaar.', 'Oefen ook je wissel (helm af, schoenen aan).') })] };
  };
  const gym = (day: number, phase: TriPhase, light: boolean): TriSession => {
    const n = light || phase === 'base' ? 2 : 3, r: [number, number] = phase === 'base' ? [12, 15] : [8, 10], x = (name: string, notes = '') => item(name, { sets: n, reps_min: r[0], reps_max: r[1], rest_s: phase === 'base' ? 60 : 90, notes });
    return { day, kind: 'strength', title: 'Kracht voor triatlon', minutes: n === 2 ? 35 : 45, hard: 0, by: { swim: 0, bike: 0, run: 0 }, items: [item('Opwarmen 5 min', { duration_s: 300, notes: 'Rustig fietsen of roeien.' }),
      x('Goblet squat'), x('One-arm dumbbell row', 'Per arm.'), x('Roemeense deadlift met dumbbells'), x('Step-ups', 'Per been.'), x('Single-leg calf raise', 'Per been.'), item('Plank', { sets: 2, duration_s: 30, rest_s: 30 }), item('Zijplank', { sets: 2, duration_s: 20, rest_s: 30, notes: 'Per kant.' })] };
  };

  const weeks = plan.map(({ minutes: V0, phase, light }, i): TriWeek => {
    week = i; phaseNow = phase;
    const w = i + 1, sessions: TriSession[] = [], normal = !light && (phase === 'base' || phase === 'build' || phase === 'peak');
    if (phase === 'race') {
      const race = o.raceDay ?? days.at(-1)!;
      let before = days.filter((d) => d < race);
      if (before.length > 2 && before.at(-1) === race - 1) before = before.slice(0, -1);   // choice: rest on the day before the race
      const m = clamp(V0 / Math.max(3, before.length), 25, 60);
      before.slice(-4).forEach((day, k, l) => {
        const kind = (['swim', 'bike', 'run', 'swim'] as const)[(k + (l.length === 1 ? 1 : 0)) % 4];   // with only one day: a short ride
        sessions.push(kind === 'swim' ? swim(day, 'swimT', Math.min(35, m), last.swim, k === 0 ? 5 : 0, false) : kind === 'bike' ? ride(day, Math.min(50, m), 6, 'taper') : run(day, Math.min(30, m * 0.8), 0, 'runE', true));
      });
      sessions.push({ day: race, kind: 'race', title: `Wedstrijd: ${RACE_NL[o.goal]}`, minutes: Math.min(600, RACE_MIN[o.goal]), hard: 0, by: { swim: 0, bike: 0, run: 0 }, items: [item(`Wedstrijd: ${RACE_NL[o.goal]}`, { duration_s: RACE_MIN[o.goal] * 60, notes: text(RACE_NOTE, distText(o.goal), ...(['swim', 'bike', 'run'] as Sport[]).map((k) => parts[k].aim && `Doel ${{ swim: 'zwemmen', bike: 'fietsen', run: 'lopen' }[k]}: ${raceTime(parts[k].aim!)}.`)) })] });
    } else {
      const doGym = withGym && phase !== 'taper' && V0 >= 150, V = V0 - (doGym ? 35 : 0);
      const roles = all.slice(0, clamp(Math.floor(V / 30), Math.min(3, all.length), all.length)), n = (s: Sport) => roles.filter((r) => sportOf(r) === s).length;
      const calm = light || (o.level === 1 && w <= 2);   // first volume, then intensity
      const budget = calm ? 0 : V * (phase === 'base' ? 0.12 : phase === 'build' ? 0.17 : 0.19);
      // who gets the hard minutes
      const parts: [string, number][] = [];
      if (roles.includes('bikeQ')) parts.push(['bikeQ', 0.42]);
      if (roles.includes('runQ')) parts.push(['runQ', 0.24]); else if (phase !== 'base') parts.push(['runL', 0.35]);
      if (roles.includes('swimT')) parts.push(['swimT', 0.2]);
      if (phase !== 'base') parts.push(['bikeL', o.goal === 'half' || o.goal === 'full' ? 0.45 : 0.3]);
      const sum = parts.reduce((a, [, x]) => a + x, 0), hard = (r: string) => (parts.find(([k]) => k === r)?.[1] ?? 0) / (sum || 1) * budget;

      // swimming: the longest stretch grows by 100 m or 15% a week up to the distance of the race
      const D = normal ? Math.min(Math.max(swimGoal, Math.min(last.swim, raceSwim * 1.2)), w === 1 ? last.swim : Math.max(last.swim + 100, last.swim * 1.15)) : last.swim * (phase === 'taper' ? 0.6 : 0.7);
      const DR = fifty(normal && phase !== 'base' && last.swim >= swimGoal && w % 2 ? D * 0.7 : D);   // once the distance is there, every other week is enough
      const swimMin = clamp(V * share.swim, Math.min(35, V * 0.34), 240), one = n('swim') === 1;
      const longSwim = Math.min(100, ((DR + 550) * swimPace) / 6000 + 3);
      const swims = roles.filter((r) => sportOf(r) === 'swim');
      swims.forEach((r) => {
        const rest = Math.max(30, (swimMin - longSwim) / Math.max(1, swims.length - 1));
        sessions.push(swim(where.get(r)!, r as 'swimL', r === 'swimL' ? (one ? Math.max(longSwim, Math.min(60, swimMin)) : longSwim) : Math.min(75, rest), DR, hard(r), water !== 'pool' && phase !== 'base' && !light && w % (water === 'sea' ? 2 : 3) === 0));
      });
      if (normal) { last.swim = Math.max(last.swim, DR); most.swim = Math.max(most.swim, DR); }
      const swam = sessions.reduce((a, s) => a + s.minutes, 0), land = Math.max(60, V - swam), bikeAll = land * share.bike / (share.bike + share.run), runAll = land - bikeAll;

      // the long ride, with a run straight after it from the second week on
      const legsMost = BRICK[o.goal], isBrick = w >= 2;
      const legs = !isBrick ? 0 : light || phase === 'taper' ? legsMost[0] : five(legsMost[0] + (legsMost[1] - legsMost[0]) * (bricks / Math.max(1, nBricks - 1)));
      const legsNow = Math.min(legs, Math.max(10, five(runAll * 0.4)));
      const nb = n('bike'), far = o.goal === 'half' || o.goal === 'full', near = far && phase !== 'base' && !light ? 1 : 0;   // the longest ones come closer to the race
      const partL = nb === 1 ? 1 : nb === 2 ? (far ? 0.66 + near * 0.06 : 0.6) : far ? 0.6 + near * (o.goal === 'full' ? 0.18 : 0.08) : 0.5;
      const grow = w === 1 ? last.bike * 1.05 : Math.max(last.bike + 10, Math.min(last.bike * 1.15, last.bike + 30));
      const longRide = Math.max(30, Math.min(bikeAll * partL, LONG_BIKE[o.goal], normal ? grow : last.bike * 0.8));
      const day = where.get('bikeL')!;
      const s = isBrick ? brick(day, longRide, legsNow, hard('bikeL'), bricks === 0) : ride(day, longRide, 0, 'base', 'Lange rit');
      if (isBrick && normal) bricks++;
      sessions.push(s);
      if (normal) { last.bike = Math.max(last.bike, s.by.bike); most.bike = Math.max(most.bike, (s.by.bike / 60) * kmh); }
      const restBike = Math.max(0, bikeAll - s.by.bike);
      if (roles.includes('bikeQ')) sessions.push(ride(where.get('bikeQ')!, Math.min(nb > 2 ? restBike * 0.55 : restBike, 105), hard('bikeQ'), phase));
      if (roles.includes('bikeE')) sessions.push(ride(where.get('bikeE')!, Math.min(restBike * 0.45, 100), 0, phase));

      // running: the longest run grows by at most 10 minutes a week
      const nr = n('run'), rest = Math.max(15, runAll - (isBrick ? legsNow : 0)), part = nr === 1 ? 1 : (nr === 2 ? 0.6 : 0.55) + near * 0.07;
      const L = Math.min(rest * part, LONG_RUN[o.goal], (30 * runPace) / 60, normal ? (w === 1 ? last.run : last.run + Math.min(10, Math.max(4, last.run * 0.15))) : last.run * 0.75);
      const long = run(where.get('runL')!, L, roles.includes('runQ') || roles.length > 5 ? 0 : hard('runL'), 'runL', false);
      sessions.push(long);
      if (normal) { last.run = Math.max(last.run, long.minutes); most.run = Math.max(most.run, (long.minutes * 60) / runPace); }
      const restRun = Math.max(0, rest - long.minutes);
      if (roles.includes('runQ')) sessions.push(run(where.get('runQ')!, clamp(nr > 2 ? restRun * 0.55 : restRun, 20, Math.min(75, Math.max(25, long.minutes))), hard('runQ'), 'runQ', phase === 'base' && !calm));
      if (roles.includes('runE')) sessions.push(run(where.get('runE')!, clamp(restRun * 0.45, 20, Math.min(60, Math.max(25, long.minutes))), 0, 'runE', false));
      if (doGym) sessions.push(gym(where.get('gym')!, phase, light));
    }
    sessions.sort((a, b) => a.day - b.day || Number(a.kind === 'strength') - Number(b.kind === 'strength'));
    const by = { swim: 0, bike: 0, run: 0, strength: 0 };
    for (const x of sessions) { by.swim += x.by.swim; by.bike += x.by.bike; by.run += x.by.run; if (x.kind === 'strength') by.strength += x.minutes; }
    const minutes = by.swim + by.bike + by.run + by.strength;
    if (normal) most.minutes = Math.max(most.minutes, minutes);
    return { week: w, phase, light, minutes, hard: Math.round(sessions.reduce((a, x) => a + x.hard, 0)), by, sessions };
  });

  // ── is it achievable? each sport and the time on its own; the worst one counts ──
  const runNeed: [number, number, number] = o.goal === 'full' ? [0.5, 0.62, 0.68] : o.goal === 'half' ? [0.55, 0.72, 0.85] : [0.65, 0.85, 1];   // choice, as the other limits here
  const hours = most.minutes / 60;
  const sports: TriCheck['sports'] = { swim: gradeOf(most.swim / raceSwim, [0.8, 1, 1.1]), bike: gradeOf(most.bike / raceBike, [0.6, 0.78, 0.9]), run: gradeOf(most.run / raceRun, runNeed), time: gradeOf(hours + 0.1, [...NEED[o.goal], NEED[o.goal][1] * 1.15]) };
  const distance = worstOf(Object.values(sports));
  const times = Object.values(parts).flatMap((p) => p.level ?? []), time = times.length ? worstOf(times) : null, level = worstOf([distance, ...times]);
  const one = (x: number) => Math.round(x * 10) / 10, reasons: Say[] = [];
  const say = (l: Level, no: string, tight: string, v: Record<string, string | number>) => { if (l === 'no' || l === 'tight') reasons.push({ k: l === 'no' ? no : tight, v }); };
  say(sports.swim, 'Swimming: you get to about {a} m without stopping. That is too little for {b} m.', 'Swimming: you get to about {a} m without stopping. That is just short of {b} m, so it will be close.', { a: most.swim, b: raceSwim });
  say(sports.bike, 'Cycling: the longest ride becomes about {a} km. That is too short for {b} km.', 'Cycling: the longest ride becomes about {a} km. That is just enough for {b} km.', { a: Math.round(most.bike), b: raceBike });
  say(sports.run, 'Running: the longest run becomes about {a} km. That is too short for {b} km.', 'Running: the longest run becomes about {a} km. That is just enough for {b} km.', { a: Math.round(most.run), b: raceRun });
  say(sports.time, 'You get to about {a} hours a week. This distance needs at least {b}.', 'You get to about {a} hours a week. From {b} hours on this distance goes comfortably.', { a: one(hours), b: sports.time === 'no' ? NEED[o.goal][0] : NEED[o.goal][1] });
  if (distance === 'ample' || distance === 'ok') reasons.push({ k: distance === 'ok' ? 'You get to {a} m of swimming without stopping, {b} km of cycling and {c} km of running. That is enough for this distance.' : 'You get to {a} m of swimming without stopping, {b} km of cycling and {c} km of running. That is a good basis for this distance.', v: { a: most.swim, b: Math.round(most.bike), c: Math.round(most.run) } });
  reasons.sort((a, b) => Number(/too|at least/.test(b.k)) - Number(/too|at least/.test(a.k)));

  const warnings: Say[] = [];
  if (o.now.swim < 200) warnings.push({ k: 'Swimming less than 200 m without stopping? Take a few swimming lessons first: technique counts most.' });
  if (o.swimDays?.length && all.some((r) => sportOf(r) === 'swim' && !o.swimDays!.includes(where.get(r)!))) warnings.push({ k: 'None of the swimming days is a training day. Add one, or the swim is on another day.' });
  if (o.swimTest && !css) warnings.push({ k: 'The two swimming times do not fit together, so they are not used.' });
  return { weeks, css, runZones: zs, most, warnings, parts, check: { level, distance, time, sports, reasons },
    bikeZones: (['easy', 'steady', 'race', 'hard', 'sharp'] as const).map((k) => { const p = k === 'race' ? RACE_PCT[o.goal] : BIKE_PCT[k]; return { k, pct: `${p[0]}–${p[1]}%`, watt: watt(k) }; }) };
}

/** When it is not achievable: the fewest weeks or hours with which it is, and the longest shorter distance that fits. */
export function insteadTri(o: TriInput, fixedWeeks: boolean): { weeks: number | null; hours: number | null; goal: TriGoal | null } {
  const onlyTime = triPlan(o).check.distance !== 'no';   // more hours or a shorter race are no answer to a time that is too fast
  const fits = (x: TriInput) => triPlan(x).check.level !== 'no';
  let weeks: number | null = null, hours: number | null = null;
  if (!fixedWeeks) for (let w = o.weeks + 1; w <= TRI_WEEKS[o.goal][1] && !weeks; w++) if (fits({ ...o, weeks: w })) weeks = w;
  if (onlyTime) return { weeks, hours, goal: null };
  for (let h = Math.floor(o.hours) + 1; h <= Math.min(16, o.hours + 6) && !hours; h++) if (fits({ ...o, aim: {}, hours: h })) hours = h;
  const list: TriGoal[] = ['full', 'half', 'olympic', 'quarter', 'sprint'];
  const goal = list.slice(list.indexOf(o.goal) + 1).find((g) => o.weeks >= TRI_WEEKS[g][0] && fits({ ...o, goal: g, aim: {}, weeks: Math.min(o.weeks, TRI_WEEKS[g][1]) })) ?? null;
  return { weeks, hours, goal };
}

// A running program made to measure, by the rules of the course (Trainingsleer and Physical Health Coaching, HOGENT):
// - heart rate zones from the heart rate reserve (Karvonen): rest + % × (max − rest);
// - start with the average volume of the last weeks, at most 10-15% more a week, less in week 4, 8, 12 …;
// - first volume, then intensity; the share of hard running is 30% (recreational), 20% (average) or 10% (top);
// - the most rest before the hardest session; the longest run is 40 to 60% of the week (choice of the trainer: more than the third of the course);
// - interval paces from the 10 km time (2000 m + 8 s, 1600 m + 4 s, 1000 m 0-5 s faster, 800 m 4-8 s faster per km);
// - people who cannot run half an hour yet follow the run-walk scheme (start to run), without zones.
// What the course leaves open and is chosen here is marked with "choice".

export type RunGoal = 'start' | '5k' | '10k' | 'half' | 'marathon' | 'base';
export type RunLevel = 1 | 2 | 3;            // recreational, average, top
export type ZoneKey = 'recovery' | 'lsd' | 'ext' | 'int' | 'tempo' | 'resist';
export type Ground = 'flat' | 'hilly';
/** Choice: how much slower a hilly course is, as in the triathlon. */
const UPHILL: Record<Ground, number> = { flat: 1, hilly: 1.04 };
export type RunInput = {
  goal: RunGoal; level: RunLevel; weeks: number; days: number[];   // days: 1 = Monday
  minutes: number;                            // running minutes a week, average of the last weeks
  speed?: 'slower' | 'normal' | 'faster';     // start to run only: how quickly it builds up
  hrRest?: number | null; hrMax?: number | null;
  raceDay?: number | null;                    // weekday of the race in the last week; without one: the last running day
  race?: { m: number; s: number } | null;     // a recent result: metres and seconds (Cooper: 720 s)
  target?: number | null;                     // the time to run the race in, in seconds; without one the goal is to finish
  unit?: 'min' | 'km';                        // write the easy runs in minutes or in kilometres
  ground?: Ground;                            // where they run and race: no hill training on the flat
  longest?: number | null;                    // the longest run now, in metres: the long run starts there and grows from it
  easy?: number | null;                       // easy pace in seconds per km, when there is no recent result to work it out from
};
export type RunItem = { exercise_name: string; sets: number | null; rest_s: number | null; duration_s: number | null; distance_m: number | null; pace_s_per_km: number | null; notes: string };
export type RunKind = 'recovery' | 'lsd' | 'ext' | 'int' | 'fartlek' | 'hills' | 'tempo' | 'strides' | 'runwalk' | 'pace' | 'race';   // pace: at the pace of the race
export type RunSession = { day: number; kind: RunKind; title: string; minutes: number; km: number; hard: number; items: RunItem[] };   // km: about; hard: minutes in the hard zones
export type Phase = 'build' | 'light' | 'taper' | 'race';   // light: every fourth week; taper: less running before the race
export type RunWeek = { week: number; phase: Phase; minutes: number; km: number; hard: number; sessions: RunSession[] };
type Draft = Omit<RunSession, 'km'>; type DraftWeek = Omit<RunWeek, 'km' | 'sessions'> & { sessions: Draft[] };
export type RunPlan = { weeks: RunWeek[]; zones: RunZone[]; tenK: number | null; warnings: Say[]; target: Target | null; check: Check | null; split: Split | null };
/** Is it achievable: the distance (from the longest run and the week) and the time goal, each on its own. */
export type Level = 'no' | 'tight' | 'ok' | 'ample';
export const LEVELS: Level[] = ['ample', 'ok', 'tight', 'no'];
export const worstOf = (l: Level[]): Level => LEVELS[Math.max(0, ...l.map((x) => LEVELS.indexOf(x)))];
/** Where a value falls between the three limits: not achievable below the first, then a close call, achievable, and well achievable. */
export const gradeOf = (x: number, [no, tight, ok]: readonly [number, number, number]): Level => (x < no ? 'no' : x < tight ? 'tight' : x < ok ? 'ok' : 'ample');
/** A time goal between what is possible after the program (can) and what somebody does now. */
export const gradeTime = (aim: number, now: number, can: number): Level => (aim < can + (now - can) * 0.35 ? 'tight' : aim < can + (now - can) * 0.7 ? 'ok' : 'ample');
export type Check = { level: Level; distance: Level; time: Level | null; reasons: Say[] };
export type RunZone = { k: ZoneKey; pct: string; hr: [number | null, number | null] | null; pace: [number, number] | null };   // pace: slow, fast in s/km
export type Say = { k: string; v?: Record<string, string | number> };

export const GOAL_M: Partial<Record<RunGoal, number>> = { start: 5000, '5k': 5000, '10k': 10000, half: 21097, marathon: 42195 };
export const WEEKS: Record<RunGoal, [number, number, number]> = { start: [7, 14, 10], '5k': [4, 16, 8], '10k': [6, 20, 12], half: [8, 20, 12], marathon: [12, 24, 12], base: [4, 16, 8] };   // choice: least, most, usual
export const ZONE_NAME: Record<ZoneKey, string> = { recovery: 'Recovery', lsd: 'Long slow distance', ext: 'Extensive endurance', int: 'Intensive endurance', tempo: 'Tempo interval', resist: 'Resistance' };

// ── zones ────────────────────────────────────────────────────────────────────────────────────────────────
const PCT: Record<ZoneKey, [number, number]> = { recovery: [0, 65], lsd: [65, 70], ext: [70, 75], int: [75, 85], tempo: [85, 90], resist: [90, 95] };
// speed as a share of the maximum speed: read from the three worked lactate tests of the course (aerobic threshold
// 75-80%, anaerobic threshold 90%)
const SPEED: Record<ZoneKey, [number, number]> = { recovery: [0.57, 0.655], lsd: [0.66, 0.725], ext: [0.73, 0.785], int: [0.79, 0.86], tempo: [0.87, 0.925], resist: [0.93, 1] };
const ORDER: ZoneKey[] = ['recovery', 'lsd', 'ext', 'int', 'tempo', 'resist'];

/** The formulas of the course when the maximum was not measured (rather unreliable, the course says). */
export function estimateMaxHr(age: number, sex: string | null | undefined, active: boolean): number {
  return Math.round(active ? 205 - age / 2 : (sex === 'female' ? 226 : 220) - age);
}
export const karvonen = (rest: number, max: number, pct: number) => Math.round(rest + (pct / 100) * (max - rest));

/** Choice (Riegel): a result on one distance as a 10 km time; the course starts from the 10 km time itself. */
export const tenKFrom = (r: { m: number; s: number }) => Math.round(r.s * (10000 / r.m) ** 1.06);
export const predict = (tenK: number, m: number) => Math.round(tenK * (m / 10000) ** 1.06);

export function zones(o: Pick<RunInput, 'hrRest' | 'hrMax' | 'race'>): RunZone[] {
  const rest = o.hrRest, max = o.hrMax, hr = rest && max && max > rest + 30;
  const tenK = o.race ? tenKFrom(o.race) : null;
  const vmax = tenK ? 10000 / tenK / 0.9 : null;   // m/s; the 10 km is run around the anaerobic threshold, 90% of the maximum
  return ORDER.map((k) => ({
    k, pct: k === 'recovery' ? '< 65%' : `${PCT[k][0]}–${PCT[k][1]}%`,
    hr: hr ? [k === 'recovery' ? null : karvonen(rest!, max!, PCT[k][0]), karvonen(rest!, max!, PCT[k][1])] : null,
    pace: vmax ? [Math.round(1000 / (vmax * SPEED[k][0])), Math.round(1000 / (vmax * SPEED[k][1]))] : null,
  }));
}

/** The most the week grows per level: 10%, 12% or 15%. */
export const GROWTH: Record<RunLevel, number> = { 1: 0.1, 2: 0.12, 3: 0.15 };
/** Choice: an easy pace when nothing is known, 6:30 per km. */
export const EASY = 390;
/** The easy pace in s/km: from a recent result, else as filled in, else a usual one. */
export function easyPace(o: Pick<RunInput, 'race' | 'easy'>): number {
  const z = o.race ? zones(o).find((x) => x.k === 'lsd')!.pace : null;
  return z ? (z[0] + z[1]) / 2 : o.easy ?? EASY;
}
const mid = (k: ZoneKey) => (SPEED[k][0] + SPEED[k][1]) / 2;
/** What a run comes to in metres, from the pace of each part. */
function metres(s: Omit<RunSession, 'km'>, easy: number): number {
  const at = (k: ZoneKey) => (easy * mid('lsd')) / mid(k);
  const main: ZoneKey = ({ recovery: 'recovery', ext: 'ext', int: 'int', fartlek: 'int', hills: 'int', tempo: 'tempo' } as Partial<Record<RunKind, ZoneKey>>)[s.kind] ?? 'lsd';
  if (s.kind === 'runwalk') return s.items.reduce((a, x) => a + (x.sets ?? 1) * (((x.duration_s ?? 0) / 480) + ((x.rest_s ?? 0) / 660)) * 1000, 0);   // choice: 8 min per km running, 11 walking
  return s.items.reduce((a, x) => {
    const pace = x.pace_s_per_km ?? at(/^(Inlopen|Uitlopen)/.test(x.exercise_name) ? 'lsd' : main);
    return a + (x.distance_m ?? ((x.sets ?? 1) * (x.duration_s ?? 0) * 1000) / pace) + ((x.sets ?? 1) * (x.rest_s ?? 0) * 1000) / (at('recovery') + 20);
  }, 0);
}
const komma = (km: number) => String(km).replace('.', ',');
const half = (m: number) => Math.max(1, Math.round(m / 500) / 2);
/** The same run with its easy parts in kilometres, on the half; repetitions stay in minutes or metres. */
function inKm(s: Omit<RunSession, 'km'>, easy: number): Omit<RunSession, 'km'> {
  if (s.kind === 'race' || s.kind === 'runwalk') return s;
  const p = (k: ZoneKey) => (easy * mid('lsd')) / mid(k);
  let title = s.title, sec = s.minutes * 60;
  const items = s.items.map((x) => {
    const m = /^(?:(Inlopen|Uitlopen) )?(\d+) min(?: (herstelloop|lange duurloop|extensieve duurloop|op wedstrijdtempo))?$/.exec(x.exercise_name);
    if (!m || !x.duration_s) return x;
    const pace = x.pace_s_per_km ?? p(m[3] === 'herstelloop' ? 'recovery' : m[3] === 'extensieve duurloop' ? 'ext' : 'lsd'), km = half((x.duration_s * 1000) / pace);
    sec += km * pace - x.duration_s;
    if (m[3]) title = title.replace(m[3] === 'op wedstrijdtempo' ? `laatste ${m[2]} min` : /: \d+ min/, m[3] === 'op wedstrijdtempo' ? `laatste ${komma(km)} km` : `: ${komma(km)} km`);
    return { ...x, exercise_name: `${m[1] ? `${m[1]} ` : ''}${komma(km)} km${m[3] ? ` ${m[3]}` : ''}`, distance_m: Math.round(km * 1000), duration_s: null };
  });
  const out = { ...s, items, minutes: Math.max(1, Math.round(sec / 60)) };
  const whole = /^Lange duurloop \(LSD\): [\d,]+ km, laatste/.test(title) ? items.reduce((a, x) => a + (x.distance_m ?? 0), 0) / 1000 : s.kind === 'strides' ? half(metres(out, easy)) : 0;   // the title names the whole run
  return { ...out, title: !whole ? title : s.kind === 'strides' ? `Duurloop: ${komma(whole)} km + versnellingen` : title.replace(/: [\d,]+ km/, `: ${komma(whole)} km`) };
}

function withKm(w: DraftWeek, easy: number, km: boolean): RunWeek {
  const sessions = w.sessions.map((x) => { const s = km ? inKm(x, easy) : x; return { ...s, km: Math.round(metres(s, easy) / 100) / 10 }; });
  const own = sessions.filter((s) => s.kind !== 'race');   // training only, so the taper shows
  return { ...w, sessions, minutes: km ? own.reduce((a, s) => a + s.minutes, 0) : w.minutes, km: Math.round(own.reduce((a, s) => a + s.km, 0)) };
}

/** Pace of a repetition in seconds per km, from the 10 km pace. */
export function repPace(tenK: number, m: number): number {
  const p = tenK / 10;
  return Math.round(m >= 2000 ? p + 8 : m >= 1600 ? p + 4 : m >= 1200 ? p : m >= 1000 ? p - 2.5 : p - 6);   // 1200 m: choice, between its neighbours
}

// ── a time to aim for ────────────────────────────────────────────────────────────────────────────────────
// now: what the recent result is worth on this distance; can: what is realistic at the end of the program.
export type Target = { s: number; pace: number; tenK: number; now: number | null; can: number | null; verdict: 'unknown' | 'easy' | 'ok' | 'hard' };
// Choice: how much faster somebody gets in a week of training, and in one program at most. The better the runner, the less there is to win.
const GAIN = [0.005, 0.0035, 0.002], GAIN_MOST = [0.1, 0.06, 0.03];

export function target(o: Pick<RunInput, 'goal' | 'level' | 'weeks' | 'race' | 'target' | 'ground'>): Target | null {
  const m = GOAL_M[o.goal];
  if (!o.target || !m || o.goal === 'start') return null;
  const up = UPHILL[o.ground ?? 'flat'], now = o.race ? Math.round(predict(tenKFrom(o.race), m) * up) : null;
  const can = now && Math.round(now * (1 - Math.min(GAIN_MOST[o.level - 1], GAIN[o.level - 1] * o.weeks)));
  return { s: o.target, pace: Math.floor(o.target / (m / 1000)), tenK: tenKFrom({ m, s: o.target / up }), now, can,   // rounded down: "under 3 hours" is under it
    verdict: !now || !can ? 'unknown' : o.target < can ? 'hard' : o.target > now * 1.03 ? 'easy' : 'ok' };
}

/** A time typed for a distance: "3:00" is three hours for a marathon and "25" is 25 minutes for 5 km. Null when it cannot be meant. */
export function parseRaceTime(v: string, m: number): number | null {
  const p = v.trim().toLowerCase().replace(/\s*(?:uur|hours?|heures?|[uh])\s*/, ':').replace(/\s*(?:min(?:uten|utes)?|')\s*$/, '').replace(/:$/, '').split(/[:.]/).map((x) => x.trim());
  if (p.length > 3 || p.some((x) => !/^\d{1,3}$/.test(x)) || p.slice(1).some((x) => Number(x) > 59)) return null;
  const [a, b = 0, c = 0] = p.map(Number);
  const read = p.length === 3 ? [a * 3600 + b * 60 + c] : [a * 60 + b, a * 3600 + b * 60];   // minutes first, then hours
  return read.find((s) => s / (m / 1000) >= 150 && s / (m / 1000) <= 720) ?? null;
}
/** 10800 → 3:00:00, 1500 → 25:00 */
export const raceTime = (s: number) => (s >= 3600 ? `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(Math.round(s % 60)).padStart(2, '0')}` : mmss(s));

// ── text ─────────────────────────────────────────────────────────────────────────────────────────────────
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
const FEEL: Record<ZoneKey, string> = {
  recovery: 'Heel rustig: je loopt om te herstellen.', lsd: 'Zeer comfortabel: je kan vlot praten.', ext: 'Comfortabel: je kan nog in zinnen praten.',
  int: 'Minder comfortabel: praten gaat moeilijker.', tempo: 'Zwaar maar gecontroleerd, rond je tempo van 10 tot 15 km.', resist: 'Heel zwaar.',
};
const EVEN = 'De tweede helft moet even snel kunnen als de eerste.';
export function guide(z: RunZone, pace = true): string {
  return [z.hr && (z.hr[0] == null ? `Hartslag onder ${z.hr[1]}.` : `Hartslag ${z.hr[0]}–${z.hr[1]}.`), pace && z.pace && `Tempo ${mmss(z.pace[0])}–${mmss(z.pace[1])} per km.`, FEEL[z.k]].filter(Boolean).join(' ');
}
const item = (exercise_name: string, o: Partial<RunItem> = {}): RunItem => ({ exercise_name, sets: null, rest_s: null, duration_s: null, distance_m: null, pace_s_per_km: null, notes: '', ...o });

// ── start to run: the scheme of the course, minutes of running and walking ───────────────────────────────
const START: [number, number][][] = [
  [[1, 1], [2, 2], [2, 2], [2, 2], [2, 2], [1, 1]], [[1, 1], [1, 1], [3, 3], [3, 3], [2, 2], [2, 2]], [[2, 2], [2, 2], [4, 3], [3, 3], [3, 3]],
  [[3, 2], [4, 3], [4, 3], [3, 2], [3, 2]], [[4, 3], [5, 3], [5, 3], [4, 3]], [[5, 2], [7, 2], [7, 2], [5, 2]], [[8, 2], [10, 3], [8, 2]], [[11, 2], [11, 2], [8, 1]], [[13, 2], [13, 2], [8, 1]],
];
const START_WEEKS = { normal: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], slower: [1, 1, 2, 3, 3, 4, 5, 5, 6, 7, 7, 8, 9, 10], faster: [1, 3, 5, 6, 8, 9, 10] };   // slower and faster: choice, the course only names the idea

function startToRun(o: RunInput): DraftWeek[] {
  const days = spread(o.days, 3);
  return START_WEEKS[o.speed ?? 'normal'].map((w, i) => {
    const sessions = days.map((day, d): Draft => {
      if (w === 10) {
        if (d === days.length - 1) return { day, kind: 'race', title: '5 km-test', minutes: 40, hard: 0, items: [item('5 km lopen', { distance_m: 5000, notes: 'Rustig vertrekken. Wandel gerust even als het nodig is.' })] };
        const m = d === 0 ? 28 : 30;
        return { day, kind: 'runwalk', title: `Duurloop: ${m} min`, minutes: m, hard: 0, items: [item(`${m} min rustig lopen`, { duration_s: m * 60, notes: 'Wandel 1 of 2 min als je het nodig hebt. Loop zo rustig dat je kan blijven praten.' })] };
      }
      const rows: { r: number; w: number; n: number }[] = [];
      for (const [r, k] of START[w - 1]) { const p = rows.at(-1); if (p && p.r === r && p.w === k) p.n++; else rows.push({ r, w: k, n: 1 }); }
      const total = START[w - 1].reduce((a, [r, k]) => a + r + k, 0), run = START[w - 1].reduce((a, [r]) => a + r, 0);
      return { day, kind: 'runwalk', title: `Run-walk: ${run} min lopen`, minutes: total, hard: 0,
        items: rows.map((x) => item(`${x.n}× ${x.r} min lopen, ${x.w} min wandelen`, { sets: x.n, duration_s: x.r * 60, rest_s: x.w * 60, notes: 'Loop heel rustig: je moet kunnen blijven praten.' })) };
    });
    return { week: i + 1, phase: 'build', minutes: sessions.reduce((a, s) => a + s.minutes, 0), hard: 0, sessions };
  });
}

/** n of the chosen days, with a rest day between them where that is possible. */
function spread(days: number[], n: number): number[] {
  const d = [...new Set(days)].sort((a, b) => a - b);
  if (d.length <= n) return d;
  let best = d.slice(0, n), score = -1;
  const pick = (from: number, got: number[]) => {
    if (got.length === n) { const gaps = got.map((x, i) => (i ? x - got[i - 1] : x + 7 - got[n - 1])); const s = Math.min(...gaps); if (s > score) { score = s; best = got; } return; }
    for (let i = from; i < d.length; i++) pick(i + 1, [...got, d[i]]);
  };
  pick(0, []);
  return best;
}

// ── the week ─────────────────────────────────────────────────────────────────────────────────────────────
type Role = 'Q' | 'I' | 'E' | 'R' | 'L';   // hardest, second hard one, extensive, recovery, long
const ROLES: Record<number, Role[]> = { 1: ['L'], 2: ['Q', 'L'], 3: ['Q', 'E', 'L'], 4: ['Q', 'E', 'R', 'L'], 5: ['Q', 'R', 'I', 'E', 'L'], 6: ['Q', 'R', 'I', 'E', 'R', 'L'], 7: ['Q', 'R', 'I', 'E', 'R', 'R', 'L'] };
const NEXT_DAY: Record<number, Role[]> = { 3: ['E', 'Q'], 4: ['E', 'Q', 'R'], 5: ['R', 'Q', 'E', 'I'], 6: ['R', 'Q', 'E', 'I', 'R'], 7: ['R', 'Q', 'R', 'I', 'E', 'R'] };
// share of the week per run: the order of the worked schedules of the course, with a longer long run (choice of the trainer)
const SHARE: Record<number, Record<Role, number>> = {
  1: { Q: 0, I: 0, E: 0, R: 0, L: 1 }, 2: { Q: 0.4, I: 0, E: 0, R: 0, L: 0.6 }, 3: { Q: 0.28, I: 0, E: 0.24, R: 0, L: 0.48 }, 4: { Q: 0.22, I: 0, E: 0.2, R: 0.14, L: 0.44 },
  5: { Q: 0.18, I: 0.14, E: 0.16, R: 0.12, L: 0.4 }, 6: { Q: 0.16, I: 0.13, E: 0.15, R: 0.1, L: 0.36 }, 7: { Q: 0.145, I: 0.12, E: 0.14, R: 0.0875, L: 0.33 },
};

/** Which run on which chosen day: the long one in the weekend, the hardest one with the most rest before it. */
export function roles(days: number[]): { day: number; role: Role }[] {
  const d = [...new Set(days)].sort((a, b) => a - b), n = d.length;
  if (!n) return [];
  const long = d.includes(7) ? 7 : d.includes(6) ? 6 : d[(d.indexOf(d.reduce((b, x) => (gapBefore(d, x) > gapBefore(d, b) ? x : b), d[0])) + n - 1) % n];   // the day before the longest break
  const at = d.indexOf(long), after = [...d.slice(at + 1), ...d.slice(0, at)];
  // the day after the long run is not for the hardest run, when another day can take it
  const r = after.length > 1 && (after[0] - long + 7) % 7 === 1 ? NEXT_DAY[n] : ROLES[n];
  return [...after.map((day, i) => ({ day, role: r[i] })), { day: long, role: 'L' as Role }].sort((a, b) => a.day - b.day);
}
const gapBefore = (d: number[], x: number) => { const i = d.indexOf(x); return i ? x - d[i - 1] : x + 7 - d[d.length - 1]; };

/** Minutes a week: up to 10-15% more, a lighter week 4, 8, 12 …, and less before the race. */
export function volume(base: number, weeks: number, goal: RunGoal, level: RunLevel, most: number): { minutes: number; phase: Phase }[] {
  const up = GROWTH[level];
  // from the marathon case of the course (78 → 63 → 21 km before the race); the others: choice, shorter
  const taper = goal === 'marathon' ? [0.8, 0.27] : goal === 'half' ? [0.8, 0.4] : goal === 'base' ? [] : [0.6];
  const out: { minutes: number; phase: Phase }[] = [];
  let peak = base, rested = false;
  for (let w = 1; w <= weeks - taper.length; w++) {
    if (w % 4 === 0) { out.push({ minutes: peak * 0.9, phase: 'light' }); rested = true; continue; }
    if (w > 1 && !rested) peak = Math.min(Math.max(most, base), peak * (1 + up));
    rested = false;
    out.push({ minutes: peak, phase: 'build' });
  }
  taper.forEach((f, i) => out.push({ minutes: peak * f, phase: i === taper.length - 1 ? 'race' : 'taper' }));
  return out;
}

const MOST: Record<RunGoal, number> = { start: 0, '5k': 180, '10k': 260, half: 340, marathon: 450, base: 260 };        // choice: minutes a week
const LONG: Record<RunGoal, number> = { start: 0, '5k': 75, '10k': 100, half: 140, marathon: 180, base: 100 };        // choice, except 180: the course's limit
// The share of hard running (choice of the trainer): 70/30 recreational, counted in trainings (30% of the minutes would take
// two hard runs out of three); 80/20 experienced and 90/10 competitive, counted in minutes, as in the marathon case of the course.
export const HARD = [0.3, 0.2, 0.1];
export type Split = { by: 'runs' | 'minutes'; easy: number; hard: number; weekly: number };   // percentages; weekly: hard minutes in a normal week
export const isHard = (s: { hard: number }) => s.hard > 0;
function splitOf(weeks: RunWeek[], level: RunLevel): Split {
  const w = weeks.filter((x) => x.phase !== 'race'), runs = w.flatMap((x) => x.sessions), normal = w.filter((x) => x.phase === 'build');
  const sum = (l: RunSession[], k: 'hard' | 'minutes') => l.reduce((a, x) => a + x[k], 0);
  const hard = Math.round(100 * (level > 1 ? sum(runs, 'hard') / Math.max(1, sum(runs, 'minutes')) : runs.filter(isHard).length / Math.max(1, runs.length)));
  return { by: level > 1 ? 'minutes' : 'runs', easy: 100 - hard, hard, weekly: Math.round(normal.reduce((a, x) => a + x.hard, 0) / Math.max(1, normal.length)) };
}

const INT: [number, number][] = [[2, 3], [3, 3], [2, 5], [3, 4], [3, 5], [3, 6], [2, 9], [3, 7], [3, 8], [3, 9], [3, 10], [3, 12], [3, 15]];
// repetitions at race pace, times × minutes, shorter for a shorter race (choice)
const PACE: Partial<Record<RunGoal, [number, number][]>> = {
  '5k': [[3, 2], [4, 2], [5, 2], [4, 3], [5, 3], [6, 3]], '10k': [[2, 4], [3, 4], [4, 4], [3, 6], [4, 6], [3, 8], [3, 10]],
  half: [[2, 5], [2, 8], [3, 8], [2, 15], [3, 12], [3, 15]], marathon: [[2, 6], [2, 10], [3, 10], [2, 20], [3, 15], [3, 20]],
};
const TEMPO: [number, number][] = [[2, 3], [3, 3], [4, 3], [4, 4], [5, 4], [6, 4], [5, 5], [6, 5]];
const TRACK: [number, number][][] = [   // sets × metres; from the course's schedule and its equal sessions
  [[3, 1000]], [[4, 800]], [[4, 1000]], [[5, 800]], [[2, 2000]], [[3, 1600]], [[2, 1600], [2, 1000]], [[3, 2000]], [[2, 1600], [3, 1000]], [[1, 2000], [1, 1600], [1, 1200], [1, 1000], [1, 800]],
  [[4, 2000]], [[2, 2000], [2, 1600], [1, 1200]], [[5, 2000]],
];

export function runPlan(o: RunInput): RunPlan {
  const zs = zones(o), Z = Object.fromEntries(zs.map((z) => [z.k, z])) as Record<ZoneKey, RunZone>;
  const tenK = o.race ? tenKFrom(o.race) : null, warnings: Say[] = [];
  if (o.goal === 'start') return { weeks: startToRun(o).map((w) => withKm(w, EASY, false)), zones: [], tenK, warnings, target: null, check: null, split: null };

  const days = roles(o.days), n = days.length, share = SHARE[n];
  // on some days the hard run can only come right before or after the long one: then it stays easy
  const Qd = days.find((d) => d.role === 'Q')?.day, Ld = days.find((d) => d.role === 'L')?.day, inRow = !!Qd && !!Ld && [1, 6].includes((Ld - Qd + 7) % 7);
  if (inRow) warnings.push({ k: 'On these days your other run comes right before or after the long run. So it stays easy. With a rest day in between you can also train faster.' });
  const easy = Z.lsd.pace || o.easy ? easyPace(o) : null;                                    // s/km
  const longest = Math.min(LONG[o.goal], easy ? (30000 / 1000) * easy / 60 : 999);           // never over 30 km
  const plan = volume(o.minutes, o.weeks, o.goal, o.level, MOST[o.goal] * [1, 1.15, 1.5][o.level - 1]);
  let reach = o.longest ? (o.longest / 1000) * (easy ?? EASY) / 60 : null;                   // minutes: the longest run so far
  const first = reach;
  const step = o.minutes >= 120 && o.unit !== 'km' ? 5 : 1, round = (m: number) => Math.round(m / step) * step;
  const track = !!tenK && o.level >= 2 && o.goal !== 'base' && o.minutes >= 150;
  let turn = 0;

  // ── race pace: from what the runner can do now towards the goal, but never faster than what is realistic ──
  const aim = target(o), km = (GOAL_M[o.goal] ?? 0) / 1000;
  const to = aim ? Math.max(aim.pace, aim.can ? Math.floor(aim.can / km) : 0) : 0, from = aim ? Math.max(to, aim.now ? Math.floor(aim.now / km) : 0) : 0;
  const lastBuild = Math.max(2, plan.filter((x) => x.phase !== 'taper' && x.phase !== 'race').length);
  const paceIn = (w: number) => Math.round(from + (to - from) * Math.min(1, (w - 1) / (lastBuild - 1)));
  const paceNote = (w: number) => (paceIn(w) > aim!.pace ? 'Zo groei je week na week naar je doel.' : 'Dit is het tempo van je doel: loop gelijkmatig en niet sneller.');
  // how many hard trainings so far, to keep to the share over the whole program; which kind is next goes by turns
  let runsSoFar = 0, hardSoFar = 0, minSoFar = 0, hardMin = 0, q = 0, grew = 0;
  const full = new Map<Role, number>();   // the last full week, before the light one or the race
  let specific = 0;   // race-pace runs so far: in turn as repetitions and at the end of the long run

  const run = (day: number, kind: 'recovery' | 'lsd' | 'ext', m: number): Draft => {
    const z = Z[kind], name = { recovery: 'herstelloop', lsd: 'lange duurloop', ext: 'extensieve duurloop' }[kind];
    const title = { recovery: 'Herstelloop', lsd: 'Lange duurloop (LSD)', ext: 'Extensieve duurloop' }[kind];
    return { day, kind, title: `${title}: ${m} min`, minutes: m, hard: 0, items: [item(`${m} min ${name}`, { duration_s: m * 60, notes: `${guide(z)}${kind === 'recovery' ? '' : ` ${EVEN}`}${kind === 'lsd' && o.ground === 'hilly' ? ' Kies een heuvelachtig parcours.' : ''}${m > 75 ? ' Neem drinken mee.' : ''}` })] };
  };
  /** Warm-up, the hard part, and the rest of the time easy again. */
  const around = (day: number, kind: RunKind, title: string, total: number, core: RunItem[], coreMin: number, hard: number): Draft => {
    const left = Math.max(15, total - coreMin), before = Math.min(20, Math.max(10, Math.round(left * 0.6))), after = Math.max(5, Math.round(left - before));
    return { day, kind, title, minutes: Math.round(before + coreMin + after), hard, items: [item(`Inlopen ${before} min`, { duration_s: before * 60, notes: guide(Z.lsd) }), ...core, item(`Uitlopen ${after} min`, { duration_s: after * 60, notes: guide(Z.lsd, false) })] };
  };
  const best = (list: [number, number][], budget: number) => list.filter(([a, b]) => a * b <= budget).at(-1) ?? null;

  const intensive = (day: number, total: number, budget: number, kind: 'int' | 'fartlek' | 'hills'): Draft | null => {
    const room = (total - 15) * 0.7;
    const p = kind === 'hills' ? ([[3, 2], [4, 2], [4, 3], [5, 3], [6, 3], [7, 3], [8, 3]] as [number, number][]).filter(([a, b]) => a * b <= Math.min(budget, room)).at(-1) ?? null : best(INT, Math.min(45, budget, room));
    if (!p) return null;
    const [k, m] = p, rest = m <= 3 ? 2 : 3;
    const what = { int: 'intensieve duur', fartlek: 'sneller op gevoel', hills: 'bergop' }[kind], back = kind === 'hills' ? 'rustig terug' : 'joggen';
    const note = kind === 'fartlek' ? 'Vaartspel: versnel op gevoel of waar het parcours het vraagt.' : kind === 'hills' ? 'Loop bergop met korte passen. Geen helling in de buurt? Neem een brug of de loopband.' : '';
    const title = { int: 'Intensieve duurloop', fartlek: 'Fartlek', hills: 'Heuvels' }[kind];
    return around(day, kind, `${title}: ${k}× ${m} min`, total, [item(`${k}× ${m} min ${what}, ${rest} min ${back}`, { sets: k, duration_s: m * 60, rest_s: rest * 60, notes: `${guide(Z.int, kind === 'int')}${note ? ` ${note}` : ''}` })], k * m + (k - 1) * rest, k * m);
  };
  const atPace = (day: number, total: number, budget: number, w: number): Draft | null => {
    const p = best(PACE[o.goal]!, Math.min(budget, (total - 15) * 0.7));
    if (!p) return null;
    const [k, m] = p, rest = m <= 4 ? 2 : 3;
    return around(day, 'pace', `Wedstrijdtempo: ${k}× ${m} min`, total, [item(`${k}× ${m} min op wedstrijdtempo, ${rest} min joggen`, { sets: k, duration_s: m * 60, rest_s: rest * 60, pace_s_per_km: paceIn(w), notes: paceNote(w) })], k * m + (k - 1) * rest, k * m);
  };
  const longAtPace = (day: number, m: number, fast: number, w: number): Draft => ({
    day, kind: 'lsd', title: `Lange duurloop (LSD): ${m} min, laatste ${fast} min op wedstrijdtempo`, minutes: m, hard: fast,
    items: [item(`${m - fast} min lange duurloop`, { duration_s: (m - fast) * 60, notes: `${guide(Z.lsd)}${m > 75 ? ' Neem drinken mee.' : ''}` }),
      item(`${fast} min op wedstrijdtempo`, { duration_s: fast * 60, pace_s_per_km: paceIn(w), notes: paceNote(w) })],
  });
  const tempo = (day: number, total: number, budget: number, at: number): Draft | null => {
    if (track) {
      const time = (s: [number, number][]) => s.reduce((a, [k, m]) => a + (k * m * repPace(tenK!, m)) / 60000, 0);
      const jog = Math.round(((0.4 * (Z.recovery.pace![1] + 20)) / 10)) * 10;               // 400 m easy between the repetitions
      const fit = TRACK.filter((s) => time(s) <= budget).sort((a, b) => time(a) - time(b));
      const s = fit[Math.max(0, fit.length - 3 + at)] ?? fit.at(-1);
      if (s) {
        const reps = s.reduce((a, [k]) => a + k, 0), hard = time(s);
        const title = `Tempo-interval: ${s.length > 3 ? s.map(([, m]) => m).join('-') + ' m' : s.map(([k, m]) => `${k}× ${m} m`).join(' + ')}`;
        return around(day, 'tempo', title, total, s.map(([k, m]) => { const p = repPace(tenK!, m); return item(`${k}× ${m} m, 400 m joggen`, { sets: k, distance_m: k * m, rest_s: jog, pace_s_per_km: p, notes: `${mmss((p * m) / 1000)} per herhaling. ${guide(Z.tempo, false)}` }); }), hard + ((reps - 1) * jog) / 60, hard);
      }
    }
    const p = best(TEMPO, Math.min(budget, (total - 15) * 0.55));
    if (!p) return null;
    const [k, m] = p;
    return around(day, 'tempo', `Tempo-interval: ${k}× ${m} min`, total, [item(`${k}× ${m} min tempo-interval, ${m} min joggen`, { sets: k, duration_s: m * 60, rest_s: m * 60, notes: guide(Z.tempo) })], k * m + (k - 1) * m, k * m);
  };

  const weeks = plan.map(({ minutes: V, phase }, i): DraftWeek => {
    const w = i + 1, at = i % 4;
    const most: Record<Role, number> = { L: round(longest), R: 45, E: 90, I: 75, Q: 90 };            // the longest each run may be
    // lighter also when the runs are already at their longest: a tenth off what they were
    const usual = (r: Role) => (phase === 'light' ? 0.9 * Math.min(most[r], (V / 0.9) * share[r]) : V * share[r]);
    // the long run starts where somebody is now and grows by the percentage of the level (at least 8 minutes); what it leaves goes to the other runs
    let long = Math.min(most.L, usual('L'));
    if (reach && first && n > 1) {
      const grown = w === 1 ? reach : phase === 'build' ? Math.max(reach * (1 + GROWTH[o.level]), reach + 8) : reach;
      if (phase === 'build' || phase === 'light') long = Math.max(long, Math.min(first, V * 0.55) * (phase === 'light' ? 0.9 : 1));
      long = Math.min(long, grown * (phase === 'light' ? 0.9 : 1), most.L);
      if (phase === 'build') reach = Math.max(reach, long);
    }
    const others = days.filter((d) => d.role !== 'L').reduce((a, d) => a + usual(d.role), 0), left = Math.min(most.L, usual('L')) - long;
    // the week before the race: less than the last full week really was, and the long run most of all
    const off: Record<Role, number> = { Q: 0.85, I: 0.85, E: 0.8, R: 0.85, L: o.goal === 'marathon' ? 0.65 : 0.75 };
    const part = (r: Role) => (phase === 'taper' && full.size ? full.get(r)! * off[r] : r === 'L' ? long : Math.min(reach && n > 1 ? long : 999, usual(r) * (others ? Math.max(0.5, (others + left) / others) : 1)));   // no run is longer than the long one
    const total = days.reduce((a, d) => a + Math.min(most[d.role], round(part(d.role))), 0);
    if (phase === 'build') { full.clear(); for (const d of days) full.set(d.role, Math.min(most[d.role], part(d.role))); }
    const sessions: Draft[] = [];
    if (phase === 'race') {
      // race week: one short livelier run, easy running, and the race on the last chosen day
      const order = [...days].map((x) => x.day).sort((a, b) => a - b), race = o.raceDay ?? order.at(-1)!;
      let before = order.filter((d) => d < race);
      if (before.length > 2 && before.at(-1) === race - 1) before = before.slice(0, -1);   // choice: rest on the day before the race
      before.forEach((day, k) => {
        const m = Math.max(20, Math.min(45, round((V * (k ? 0.3 : 0.4)) / Math.max(1, before.length / 3))));
        const sharp = k === 0 && before.length > 1 && race - day >= 3;
        sessions.push((sharp ? (aim && atPace(day, Math.max(30, m), 12, w)) || intensive(day, Math.max(30, m), 10, 'int') : null) ?? run(day, 'recovery', m));
      });
      const m = GOAL_M[o.goal]!, name = { '5k': '5 km', '10k': '10 km', half: 'Halve marathon', marathon: 'Marathon' }[o.goal as '5k'], t = aim?.s ?? (tenK ? predict(tenK, m) : null);
      sessions.push({ day: race, kind: 'race', title: `${name}: wedstrijd of test`, minutes: Math.min(600, Math.round((t ?? (m / 1000) * 390) / 60)), hard: 0,
        items: [item(`${name} wedstrijd of test`, { distance_m: m, ...(aim && aim.verdict !== 'hard' && aim.verdict !== 'unknown' ? { pace_s_per_km: aim.pace } : {}),
          notes: !aim ? 'Rustig vertrekken en gelijkmatig lopen. Noteer je tijd.'
            : `Doel: onder ${raceTime(aim.s)}, dat is ${mmss(aim.pace)} per km. ${aim.verdict === 'hard' || aim.verdict === 'unknown' ? 'Kies je starttempo volgens hoe de laatste trainingen op wedstrijdtempo gingen.' : 'Vertrek niet sneller dan dat.'} Noteer je tijd.` })] });
    } else {
      const light = phase === 'light', from2 = o.level === 1 && w <= 2 && o.weeks > 5;   // the first two weeks of a beginner: hard, but short
      const spot = (r: Role) => days.find((d) => d.role === r)?.day, dist = (a: number, b: number) => Math.min((a - b + 7) % 7, (b - a + 7) % 7);
      // a second hard run only two days or more from the first one, and never the day before the long run
      const second = spot('I') ?? ((n === 4 || (n === 3 && o.level === 2 && total * 0.2 > 35)) && dist(spot('E')!, spot('Q')!) >= 2 && (spot('L')! - spot('E')! + 7) % 7 !== 1 ? spot('E') : undefined);
      const due = HARD[o.level - 1] * (runsSoFar + n) - hardSoFar;                       // hard trainings to go to be on the share this week
      const count = inRow ? 0 : o.level > 1 ? (second && !light && n >= (o.level === 2 ? 3 : 5) ? 2 : 1) : Math.max(0, Math.min(second && !light ? 2 : 1, Math.round(due - (light ? 0.4 : 0))));
      // minutes: a beginner at most the share of the week; the others what brings the whole program to it
      const H = HARD[o.level - 1], budget = (o.level > 1 ? Math.max(0, Math.min(H * (minSoFar + total) - hardMin, total * H * 1.25)) : total * H) * (light ? 0.6 : 1);
      // a beginner builds the hard minutes up: 6, 9 and then at most 5 more each time, up to half an hour
      const limit = o.level > 1 ? 99 : from2 ? (w === 1 ? 6 : 9) : light ? 12 : Math.min(phase === 'taper' ? 18 : 30, (grew || (o.weeks > 5 ? 4 : 7)) + 5);
      // race pace: every third hard training in the first half, every other one after that, and while tapering
      const special = !!aim && count > 0 && !light && !from2 && (phase === 'taper' || (w > plan.length / 2 ? q % 2 === 0 : q % 3 === 2));
      const L = Math.max(15, Math.min(round(part('L')), round(longest))), far = o.goal === 'half' || o.goal === 'marathon';
      const end = special && far && phase === 'build' && specific % 2 === 1 ? Math.floor(Math.min(budget * 0.6, L * 0.35, o.goal === 'half' ? 40 : 60) / 5) * 5 : 0;
      const finish = end >= 10 ? end : 0;
      if (special) specific++;
      const hardQ = count > (finish ? 1 : 0), hardI = !finish && count > 1;
      // a hard run gets the time its hard part needs, out of the easy runs next to it (never the long one)
      const shareQ = track ? 0.5 : 0.6, wish = (r: Role) => (from2 || light ? 0 : r === 'Q' && hardQ ? (finish ? budget - finish : hardI ? budget * shareQ : budget) : spot(r) === second && hardI ? budget * (1 - shareQ) : 0);
      const mins = new Map<Role, number>(days.map((d) => [d.role, part(d.role)])), hardRole = (r: Role) => r === 'Q' ? hardQ : hardI && spot(r) === second && r !== 'R';
      const spare = days.filter((d) => d.role !== 'L' && !hardRole(d.role)), floor = [0.8, 0.6, 0.7][o.level - 1];
      let pot = spare.reduce((a, d) => a + Math.max(0, part(d.role) - Math.max(20, part(d.role) * floor)), 0); const pot0 = pot;
      for (const k of ['Q', 'I', 'E'] as Role[]) if (spot(k) && hardRole(k) && wish(k)) { const add = Math.max(0, Math.min(pot, Math.min(k === 'Q' ? 90 : 75, long * 1.1, wish(k) / 0.62 + 15) - part(k))); mins.set(k, part(k) + add); pot -= add; }
      if (pot0) for (const d of spare) mins.set(d.role, part(d.role) - Math.max(0, part(d.role) - Math.max(20, part(d.role) * floor)) * ((pot0 - pot) / pot0));
      for (const { day, role } of days) {
        const m = Math.max(15, round(mins.get(role)!));
        if (phase === 'taper' && (o.raceDay ?? 7) <= 3 && role === 'L') sessions.push(run(day, 'recovery', Math.min(45, m)));   // the race is only days away
        else if (role === 'L' && finish) sessions.push(longAtPace(day, L, finish, w));
        else if (role === 'L') sessions.push(run(day, 'lsd', Math.max(15, Math.min(m, round(longest)))));
        else if (role === 'R') sessions.push(run(day, 'recovery', Math.min(45, m)));
        else if (role !== 'Q') {
          const cap = Math.min(role === 'I' ? 75 : 90, m);
          sessions.push((hardI && day === second && intensive(day, cap, Math.min(limit, budget * (1 - shareQ)), 'int')) || run(day, 'ext', cap));
        } else {
          const cap = Math.min(90, m), mine = Math.min(limit, finish ? budget - finish : hardI ? budget * shareQ : budget);
          const spice = o.ground ? (o.ground === 'hilly' ? 'hills' : 'fartlek') : (['fartlek', 'hills'] as const)[turn % 2], kind = q % 3;   // steady blocks, on feel or uphill, and tempo in turn
          let s: Draft | null = null;
          if (hardQ && special && !finish) s = atPace(day, cap, mine, w);
          if (hardQ && !s && kind === 1 && !(track && o.ground !== 'hilly') && !from2) { s = intensive(day, cap, mine, spice); turn++; }
          if (hardQ && !s && !from2) s = track || kind === 2 ? tempo(day, cap, o.level === 1 ? Math.min(20, mine) : mine, q % 4) : intensive(day, cap, mine, 'int');
          if (hardQ && !s) s = intensive(day, cap, mine, 'int');
          if (!hardQ && o.level >= 2 && cap >= 30 && (light || runsSoFar)) s = around(day, 'strides', `Duurloop: ${cap} min + versnellingen`, cap, [item('5× 20 s versnellingen, 4 min rustig', { sets: 5, duration_s: 20, rest_s: 240, notes: 'Snel maar ontspannen, geen sprint.' })], 18, 0);
          sessions.push(s ?? run(day, 'ext', cap));
        }
      }
      if (count > 0) q++;
      grew = Math.max(grew, ...sessions.map((x) => x.hard));
      runsSoFar += n; hardSoFar += sessions.filter(isHard).length; minSoFar += sessions.reduce((a, x) => a + x.minutes, 0); hardMin += sessions.reduce((a, x) => a + x.hard, 0);
    }
    sessions.sort((a, b) => a.day - b.day);
    return { week: w, phase, minutes: sessions.reduce((a, s) => a + (s.kind === 'race' ? 0 : s.minutes), 0),   // training only, so the taper shows
      hard: Math.round(sessions.reduce((a, s) => a + s.hard, 0)), sessions };
  }).map((x) => withKm(x, easy ?? EASY, o.unit === 'km'));

  // ── is it realistic? ──
  const longRun = Math.max(...weeks.flatMap((x) => x.sessions.filter((s) => s.kind === 'lsd').map((s) => s.minutes)));
  const m = GOAL_M[o.goal], pace = easy ?? EASY;
  let check: Check | null = null;
  if (m) {
    const reasons: Say[] = [], far = (longRun * 60) / pace / (m / 1000) / (m > 30000 ? 0.58 : m > 11000 ? 0.6 : 0.7);   // 1: just long enough (about 7, 12.5 and 24.5 km)
    // choice: shorter than that is not achievable, up to 15% longer is a close call, from 40% on there is plenty in reserve;
    // for a marathon the steps are smaller, as the longest run stops at 30 km
    const steps = m > 30000 ? [1, 1.08, 1.18] as const : [1, 1.15, 1.4] as const;
    let distance: Level = gradeOf(far, steps);
    const v = { c: Math.ceil((steps[2] * (m / 1000) * (m > 30000 ? 0.58 : m > 11000 ? 0.6 : 0.7))), a: Math.round((longRun * 60) / pace), b: Math.round(m / 100) / 10 };
    if (distance === 'ok') reasons.push({ k: 'The longest run in this program is about {a} km. That is enough for {b} km. From about {c} km on you have plenty in reserve.', v });
    if (distance === 'no' || distance === 'tight') reasons.push({ k: distance === 'no' ? 'The longest run in this program is about {a} km. That is too short for {b} km.' : 'The longest run in this program is about {a} km. That is just enough for {b} km.', v });
    if (o.goal === 'marathon') {
      const l = weeks.slice(-12), km = Math.round((l.reduce((a, x) => a + x.minutes, 0) / l.length) * 60 / pace);
      if (km < 40) {
        reasons.push({ k: 'For a marathon, 40 to 50 km a week on average during 12 weeks is advised. This program reaches about {a} km.', v: { a: km } });
        distance = distance === 'no' || km < 30 ? 'no' : 'tight';
      } else if (km < 50 && distance === 'ample') {
        reasons.push({ k: 'This program reaches about {a} km a week on average. That is enough for a marathon. From 50 km on you have more in reserve.', v: { a: km } });
        distance = 'ok';
      }
    }
    if (distance === 'ample') reasons.push({ k: 'The longest run in this program is about {a} km. That is a good basis for {b} km.', v });
    const time: Level | null = !aim || !aim.now || !aim.can ? null : aim.verdict === 'hard' ? 'no' : gradeTime(aim.s, aim.now, aim.can);
    check = { level: worstOf(time ? [distance, time] : [distance]), distance, time, reasons };
  }
  // every run has a longest length, so a lot of running on few days does not all fit
  if (weeks[0].minutes < o.minutes * 0.83 && first && n > 1 && first < o.minutes / n) warnings.push({ k: 'Your longest run now is short for what you run in a week on {n} days. So week 1 starts lower, at about {a} km, and builds up from there.', v: { n, a: weeks[0].km } });
  else if (weeks[0].minutes < o.minutes * 0.83) warnings.push({ k: 'What you run now does not fit in {n} days: single runs would get too long. Week 1 is about {a} km. Choose an extra running day to keep your level.', v: { n, a: weeks[0].km } });
  if (o.minutes / n < 15) warnings.push({ k: 'That is many days for your current volume. Fewer days give longer, more useful runs.' });
  if (n >= 2 && [...o.days].sort((a, b) => a - b).every((d, i, l) => !i || d - l[i - 1] === 1) && n <= 4) warnings.push({ k: 'Your running days follow each other. With rest days in between you recover better.' });
  return { weeks, zones: zs, tenK, warnings, target: aim, check, split: splitOf(weeks, o.level) };
}

/** When a goal is not achievable: the fewest weeks with which it is (unless the race has a date), and the longest shorter distance that does fit. */
export function instead(o: RunInput, fixedWeeks: boolean): { weeks: number | null; goal: RunGoal | null } {
  const fits = (x: RunInput) => { const c = runPlan(x).check; return !!c && c.level !== 'no'; };
  let weeks: number | null = null;
  if (!fixedWeeks) for (let w = o.weeks + 1; w <= WEEKS[o.goal][1] && !weeks; w++) if (fits({ ...o, weeks: w })) weeks = w;
  const shorter = (['half', '10k', '5k'] as RunGoal[]).filter((g) => GOAL_M[g]! < (GOAL_M[o.goal] ?? 0));
  const goal = shorter.find((g) => o.weeks >= WEEKS[g][0] && o.weeks <= WEEKS[g][1] && fits({ ...o, goal: g, target: null })) ?? null;
  return { weeks, goal };
}

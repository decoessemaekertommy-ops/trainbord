// A program of weeks towards a Hyrox race: running intervals, strength, easy running, stations and running on tired legs, up to a
// race simulation, a lighter last week and the race. The distances, weights and order are those of the race; the build-up is a
// choice, in line with the running generator: about 10% more a week, every fourth week lighter.
import { STATIONS } from './hyrox.ts';
import { gradeOf, gradeTime, type Level, LEVELS, type Say, worstOf } from './running.ts';

export type HyroxGear = 'race' | 'gym' | 'home' | 'none';
export type HyroxClass = 'women' | 'men' | 'women_pro' | 'men_pro' | 'mixed' | 'women_duo' | 'men_duo';
/** A Hyrox somebody did before: in which division, and the time in seconds. */
export type HyroxBefore = { cls: HyroxClass | 'relay'; s: number };
export type HyroxPlanInput = { level: 1 | 2 | 3; weeks: number; days: number[]; minutes: number; gear: HyroxGear; cls: HyroxClass; runKm: number | null; fiveK: number | null; raceDay?: number | null; prev?: HyroxBefore | null; target?: number | null };   // fiveK, target: seconds
export type HyroxItem = { exercise_name: string; sets: number | null; reps_min: number | null; reps_max: number | null; duration_s: number | null; distance_m: number | null; pace_s_per_km: number | null; rest_s: number | null; notes: string };
export type HyroxKind = 'run' | 'strength' | 'hybrid' | 'race';
export type HyroxSession = { day: number; kind: HyroxKind; title: string; minutes: number; km: number; items: HyroxItem[] };
export type HyroxPhase = 'base' | 'build' | 'special' | 'taper' | 'race';
export type HyroxWeek = { week: number; phase: HyroxPhase; light: boolean; minutes: number; km: number; sessions: HyroxSession[] };
export type HyroxCheck = { level: Level; reasons: Say[] };
export type HyroxPlan = { weeks: HyroxWeek[]; check: HyroxCheck; time: HyroxTime | null; pace: number; warnings: Say[] };
export const HYROX_WEEKS = [6, 8, 10, 12, 14, 16] as const;

/** Race weights: sled push and pull with the sled, one kettlebell, the sandbag, the wall ball. */
type Weights = { push: number; pull: number; farmers: number; lunges: number; wallballs: number };
const OPEN_W: Weights = { push: 102, pull: 78, farmers: 16, lunges: 10, wallballs: 4 }, OPEN_M: Weights = { push: 152, pull: 103, farmers: 24, lunges: 20, wallballs: 6 };
export const RACE_WEIGHTS: Record<HyroxClass, Weights> = { women: OPEN_W, men: OPEN_M, women_pro: OPEN_M, mixed: OPEN_M, women_duo: OPEN_W, men_duo: OPEN_M, men_pro: { push: 202, pull: 153, farmers: 32, lunges: 30, wallballs: 9 } };
const HAS: Record<HyroxGear, string[]> = { race: ['ski', 'slee', 'roei', 'kb', 'zak', 'wb', 'db'], gym: ['roei', 'kb', 'db', 'mb', 'plates', 'trx', 'el'], home: ['db'], none: [] };
const PACE = [390, 330, 285] as const, FIRST_KM = [4, 7, 10] as const;   // seconds per km in the race, and the longest run, when they do not say

const item = (exercise_name: string, x: Partial<HyroxItem> = {}): HyroxItem => ({ exercise_name, sets: null, reps_min: null, reps_max: null, duration_s: null, distance_m: null, pace_s_per_km: null, rest_s: null, notes: '', ...x });
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
export const hms = (s: number) => { const m = Math.round(s / 60 * 60); return m >= 3600 ? `${Math.floor(m / 3600)}:${String(Math.floor((m % 3600) / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}` : `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
const mss = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}`;
const BELLS = [8, 12, 16, 20, 24, 28, 32];
const step = (kg: number, by: number) => Math.max(by, Math.round(kg / by) * by);

type Role = 'run' | 'strength' | 'strength2' | 'easy' | 'engine' | 'race' | 'easy2';
/** Which training on which day: strength, stations and simulations ask the whole body, so they do not follow each other when the days allow it. */
const BODY: Partial<Record<Role, number>> = { strength: 1, strength2: 1, engine: 1, race: 1 };
export function hyroxWeek(roles: Role[], days: number[]): Role[] {
  let best = roles, low = Infinity;
  const cost = (l: Role[]) => {
    let c = l.reduce((a, r, i) => a + Math.abs(i - roles.indexOf(r)) * 0.1, 0) + (l.length - 1 - l.indexOf('race')) * 1.5;
    l.forEach((a, i) => l.forEach((b, j) => {
      if ((days[j] - days[i] + 7) % 7 !== 1) return;
      if (BODY[a] && BODY[b]) c += 12; else if ((a === 'run' && b === 'race') || (a === 'race' && b === 'run')) c += 7; else if (BODY[a] && b === 'run') c += 2;
    }));
    return c;
  };
  const walk = (got: Role[], left: Role[]) => { if (!left.length) { const c = cost(got); if (c < low - 1e-9) { low = c; best = got; } return; } left.forEach((x, i) => walk([...got, x], left.filter((_, j) => j !== i))); };
  walk([], roles);
  return best;
}
const ROLES: Record<number, Role[]> = {
  3: ['run', 'strength', 'race'], 4: ['run', 'strength', 'easy', 'race'], 5: ['strength', 'run', 'easy', 'strength2', 'race'], 6: ['strength', 'run', 'strength2', 'easy', 'easy2', 'race'],
};
type Lift = [name: string, how?: 'body' | 'm' | 's'];
const LIFTS: Record<HyroxGear, [Lift[], Lift[]]> = {
  race: [[['Back squat'], ['Sled push', 'm'], ['Roemeense deadlift'], ['Barbell row'], ['Farmers carry met kettlebells', 'm'], ['Dead bug', 'body'], ['Bulgarian split squat']],
    [['Deadlift'], ['Sled pull, hand over hand', 'm'], ['Walking lunges'], ['Dumbbell shoulder press'], ['Lat pulldown'], ['Zijplank', 's'], ['Hip thrust']]],
  gym: [[['Back squat'], ['Roemeense deadlift'], ['Barbell row'], ['Bulgarian split squat'], ['Farmers carry met kettlebells', 'm'], ['Dead bug', 'body'], ['Hip thrust']],
    [['Deadlift'], ['Walking lunges'], ['Lat pulldown'], ['Dumbbell shoulder press'], ['Leg press'], ['Zijplank', 's'], ['One-arm dumbbell row']]],
  home: [[['Goblet squat'], ['Roemeense deadlift met dumbbells'], ['One-arm dumbbell row'], ['Bulgarian split squat'], ['Farmers carry met dumbbells', 'm'], ['Dead bug', 'body'], ['Push-ups', 'body']],
    [['Walking lunges met dumbbells'], ['Dumbbell shoulder press'], ['Hip thrust'], ['Push-ups', 'body'], ['One-arm dumbbell row'], ['Zijplank', 's'], ['Goblet squat']]],
  none: [[['Squat met lichaamsgewicht', 'body'], ['Glute bridge op één been', 'body'], ['Push-ups', 'body'], ['Walking lunges', 'body'], ['Superman', 'body'], ['Dead bug', 'body']],
    [['Reverse lunges', 'body'], ['Push-ups', 'body'], ['Glute bridge op één been', 'body'], ['Squat met lichaamsgewicht', 'body'], ['Superman', 'body'], ['Zijplank', 's']]],
};

// ── what an earlier race says ──
// On average about half of a Hyrox is running, a bit over 40% the stations and 8% the way between them (published averages of
// thousands of results). In a pair everybody runs everything but shares the stations, so the running is a bigger part (choice).
const DUO = ['mixed', 'women_duo', 'men_duo'], RUN = 0.49, WORK = 0.43, RUN_DUO = 0.54;
export const beforePace = (b: HyroxBefore | null | undefined): number | null => (!b || b.cls === 'relay' ? null : Math.round((b.s * (DUO.includes(b.cls) ? RUN_DUO : RUN)) / 8));
const GAIN = [0.006, 0.004, 0.0025], GAIN_MOST = [0.1, 0.06, 0.04];   // how much faster in a week of training, and at most (choice)
export type HyroxTime = { before: number; can: number; aim: number; level: Level | null; run: number; work: number; walk: number };   // run: seconds per km; work, walk: seconds in all
/** The next time that is realistic, only from a race in the same division. */
export function hyroxTime(o: HyroxPlanInput): HyroxTime | null {
  if (!o.prev || o.prev.cls !== o.cls) return null;
  const now = o.prev.s, can = Math.round((now * (1 - Math.min(GAIN_MOST[o.level - 1], GAIN[o.level - 1] * o.weeks))) / 10) * 10;
  const level: Level | null = !o.target ? null : o.target < can * 0.98 ? 'no' : o.target < can ? 'tight' : gradeTime(o.target, now, can), aim = o.target ? Math.max(o.target, can) : can, r = DUO.includes(o.cls) ? RUN_DUO : RUN;
  return { before: now, can, aim, level, run: Math.round((aim * r) / 8), work: Math.round(aim * (0.92 - r)), walk: Math.round(aim * 0.08) };
}

/** Achievable or not: the weeks, the days and how far somebody runs now. Careful averages, not a promise. */
export function hyroxCheck(o: HyroxPlanInput): HyroxCheck {
  const n = o.weeks, found: [Level, Say][] = [[gradeOf(n, [4, 8, 12]), { k: n < 8 ? 'You have {n} weeks. For a first Hyrox count on 8 to 12 weeks.' : '{n} weeks is enough to prepare for a Hyrox.', v: { n } }]];
  if (o.days.length < 4) found.push(['ok', { k: 'With 3 days a week you get everything once. With 4 or 5 days there is more room for easy running.' }]);
  if (o.days.length * o.minutes < 150) found.push(['tight', { k: '{m} minutes of training a week is little for this goal. Take more days or longer workouts.', v: { m: o.days.length * o.minutes } }]);
  if (o.runKm != null) {
    const then = Math.min(12, o.runKm * 1.1 ** (n * 0.75)), v = { a: o.runKm, b: Math.round(then) };
    if (o.runKm >= 8 || (then >= 8 && o.runKm >= 5)) found.push([o.runKm >= 8 ? 'ample' : 'ok', { k: 'A Hyrox has 8 × 1 km of running. With {a} km now you have a good basis for that.', v }]);
    else if (then >= 5) found.push(['tight', { k: 'A Hyrox has 8 × 1 km of running. You run {a} km now and can grow to about {b} km by then.', v }]);
    else found.push(['no', { k: 'A Hyrox has 8 × 1 km of running. You run {a} km now and reach about {b} km by then. That is too little. Take a later race, or start with a relay.', v }]);
  }
  const t = hyroxTime(o);
  if (t?.level) found.push([t.level, { k: t.level === 'no' ? 'You did {a} before. About {b} is realistic after this program, so {c} is too fast for now.' : 'You did {a} before. About {b} is realistic after this program, so {c} is possible.', v: { a: hms(t.before), b: hms(t.can), c: hms(o.target!) } }]);
  const level = worstOf(found.map(([l]) => l));
  return { level, reasons: found.filter(([l]) => level === 'ample' || level === 'ok' || l === 'no' || l === 'tight').sort((a, b) => LEVELS.indexOf(b[0]) - LEVELS.indexOf(a[0])).map(([, s]) => s) };
}
/** Not achievable: the fewest weeks with which it is. */
export const insteadHyrox = (o: HyroxPlanInput): number | null => HYROX_WEEKS.find((w) => w > o.weeks && hyroxCheck({ ...o, weeks: w }).level !== 'no') ?? null;

export function hyroxPlan(o: HyroxPlanInput): HyroxPlan {
  let T = o.minutes;   // a lighter week also has shorter workouts
  const L = o.level - 1, days = [...o.days].sort((a, b) => a - b), n = days.length, w8 = RACE_WEIGHTS[o.cls];
  // the pace: from an earlier Hyrox, else from a 5 km, else an average of the level
  const time = hyroxTime(o), did = time ? time.run : beforePace(o.prev), race = did ?? (o.fiveK ? Math.round((o.fiveK / 5) * 1.12) : PACE[L]), easy = o.fiveK ? Math.round((o.fiveK / 5) * 1.3) : race + 60;
  // how long the stations take: as in the race they did
  const slow = o.prev && !DUO.includes(o.prev.cls) && o.prev.cls !== 'relay' ? clamp((o.prev.s * WORK) / STATIONS.reduce((a, x) => a + x.est[L], 0), 0.6, 1.8) : 1;   // choice: a bit slower than a 5 km, because of the stations
  const longest = clamp(o.runKm ?? FIRST_KM[L], 2, 14), taper = o.weeks >= 8 ? 1 : 0, build = o.weeks - 1 - taper;
  const paced = o.fiveK || did ? race : null;
  let grown = 1;

  /** One station at a share of the race, with what there is; `pct`: share of the race weight. */
  const station = (k: number, share: number, pct: number): { it: HyroxItem; sec: number } => {
    const st = STATIONS[k % 8], a = st.alts.find((x) => x.need.every((m) => HAS[o.gear].includes(m)))!;
    const amount = a.unit === 'm' ? Math.max(10, Math.round((a.per * share) / 10) * 10) : Math.max(5, Math.round((a.per * share) / 5) * 5);
    const real = a === st.alts[0], kg = (w8 as Record<string, number>)[st.k];
    let note = real ? '' : `In plaats van ${st.n === 'SkiErg' ? st.n : st.n.toLowerCase()} (${st.race} in de race)`;
    if (real && kg) {
      const mine = st.k === 'farmers' ? BELLS.reduce((b, x) => (Math.abs(x - kg * pct) < Math.abs(b - kg * pct) ? x : b)) : st.k === 'wallballs' ? kg : step(kg * pct, st.k === 'lunges' ? 5 : 2.5);
      const g = pct >= 1 ? kg : Math.min(kg, mine), two = st.k === 'farmers' ? '2 × ' : '', sled = st.k === 'push' || st.k === 'pull' ? ', slee inbegrepen' : '';
      note = `Gewicht: ${two}${String(g).replace('.', ',')} kg${g < kg ? ` (race: ${two}${kg} kg${sled})` : sled}`;
    }
    const cue = a.q, sec = Math.round(st.est[L] * share * slow);
    return { sec, it: item(a.n, { ...(a.unit === 'm' ? { distance_m: amount } : a.unit === 'reps' ? { reps_min: amount, reps_max: amount } : a.unit === 's' ? { duration_s: amount } : {}), notes: [a.unit === 'cal' ? `${amount} cal` : '', note, cue].filter(Boolean).join('. ') }) };
  };
  const warm = (m: number, run = false) => item(run ? `Inlopen ${m} min` : `Opwarming ${m} min`, { duration_s: m * 60, notes: run ? 'Rustig, op het einde 3 versnellingen van 15 s.' : 'Rustig opbouwen, dan lichte sets van de eerste oefeningen.' });
  const cool = (m: number, run = false) => item(run ? `Uitlopen ${m} min` : `Cooldown ${m} min`, { duration_s: m * 60 });
  const run = (m: number) => item(`Lopen ${m >= 1000 && m % 1000 === 0 ? `${m / 1000} km` : `${m} m`}`, { distance_m: m, pace_s_per_km: paced });

  const easyRun = (day: number, km: number, top: number): HyroxSession => {
    const m = Math.round(clamp((km * easy) / 60, 20, top) / 5) * 5, lsd = m > 50;
    return { day, kind: 'run', title: lsd ? `Lange duurloop (LSD): ${m} min` : `Extensieve duurloop: ${m} min`, minutes: m, km: (m * 60) / easy, items: [item(lsd ? `${m} min lange duurloop` : `${m} min extensieve duurloop`, { duration_s: m * 60, notes: `Je kan de hele tijd blijven praten.${m > 75 ? ' Neem drinken mee.' : ''}` })] };
  };
  const intervals = (day: number, phase: HyroxPhase, f: number, w: number): HyroxSession => {
    const list = phase === 'base' ? [400, 600, 800] : phase === 'build' ? [800, 1000, 600] : L === 0 ? [1000, 800, 1000] : [1000, 1000, 1500], m = L === 0 && phase === 'base' ? list[w % 2] : list[w % 3], rest = m <= 600 ? 75 : m <= 1000 ? 90 : 120;
    const sec = (m / 1000) * race, km = clamp(longest * 0.5 * grown, 1.6, [5, 7, 8][L]) * f;
    const room = (T - 20) * 60, k = clamp(Math.floor(Math.min((km * 1000) / m, (room + rest) / (sec + rest))), 2, 12), core = (k * sec + (k - 1) * rest) / 60;
    // easy running before and after, as far as the time and the longest run of now allow
    const jog = ((longest * 1.2 * grown * f - (k * m) / 1000) * easy) / 60, left = clamp(Math.min(T - core, jog), 15, 45), up = Math.round(clamp(left * 0.55, 10, 25)), down = Math.max(5, Math.min(20, Math.round(left - up)));
    return { day, kind: 'run', title: `Hyrox-intervallen: ${k}× ${m} m`, minutes: Math.round(core) + up + down, km: (k * m) / 1000 + ((up + down) * 60) / easy,
      items: [warm(up, true), item(`${k}× ${m} m op Hyrox-tempo, ${rest} s wandelen`, { sets: k, distance_m: k * m, rest_s: rest, pace_s_per_km: paced, notes: paced ? `${mss((race * m) / 1000)} per herhaling. Elke herhaling even snel.` : 'Stevig, maar elke herhaling even snel. Je kan nog enkele woorden zeggen.' }), cool(down, true)] };
  };
  const strength = (day: number, phase: HyroxPhase, second: boolean, light: boolean): HyroxSession => {
    const hard = phase === 'base' ? 0 : phase === 'build' ? 1 : 2, sets = Math.max(2, (o.level === 1 ? 3 : hard === 1 ? 4 : 3) - (light ? 1 : 0));
    const [a, b] = ([[[10, 12], [8, 10], [8, 10]], [[8, 10], [6, 8], [5, 6]], [[8, 10], [5, 6], [3, 5]]] as const)[L][hard], rest = hard === 0 ? 75 : hard === 1 ? 105 : 120;
    let left = (T - 15) * 60; const rows: HyroxItem[] = [];
    for (const [name, how] of LIFTS[o.gear][second ? 1 : 0]) {
      const r = how === 'body' ? 45 : how === 's' ? 45 : rest, t = sets * ((how === 'm' ? 35 : 45) + r);
      if (rows.length >= 3 && t > left) continue;
      left -= t;
      rows.push(item(name, { sets, rest_s: r, ...(how === 'm' ? { distance_m: name.startsWith('Farmers') ? 40 : 20 } : how === 's' ? { duration_s: 40 } : how === 'body' ? { reps_min: 12, reps_max: 15 } : { reps_min: a, reps_max: b }),
        notes: how === 'm' ? (name.startsWith('Farmers') ? 'Zwaarder dan in de race, schouders laag.' : 'Zwaar, korte krachtige passen.') : how ? '' : 'Laat 2 herhalingen in reserve.' }));
    }
    // time left: more sets, the first exercises first
    for (let more = !light; more;) { more = false; for (const x of rows) { const t = (x.distance_m ? 35 : 45) + x.rest_s!; if (x.sets! < (o.level === 1 ? 4 : 5) && t <= left) { x.sets!++; left -= t; more = true; } } }
    for (const x of rows) if (x.distance_m) x.distance_m *= x.sets!;   // the distance of an exercise is that of all its sets together
    const extra = light ? 0 : Math.min(10, Math.floor(left / 60)), warmUp = 10;
    return { day, kind: 'strength', title: `Kracht voor Hyrox ${second ? 'B' : 'A'}`, minutes: Math.round(T - Math.max(0, left / 60)) + (extra >= 3 ? extra : 0), km: 0, items: [warm(warmUp), ...rows, ...(extra >= 3 ? [item(`Rustig fietsen of wandelen ${extra} min`, { duration_s: extra * 60 })] : []), cool(5)] };
  };
  const engine = (day: number, phase: HyroxPhase, light: boolean): HyroxSession => {
    const share = [0.1, 0.13, 0.16][L] * (phase === 'base' ? 0.85 : 1), four = [0, 7, 4, 3].map((k) => station(k, share, 0.8).it), rounds = clamp(Math.floor((T - 15) / 4) - (light ? 1 : 0), 4, 10);
    const rowsMin = rounds * 4, extra = Math.max(0, T - 15 - rowsMin);
    return { day, kind: 'hybrid', title: `Hyrox-motor: EMOM ${rowsMin} min`, minutes: 15 + rowsMin + (extra >= 3 ? extra : 0), km: 0, items: [warm(10), ...four.map((x, i) => ({ ...x, sets: rounds, ...(x.distance_m ? { distance_m: x.distance_m * rounds } : {}), notes: `${i ? '' : 'Elke minuut start je de volgende oefening; wie klaar is, rust tot de volgende minuut. '}${x.notes}` })), ...(extra >= 3 ? [item(`Rustig fietsen of wandelen ${extra} min`, { duration_s: extra * 60 })] : []), cool(5)] };
  };
  let turn = 0;   // which station comes first, so all eight get their turn over the weeks
  /** Running on tired legs: run, station, run, station; `sim`: the eight stations in the order of the race. */
  const tired = (day: number, phase: HyroxPhase, f: number, sim: boolean): HyroxSession => {
    const room = (T - 15) * 60, pct = phase === 'base' ? 0.7 : phase === 'build' ? 0.85 : 1;
    let meters = sim ? 1000 : phase === 'base' ? [400, 600, 600][L] : phase === 'build' ? [600, 800, 800][L] : 1000, share = sim ? 1 : { base: 0.3, build: 0.4, special: 0.5, taper: 0.35, race: 0.3 }[phase] + L * 0.05, rounds = 8;
    const all = (r: number, m: number, s: number) => Array.from({ length: r }, (_, k) => station(sim ? k : turn + k, s, pct)).reduce((a, x) => a + x.sec + (m / 1000) * race, 0);
    if (sim) { while (share > 0.25 && all(8, meters, share) > room) { share = Math.round((share - 0.05) * 100) / 100; meters = share >= 0.9 ? 1000 : Math.max(300, Math.round((1000 * share) / 100) * 100); } }
    else {
      const km = clamp(longest * 0.6 * grown, 1.6, 8) * f;
      while (rounds > 3 && (all(rounds, meters, share) > room || (rounds * meters) / 1000 > km + 0.3)) rounds--;
      const top = share + 0.15; while (share < top - 0.01 && all(rounds, meters, share + 0.05) <= room * 0.95 && rounds === 8) share += 0.05;
    }
    const st = Array.from({ length: rounds }, (_, k) => station(sim ? k : turn + k, share, pct)), core = Math.round(all(rounds, meters, share) / 60);
    if (!sim) turn += rounds;
    const spare = clamp(T - 15 - core, 0, 10);
    return { day, kind: 'hybrid', title: sim ? `Hyrox-simulatie: 8 rondes op ${Math.round(share * 100)}%` : `Lopen en stations: ${rounds} rondes`, minutes: 15 + spare + core, km: (rounds * meters) / 1000,
      items: [warm(10 + spare), ...st.flatMap((s, k) => [{ ...run(meters), notes: k ? '' : sim ? 'Zoals in de wedstrijd: geen rust. Noteer je tijden.' : 'Van het lopen meteen naar het station, zonder rust.' }, s.it]), cool(5)] };
  };

  const order = hyroxWeek(ROLES[n], days);
  // the simulations: the last full week, and one about four weeks before it
  const isLight = (w: number) => w % 4 === 0 && w < build, last = build, sims = [last, ...(last - 4 > last * 0.5 ? [isLight(last - 4) ? last - 3 : last - 4] : [])];
  const weeks: HyroxWeek[] = [];
  for (let w = 1; w <= o.weeks; w++) {
    const part = w / build, light = isLight(w), phase: HyroxPhase = w === o.weeks ? 'race' : w > build ? 'taper' : part <= 0.4 ? 'base' : part <= 0.7 ? 'build' : 'special';
    if (w > 1 && w <= build && !light) grown = Math.min(3, grown * 1.1);
    const f = light ? 0.75 : phase === 'taper' ? 0.65 : 1, less = light || phase === 'taper';
    T = less ? Math.round(o.minutes * 0.8) : o.minutes;
    let sessions: HyroxSession[];
    if (phase === 'race') {
      const on = o.raceDay ?? days[n - 1], before = days.filter((d) => d < on - 1).slice(0, 3);
      sessions = before.map((d, i) => i === 0 && on - d >= 3
        ? { day: d, kind: 'run', title: 'Hyrox-intervallen: 3× 400 m', minutes: 30, km: 1.2 + (20 * 60) / easy, items: [warm(15, true), item('3× 400 m op Hyrox-tempo, 90 s wandelen', { sets: 3, distance_m: 1200, rest_s: 90, pace_s_per_km: paced, notes: 'Kort en scherp, je blijft fris.' }), cool(5, true)] } as HyroxSession
        : easyRun(d, 3, 25));
      const full = STATIONS.map((_, k) => station(k, 1, 1)), secs = time ? time.aim : full.reduce((a, x) => a + x.sec + race, 0) + 360;
      sessions.push({ day: on, kind: 'race', title: 'Hyrox: wedstrijd of test', minutes: Math.round(secs / 60), km: 8, items: full.flatMap((s, k) => [{ ...run(1000), notes: k ? '' : `${time ? `Doel: ${hms(time.aim)}. Loop ongeveer ${mss(time.run)} per km. Alle stations samen: ongeveer ${Math.round(time.work / 60)} min. Wissels samen: ongeveer ${Math.round(time.walk / 60)} min. ` : ''}Vertrek rustiger dan je denkt: de eerste kilometer mag niet de snelste zijn.` }, s.it]) });
    } else sessions = days.map((day, i) => {
      const role = order[i];
      if (n === 6 && role === 'strength2' && w % 2 === 0) return engine(day, phase, less);   // six days: the second strength day takes turns with the engine
      if (role === 'strength' || role === 'strength2') return strength(day, phase === 'taper' ? 'build' : phase, role === 'strength2' || (n < 5 && w % 2 === 0), less);
      if (role === 'engine') return engine(day, phase, less);
      if (role === 'easy2') return easyRun(day, longest * 0.5 * grown * f, Math.min(T, 45));
      if (role === 'run') return intervals(day, phase, f, w);
      if (role === 'easy') return easyRun(day, longest * 0.8 * grown * f, Math.min(T, 75));
      if (n === 3 && phase === 'base' && w % 2 === 0) return easyRun(day, longest * grown * f, Math.min(T, 75));   // three days: easy running takes turns with the stations at first
      return tired(day, phase, f, sims.includes(w));
    });
    weeks.push({ week: w, phase, light, minutes: sessions.reduce((a, s) => a + (s.kind === 'race' ? 0 : s.minutes), 0), km: Math.round(sessions.reduce((a, s) => a + s.km, 0)), sessions });
  }
  const warnings: Say[] = [];
  if (o.gear !== 'race') warnings.push({ k: 'Not every race station can be done with this material: those have a substitute. Try to practise in a gym with a sled and a SkiErg a few times before the race.' });
  if (order.some((a, i) => order.some((b, j) => (days[j] - days[i] + 7) % 7 === 1 && ((BODY[a] && BODY[b]) || (a === 'run' && b === 'race') || (a === 'race' && b === 'run'))))) warnings.push({ k: 'With these days two hard workouts follow each other. Is there a rest day possible in between? Then you recover better.' });
  if (o.minutes < 75) warnings.push({ k: 'In {n} minutes a full race does not fit. The simulation is scaled to your time.', v: { n: o.minutes } });
  if (o.prev?.cls === 'relay') warnings.push({ k: 'In a relay you do only a part of the race, so that time says little about a whole Hyrox. Fill in a 5 km time for your own paces.' });
  else if (o.prev && !time) warnings.push({ k: 'You did another division before. We use your running pace from it, but the finish times cannot be compared.' });
  if (o.target && !o.prev) warnings.push({ k: 'Without an earlier Hyrox we cannot say whether your time goal is realistic. Do a simulation first.' });
  return { weeks, check: hyroxCheck(o), time, pace: race, warnings };
}

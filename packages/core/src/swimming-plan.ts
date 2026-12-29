// A swimming program of weeks, for somebody who can swim at least 25 m: further without stopping, faster, or fit and with better
// technique. The longest stretch grows by about 15% a week; every fourth week is lighter. Learning to swim is for a teacher at the pool.
import { type MadePhase, type MadePlan, type MadeSession, type MadeWeek, clamp, item, mss, spread, text, week } from './plan-kit.ts';
import { gradeOf, type Level, type Say } from './running.ts';
import { swimSpeed } from './triathlon.ts';

export type SwimGoal = 'distance' | 'faster' | 'health';
export type SwimInput = { goal: SwimGoal; weeks: number; days: number[]; minutes: number; longest: number; target?: number | null; stroke: 'crawl' | 'breast'; pool: 25 | 50; board: boolean; test?: { t400: number; t200: number } | null; raceDay?: number | null };   // longest, target: metres
export const SWIM_WEEKS = [4, 16] as const, SWIM_TARGETS = [100, 250, 500, 1000, 1500, 2000, 3000] as const;
const EASY = ['Hou je vast aan de kant en blaas rustig uit onder water.', 'Stoot je af van de muur en glij zo ver als je kan.', 'Zwem met lange, rustige slagen en ontspan je schouders.'];   // for somebody who can swim less than 100 m
const DRILLS: [note: string, stroke: '' | 'crawl' | 'breast', board: boolean][] = [
  ['Drills: catch-up en 6-kick zijligging, lange slag.', 'crawl', false], ['Zwem met gesloten vuisten en voel hoe je onderarm duwt.', '', false], ['Alleen benen, met een plankje.', '', true],
  ['Adem om de 3 slagen, blaas uit onder water.', 'crawl', false], ['Glij na elke slag 2 tellen uit.', 'breast', false], ['Tel je slagen per baan en probeer er één minder te doen.', '', false],
];
const pace = (o: SwimInput) => { const css = swimSpeed(o.test); return { css, s: css ? css * 1.1 : (o.longest < 100 ? 175 : o.longest < 400 ? 150 : o.longest < 1000 ? 130 : 115) * (o.stroke === 'breast' ? 1.12 : 1) }; };

/** Everything to make one swim: the length of it comes from the minutes and the pace. */
function swimmer(o: SwimInput, from = 0) {
  const { css, s: per } = pace(o), days = [...new Set(o.days)].sort((a, b) => a - b).slice(0, 5), n = days.length, T = o.minutes, lap = o.pool;
  const round = (m: number, by = o.longest < 100 && lap === 25 ? 25 : 50) => Math.max(by, Math.round(m / by) * by), goal = o.goal === 'distance' ? o.target ?? 500 : Math.max(400, o.longest * 1.5);
  const ends = o.goal !== 'health', build = ends ? o.weeks - 1 : o.weeks, word = o.stroke === 'crawl' ? 'borstcrawl' : 'schoolslag';

  const speed = (extra: number) => css ? `Tempo ${mss(css + extra)} per 100 m.` : '';
  const total = (f: number) => round((((T - 5) * 60 * f) / per) * 100 * 0.76);   // about a quarter of the time goes to rest

  /** One swim; made a bit longer until it fills the time there is. */
  const most = Math.max(lap, (total(1) - 200) * (o.goal === 'distance' ? 1.1 : 0.55));   // what fits in one workout
  const D = clamp(round(o.longest), 25, Math.max(lap, round(most))); let turn = from;
  const swim = (day: number, kind: 'long' | 'fast' | 'drill', f: number, d: number, test = 0): MadeSession => {
    const at = turn; let k = f, s = one(day, kind, k, d, test);
    for (let i = 0; i < 4 && (s.minutes < T * f - 4 || s.minutes > T * f + 3); i++) { turn = at; k *= clamp((T * f) / s.minutes, 0.7, 1.5); s = one(day, kind, k, d, test); }
    return s;
  };
  const one = (day: number, kind: 'long' | 'fast' | 'drill', f: number, d: number, test: number): MadeSession => {
    const all = total(f), small = d < 100, warm = small ? 50 : all >= 1400 ? 300 : all >= 900 ? 200 : 100, cool = all >= 1200 ? 200 : small ? 50 : 100, unit = small ? Math.max(25, lap) : 50, items = [];
    items.push(item(`Inzwemmen ${warm} m`, { distance_m: warm, notes: text('Rustig.', small && 'Rust aan de kant zo vaak je wil.') }));
    const list = d < 100 ? [...EASY, ...(o.board ? ['Alleen benen, met een plankje.'] : [])] : DRILLS.filter(([, s, b]) => (!s || s === o.stroke) && (!b || o.board)).map(([x]) => x), drill = kind === 'drill' ? 6 : 4, note = list[turn++ % list.length];
    items.push(item(`Techniek ${drill}× ${unit} m`, { sets: drill, distance_m: drill * unit, rest_s: 20, notes: note }));
    let left = all - warm - cool - drill * unit, m = warm + cool + drill * unit, sec = drill * 20;
    const reps = (k: number, x: number, rest: number, what: string, q: string) => { if (k < 1) return; items.push(k === 1 ? item(`${x} m ${what}`, { distance_m: x, notes: q }) : item(`${k}× ${x} m ${what}`, { sets: k, distance_m: k * x, rest_s: rest, notes: q })); left -= k * x; m += k * x; sec += k * rest; };
    // repeats that fit what somebody can do in one go
    const x = d < 50 ? 25 : d < 200 ? 50 : d < 600 ? 100 : 200, X = Math.max(x, lap);
    if (test) { items.push(item(`${test} m zo snel als je kan`, { distance_m: test, notes: 'Vertrek niet te snel. Noteer je tijd: op het einde van het programma doe je dit opnieuw.' })); left -= test; m += test; sec += 120; reps(clamp(Math.floor(left / X), 0, 12), X, 20, 'rustig', text(speed(10), 'Rustig en gelijkmatig.')); }
    else if (kind === 'long') { items.push(item(`${d} m aan één stuk`, { distance_m: d, notes: text(speed(10), 'Rustig tempo: zo rustig dat je op het einde nog verder zou kunnen.') })); left -= d; m += d; sec += 60; reps(clamp(Math.floor(left / X), 0, 20), X, small ? 30 : 20, word, text(speed(6), 'Rustig en gelijkmatig.')); }
    else if (kind === 'fast') { const y = Math.max(lap, d < 200 ? 25 : d < 600 ? 50 : 100), k = clamp(Math.floor((left * 0.6) / y), 4, 16); reps(k, y, y <= 50 ? 30 : 20, word, text(speed(0), 'Stevig en gelijkmatig: alle herhalingen even snel.')); reps(clamp(Math.floor(left / X), 0, 8), X, 20, 'rustig', text(speed(10), 'Rustig en gelijkmatig.')); }
    else reps(clamp(Math.floor(left / X), 2, 24), X, small ? 30 : 20, 'rustig', text(speed(10), 'Let op je techniek, niet op je snelheid.'));
    items.push(item(`Uitzwemmen ${cool} m`, { distance_m: cool, notes: 'Rustig.' }));
    return { day, kind: 'conditioning', title: kind === 'long' ? `Zwemmen: uithouding ${d} m` : kind === 'fast' ? 'Zwemmen: techniek en snelheid' : 'Zwemmen: techniek', minutes: clamp(Math.round(((m * per) / 100 + sec) / 60) + 5, 15, 180), amount: m, items };
  };
  return { css, per, days, n, lap, round, goal, ends, build, most, start: D, swim };
}
/** One workout in the pool, without a program around it. turn: which drill. */
export function swimOnce(o: SwimInput, kind: 'long' | 'fast' | 'drill', turn: number): { s: MadeSession; per: number } {
  const w = swimmer(o, turn);
  return { per: w.per, s: w.swim(o.days[0], kind, 1, w.start) };
}

export function swimPlan(o: SwimInput): MadePlan {
  const { css, per, days, n, lap, round, goal, ends, build, most, start, swim } = swimmer(o);
  let D = start, reached = D;
  const roles = (['long', 'fast', 'drill', 'fast2', 'drill2'] as const).slice(0, n).map((r) => (r === 'fast' && n === 2 ? 'mix' : r)) as ('long' | 'fast' | 'drill' | 'fast2' | 'drill2' | 'mix')[], at = spread(roles, days, 'long', ['fast', 'fast2', 'mix']);
  const weeks: MadeWeek[] = [];
  for (let w = 1; w <= o.weeks; w++) {
    const light = w % 4 === 0 && w < build, phase: MadePhase = ends && w === o.weeks ? 'race' : w <= build * 0.4 ? 'base' : w <= build * 0.75 ? 'build' : 'special';
    if (phase === 'race') {
      const on = o.raceDay ?? days.at(-1)!, before = days.filter((d) => d < on - 1).slice(-2), test = o.goal === 'faster', far = test ? 400 : goal, min = Math.round((far * per) / 6000);
      const last = test ? (o.longest >= 400 ? 400 : round(o.longest)) : far;
      weeks.push(week(w, phase, false, [...before.map((d) => swim(d, 'drill', 0.7, Math.min(reached, 200))), { day: on, kind: 'conditioning', race: true, title: test ? `Zwemtest: ${last} m` : `Jouw doel: ${far} m zwemmen`, minutes: Math.min(600, min + 15), amount: last + 200, items: [
        item('Inzwemmen 100 m', { distance_m: 100, notes: 'Rustig.' }), item(test ? `${last} m zo snel als je kan` : `${far} m aan één stuk`, { distance_m: last, notes: test ? 'Vertrek niet te snel. Noteer je tijd en vergelijk met het begin.' : 'Vertrek rustig: de eerste banen mogen te traag voelen.' }), item('Uitzwemmen 100 m', { distance_m: 100, notes: 'Rustig.' })] }]));
      continue;
    }
    // the longest stretch: 15% more, or one length and back; it has to fit in the time of a workout
    if (w > 1 && !light) D = Math.min(round(Math.max(D + (D < 100 ? 25 : 50), D * 1.15)), Math.max(o.longest, goal * (o.goal === 'distance' && goal >= 1500 ? 0.9 : 1)), most);
    if (lap === 50) D = Math.max(50, round(D, 50)); else D = round(D, D < 200 ? 25 : 50);
    if (!light) reached = Math.max(reached, D);
    const d = light ? round(D * 0.7) : D, f = light ? 0.8 : 1, calm = light || w <= 2;
    weeks.push(week(w, phase, light, roles.map((r) => swim(at.get(r)!, r === 'long' ? 'long' : r === 'drill' || r === 'drill2' || calm || (r === 'mix' && w % 2) ? 'drill' : 'fast', f, r === 'long' ? d : Math.max(25, d), w === 1 && o.goal === 'faster' && r === 'fast' || w === 1 && o.goal === 'faster' && r === 'mix' ? (o.longest >= 400 ? 400 : round(o.longest)) : 0))));
  }
  const found: [Level, Say][] = [];
  if (o.goal === 'distance') {
    const l = o.longest >= goal ? 'ample' : gradeOf(reached / goal, [0.55, 0.75, 0.89]), v = { a: reached, b: goal };
    found.push([l, { k: l === 'no' ? 'In this program you get to about {a} m without stopping. That is too little for {b} m. Take more weeks or longer workouts.' : l === 'tight' ? 'In this program you get to about {a} m without stopping. {b} m is then just possible.' : 'In this program you get to about {a} m without stopping. {b} m is then within reach.', v }]);
  } else found.push([gradeOf(o.weeks * Math.min(3, n), [0, 12, 24]), { k: o.weeks * n < 12 ? '{n} weeks with {d} swims a week is a start. Technique needs regular practice.' : '{n} weeks with {d} swims a week is enough to feel a clear difference.', v: { n: o.weeks, d: n } }]);
  const warnings: Say[] = [{ k: 'Swim where there is a lifeguard. In open water, never swim alone.' }];
  if (o.goal === 'faster' && !css) warnings.push({ k: 'Fill in your times on 200 m and 400 m for your own paces per 100 m.' });
  return { weeks, check: { level: found[0][0], reasons: found.map(([, s]) => s) }, warnings, unit: 'm' };
}
export const insteadSwim = (o: SwimInput): number | null => { for (let w = o.weeks + 1; w <= SWIM_WEEKS[1]; w++) if (swimPlan({ ...o, weeks: w }).check.level !== 'no') return w; return null; };

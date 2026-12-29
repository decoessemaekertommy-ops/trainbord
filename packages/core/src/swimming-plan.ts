// A swimming program of weeks, for somebody who can swim at least 25 m: further without stopping, faster, or fit and with better
// technique. The longest stretch grows by about 15% a week; every fourth week is lighter. Learning to swim is for a teacher at the pool.
import { type MadePhase, type MadePlan, type MadeSession, type MadeWeek, clamp, item, mss, spread, text, week } from './plan-kit.ts';
import { gradeOf, type Level, type Say } from './running.ts';
import { swimSpeed } from './triathlon.ts';

export type SwimGoal = 'start' | 'distance' | 'faster' | 'health';
export type SwimInput = { goal: SwimGoal; weeks: number; days: number[]; minutes: number; longest: number; target?: number | null; stroke: 'crawl' | 'breast'; pool: 25 | 50; board: boolean; test?: { t400: number; t200: number } | null; raceDay?: number | null };   // longest, target: metres
export const START_TARGETS = [100, 200, 400] as const;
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

// ── start to swim ──
// Like start to run: short stretches with rest that slowly become longer (choice of the trainer), up to 100, 200 or 400 m in one go.
// Who cannot swim 25 m yet begins with four weeks in shallow water, next to lessons with a teacher.
const LADDER: [times: number, metres: number, rest: number][][] = [[[6, 25, 45]], [[8, 25, 40]], [[10, 25, 30]], [[4, 50, 45], [4, 25, 30]], [[6, 50, 45]], [[8, 50, 30]], [[2, 100, 60], [4, 50, 30]], [[4, 100, 45]], [[2, 150, 60], [2, 100, 45]], [[2, 200, 60], [2, 100, 45]], [[1, 300, 90], [2, 100, 45]]];
const WATER: [string, string][][] = [
  [['Uitblazen onder water', 'Hou je vast aan de kant, adem in boven water en blaas rustig uit met je gezicht in het water.'], ['Drijven op je buik en je rug', 'Hou je eerst vast aan de kant of aan iemand. Ga daarna rustig weer staan.'], ['Stappen en opstaan in het water', 'Oefen hoe je vanuit drijven weer op je voeten komt.']],
  [['Uitblazen onder water', 'Hou je vast aan de kant, adem in boven water en blaas rustig uit met je gezicht in het water.'], ['Afstoten en glijden', 'Stoot je af van de muur met gestrekte armen en glij tot je stilvalt.'], ['Glijden met beenslag', 'Glij en doe er 6 tot 10 rustige beenslagen bij.']],
  [['Afstoten en glijden', 'Stoot je af van de muur met gestrekte armen en glij tot je stilvalt.'], ['Beenslag 10 m', 'Met een plankje, of met je handen aan de kant.'], ['Armslag oefenen', 'Eerst staand in ondiep water, daarna vanuit het glijden.']],
  [['Glijden met beenslag', 'Glij en doe er 6 tot 10 rustige beenslagen bij.'], ['Volledige slag 10 m', 'Armen, benen en ademen samen. Rust zo lang je wil.'], ['Volledige slag 15 m', 'Blijf langs de kant, waar je kan staan. Rust zo lang je wil.']],
];
const START_DRILLS = ['Blaas rustig en lang uit onder water.', 'Stoot je af van de muur en glij zo ver als je kan.', 'Alleen benen: met een plankje, of met je armen gestrekt voor je.', 'Zwem met lange, rustige slagen en ontspan je schouders.'];
function startToSwim(o: SwimInput): MadePlan {
  const all = [...new Set(o.days)].sort((a, b) => a - b), days = all.length > 3 ? [all[0], all[Math.floor(all.length / 2)], all.at(-1)!] : all, n = days.length, goal = o.target ?? 200, lap = o.pool, T = o.minutes, per = o.stroke === 'breast' ? 215 : 195;
  const water = o.longest < 25 ? 4 : 0, from = o.longest < 50 ? 0 : o.longest < 100 ? 3 : o.longest < 150 ? 6 : 8, to = Math.max(from, LADDER.findIndex((l) => l[0][1] >= goal * 0.7));
  const weeks: MadeWeek[] = [], build = o.weeks - 1, easyWeek = (w: number) => w % 4 === 0 && w > water && w < build, real = Array.from({ length: Math.max(0, build - water) }, (_, i) => water + i + 1).filter((w) => !easyWeek(w)), step = real.length > 1 ? (to - from) / (real.length - 1) : to - from;
  let turn = 0, at = from, best = Math.max(25, LADDER[from][0][1]);
  const swim = (day: number, title: string, sets: [number, number, number][], drills: number): MadeSession => {
    const pool = (x: number) => Math.max(lap, x), note = START_DRILLS[turn++ % START_DRILLS.length], rows = sets.map(([k, m, r]) => (m < lap ? [Math.max(1, Math.round((k * m) / lap)), lap, r + 15] : [k, m, r]) as [number, number, number]);
    const items = [item(`Inzwemmen ${pool(50)} m`, { distance_m: pool(50), notes: 'Rustig. Rust aan de kant zo vaak je wil.' })];
    const cost = (k: number, m: number, r: number) => ((k * m * per) / 100 + k * r) / 60, main = rows.reduce((a, [k, m, r]) => a + cost(k, m, r), 0) + cost(1, 100, 60);
    const room = Math.floor((T - 6 - main) / cost(1, lap, 30)), k = clamp(room, drills, drills + Math.min(8, 1 + at));   // at the start a short swim is enough
    items.push(item(`Techniek ${k}× ${lap} m`, { sets: k, distance_m: k * lap, rest_s: 30, notes: note }));
    for (const [k2, m, r] of rows) items.push(k2 === 1 ? item(`${m} m aan één stuk`, { distance_m: m, rest_s: r, notes: 'Rustig tempo: zo rustig dat je op het einde nog verder zou kunnen.' }) : item(`${k2}× ${m} m rustig zwemmen`, { sets: k2, distance_m: k2 * m, rest_s: r, notes: 'Rustig: na elke herhaling moet je nog kunnen praten. Lukt het niet? Rust langer.' }));
    items.push(item(`Uitzwemmen ${pool(50)} m`, { distance_m: pool(50), notes: 'Rustig, op je rug mag ook.' }));
    const m = items.reduce((a, x) => a + (x.distance_m ?? 0), 0);
    return { day, kind: 'conditioning', title, minutes: clamp(Math.round(main + cost(k, lap, 30)) + 5, 20, 90), amount: m, items };
  };
  const name = (s: [number, number, number][]) => `Zwemmen: ${s[0][0] === 1 ? `${s[0][1]} m aan één stuk` : `${s[0][0]}× ${Math.max(lap, s[0][1])} m`}`;
  for (let w = 1; w <= o.weeks; w++) {
    if (w === o.weeks) {
      const on = days.at(-1)!, before = days.slice(0, -1), e = LADDER[Math.max(0, to - 2)];
      weeks.push(week(w, 'race', false, [...before.map((d) => swim(d, 'Zwemmen: rustig en techniek', [[4, e[0][1] > 50 ? 50 : 25, 40]], 4)), { day: on, kind: 'conditioning', race: true, title: `Jouw doel: ${goal} m zwemmen`, minutes: Math.round((goal * per) / 6000) + 15, amount: goal + 100, items: [
        item('Inzwemmen 50 m', { distance_m: 50, notes: 'Rustig.' }), item(`${goal} m aan één stuk`, { distance_m: goal, notes: 'Vertrek rustig: de eerste banen mogen te traag voelen.' }), item('Uitzwemmen 50 m', { distance_m: 50, notes: 'Rustig.' })] }]));
      continue;
    }
    if (w <= water) {
      weeks.push(week(w, 'base', false, days.map((day): MadeSession => ({ day, kind: 'conditioning', title: 'Zwemmen: wennen aan het water', minutes: Math.min(T, 35), amount: 0, items: [
        item('Rustig bewegen in ondiep water 5 min', { duration_s: 300, notes: 'Blijf waar je kan staan.' }), ...WATER[w - 1].map(([x, q]) => item(x, { sets: 6, rest_s: 30, notes: q })), item('Rustig drijven en uitblazen 5 min', { duration_s: 300, notes: 'Ontspan je schouders en je nek.' })] }))));
      continue;
    }
    const light = easyWeek(w); if (!light) at = clamp(Math.round(from + step * real.indexOf(w)), from, to);
    const s = LADDER[at], less = s.map(([k, m, r]): [number, number, number] => [Math.max(1, Math.round(k * 0.65)), m, r]), short = LADDER[Math.max(0, at - 2)].map(([k, m, r]): [number, number, number] => [Math.max(2, Math.round(k * 0.7)), m, r]);
    if (!light) best = Math.max(best, s[0][1]);
    weeks.push(week(w, w - water <= build * 0.4 ? 'base' : 'build', light, days.map((d, i) => (n > 1 && i === n - 2 ? swim(d, 'Zwemmen: rustig en techniek', short, 6) : swim(d, name(light ? less : s), light ? less : s, 4)))));
  }
  const level: Level = real.length < 2 || step > 1.3 ? 'no' : step > 1.05 ? 'tight' : step > 0.7 ? 'ok' : 'ample', v = { n: o.weeks, b: goal, a: best };
  const reasons: Say[] = [{ k: level === 'no' ? '{n} weeks is too short to build up safely to {b} m. Take more weeks or a shorter distance.' : level === 'tight' ? 'You swim up to {a} m at a time in training. The steps to {b} m are rather big, but possible.' : 'You swim up to {a} m at a time in training. {b} m in one go is then within reach.', v }];
  const warnings: Say[] = [];
  if (water) warnings.push({ k: 'You cannot swim 25 m yet. Take lessons with a swimming teacher; this program is practice next to the lessons. Stay where you can stand.' });
  warnings.push({ k: 'Swim where there is a lifeguard, and never alone.' });
  if (days.some((d) => days.includes((d % 7) + 1))) warnings.push({ k: 'Some of your swimming days follow each other. A day in between is better when you start.' });
  return { weeks, check: { level, reasons }, warnings, unit: 'm' };
}

export function swimPlan(o: SwimInput): MadePlan {
  if (o.goal === 'start') return startToSwim(o);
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

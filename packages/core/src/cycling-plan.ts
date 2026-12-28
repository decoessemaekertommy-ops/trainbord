// A cycling program of weeks: a distance or a tour, getting faster, climbing, or fitness and health. The build-up is that of the
// other generators (10 to 15% more a week, a lighter fourth week, about 80% easy); power comes from the FTP when there is one.
import { type MadePhase, type MadePlan, type MadeSession, type MadeWeek, clamp, five, item, spread, text, week } from './plan-kit.ts';
import { gradeOf, type Level, type Say, worstOf } from './running.ts';
import { BIKE_FEEL, BIKE_PCT, CLIMB, SHARP, STEADY, THRESH, best } from './triathlon.ts';

export type BikeGoal = 'distance' | 'faster' | 'climb' | 'health';
export type BikeInput = {
  goal: BikeGoal; level: 1 | 2 | 3; weeks: number; days: number[]; raceDay?: number | null;
  now: number; most: number;             // minutes a week: now, and the most there is time for
  longest: number;                       // km, the longest ride now
  km?: number | null; up?: number | null;   // the tour: kilometres and metres of climbing
  ftp?: number | null; inside?: boolean;
};
export const BIKE_WEEKS = [4, 16] as const;
const SPEED = [22, 26, 30] as const, UP = [0.1, 0.12, 0.15] as const;
const LONG: Record<BikeGoal, number> = { distance: 330, climb: 240, faster: 180, health: 120 };   // minutes at most (choice)
const HARD: Record<BikeGoal, number> = { distance: 0.13, climb: 0.17, faster: 0.19, health: 0.08 };
const ROLES = { 2: ['q', 'long'], 3: ['q', 'easy', 'long'], 4: ['q', 'easy', 'q2', 'long'], 5: ['q', 'rest', 'q2', 'easy', 'long'], 6: ['q', 'rest', 'q2', 'easy', 'easy2', 'long'] } as const;
type Role = 'q' | 'q2' | 'easy' | 'easy2' | 'rest' | 'long';
const nl = (n: number) => String(n).replace('.', ',');

/** How long the tour takes: 100 m of climbing costs about as much as 1 km extra on the flat (choice). */
export const tourMinutes = (o: Pick<BikeInput, 'level' | 'km' | 'up'>) => Math.round((((o.km ?? 0) + (o.up ?? 0) / 100) / SPEED[o.level - 1]) * 60);

export function bikePlan(o: BikeInput): MadePlan {
  const kmh = SPEED[o.level - 1], days = [...new Set(o.days)].sort((a, b) => a - b).slice(0, 6), n = days.length as 2 | 3 | 4 | 5 | 6;
  const ends = o.goal !== 'health', tapers = o.goal === 'health' ? 0 : o.goal === 'faster' || o.weeks < 7 ? 1 : 2, build = o.weeks - tapers, tour = o.km ? tourMinutes(o) : 0;
  const watt = (k: string) => { const p = BIKE_PCT[k]; return o.ftp ? `Vermogen ${five((o.ftp * p[0]) / 100)}–${five((o.ftp * p[1]) / 100)} watt.` : ''; }, feel = (k: string) => text(watt(k), BIKE_FEEL[k]);
  const km = (m: number) => (m / 60) * kmh, top = Math.min(o.inside ? 120 : LONG[o.goal], tour ? Math.max(60, tour * 0.85) : 999, o.most * 0.65);
  let V = clamp(o.now, Math.min(25 * n, o.most), o.most), rested = false, last = clamp((o.longest / kmh) * 60, 30, top), reached = last, turn = 0;

  const ride = (day: number, minutes: number, hard: number, kind: 'steady' | 'hard' | 'sharp' | 'climb', w: number): MadeSession => {
    const m = Math.max(25, five(minutes)), table = kind === 'climb' ? CLIMB : { steady: STEADY, hard: THRESH, sharp: SHARP }[kind];
    const p = hard >= 6 ? best(table, Math.min(45, hard, (m - 15) * 0.62), w) : null;
    if (!p) return easy(day, m, 'Fietsen');
    const [k, x] = p, rest = kind === 'climb' ? Math.max(3, Math.round(x * 0.6)) : kind === 'sharp' ? x : Math.max(2, Math.round(x / 3)), left = Math.max(15, m - k * x - (k - 1) * rest), warm = clamp(five(left * 0.6), 10, 30), cool = Math.max(5, left - warm);
    const word = kind === 'climb' ? 'bergop' : { steady: 'stevig', hard: 'hard', sharp: 'heel hard' }[kind], sum = warm + k * x + (k - 1) * rest + cool;
    return { day, kind: 'conditioning', title: `Fietsen: ${k}× ${x} min ${word}`, minutes: sum, amount: km(sum), items: [
      item(`Infietsen ${warm} min`, { duration_s: warm * 60, notes: text(feel('easy'), 'Rustig opbouwen, 3× 30 s sneller.', o.inside && 'Zet een ventilator klaar en drink genoeg.') }),
      item(`${k}× ${x} min ${word}, ${rest} min rustig${kind === 'climb' ? ' terug' : ''}`, { sets: k, duration_s: x * 60, rest_s: rest * 60, notes: text(feel(kind === 'climb' ? 'hard' : kind), kind === 'climb' && 'Blijf zitten en trap rond. Geen helling in de buurt? Neem een zware versnelling, 60 tot 70 toeren per minuut.') }),
      item(`Uitfietsen ${cool} min`, { duration_s: cool * 60 })] };
  };
  const easy = (day: number, minutes: number, title: 'Fietsen' | 'Lange rit' | 'Herstelrit', hilly = false): MadeSession => {
    const m = Math.max(20, five(minutes));
    return { day, kind: 'conditioning', title: `${title}: ${m} min`, minutes: m, amount: km(m), items: [item(`${m} min ${title === 'Herstelrit' ? 'herstelrit' : 'rustig fietsen'}`, { duration_s: m * 60, notes: text(feel('easy'), m > 90 && 'Eet en drink elk half uur.', m > 150 && 'Oefen wat je tijdens de tocht eet: bouw op naar 60 g koolhydraten per uur.', hilly && 'Kies een heuvelachtig parcours.') })] };
  };

  const weeks: MadeWeek[] = [];
  for (let w = 1; w <= o.weeks; w++) {
    const light = w % 4 === 0 && w < build, taper = w > build, phase: MadePhase = ends && w === o.weeks ? 'race' : taper ? 'taper' : w <= build * 0.4 ? 'base' : w <= build * 0.75 ? 'build' : 'special';
    if (!taper && !light) { if (w > 1 && !rested) V = Math.min(o.most, V * (1 + UP[o.level - 1])); rested = false; } else rested = true;
    const now = V * (light ? 0.7 : phase === 'taper' ? 0.7 : 1);
    if (phase === 'race') {
      const on = o.raceDay ?? days.at(-1)!, before = days.filter((d) => d < on - (o.goal === 'faster' ? 0 : 1)).slice(-2), s: MadeSession[] = before.map((d, i) => (i === 0 && on - d >= 3 ? ride(d, 45, 9, 'hard', 0) : easy(d, 35, 'Herstelrit')));
      if (o.goal === 'faster') s.push({ day: on, kind: 'conditioning', race: true, title: 'Fietstest: 20 min', minutes: 60, amount: km(60), items: [item('Infietsen 20 min', { duration_s: 1200, notes: 'Rustig opbouwen, 3× 30 s sneller.' }), item('20 min zo hard als je kan volhouden', { duration_s: 1200, notes: 'Verdeel je krachten: vertrek niet te snel. Noteer je gemiddelde vermogen of je afstand. 95% van dat vermogen is je FTP.' }), item('Uitfietsen 20 min', { duration_s: 1200 })] });
      else { const t = tour || five(top); s.push({ day: on, kind: 'conditioning', race: true, title: o.km ? `Jouw tocht: ${nl(o.km)} km` : 'Jouw tocht', minutes: Math.min(600, t), amount: o.km ?? km(t), items: [item(o.km ? `${nl(o.km)} km fietsen` : 'Jouw tocht', { ...(o.km ? { distance_m: o.km * 1000 } : { duration_s: t * 60 }), notes: 'Vertrek rustig en hou een tempo dat je lang kan volhouden. Eet en drink elk half uur.' })] }); }
      weeks.push(week(w, phase, false, s)); continue;
    }
    const roles = [...ROLES[n]] as Role[], at = spread<Role>(roles, days, 'long', ['q', 'q2']);
    // the long ride grows slowly: 15% or half an hour more at most, and never more than about half of the week
    if (!taper && !light) last = Math.min(top, w === 1 ? last : Math.min(last * 1.15 + 5, last + 30), Math.max(40, now * (roles.length <= 2 ? 0.65 : 0.52)));
    const long = five(Math.max(30, last * (light ? 0.75 : phase === 'taper' ? 0.6 : 1)));
    if (!taper && !light) reached = Math.max(reached, long);
    const rest = Math.max(20 * (roles.length - 1), now - long), part: Record<Role, number> = { q: 1.15, q2: 1.05, easy: 1, easy2: 0.9, rest: 0.6, long: 0 }, sum = roles.reduce((a, r) => a + part[r], 0) || 1;
    const calm = light || (o.level === 1 && w <= 2 && o.weeks > 5), hard = calm ? 0 : now * HARD[o.goal] * (phase === 'base' ? 0.75 : 1), two = roles.includes('q2') && o.goal !== 'health';
    const kinds: Record<BikeGoal, Partial<Record<MadePhase, ('steady' | 'hard' | 'sharp' | 'climb')[]>>> = {
      distance: { base: ['steady'], build: ['steady', 'hard'], special: ['steady', 'hard'], taper: ['steady'] }, faster: { base: ['steady', 'hard'], build: ['hard', 'sharp'], special: ['sharp', 'hard'], taper: ['hard'] },
      climb: { base: ['steady'], build: ['climb', 'steady'], special: ['climb', 'hard'], taper: ['climb'] }, health: { base: ['steady'], build: ['steady'], special: ['steady', 'hard'], taper: ['steady'] },
    };
    const next = () => { const l = kinds[o.goal][phase]!; return l[turn++ % l.length]; };
    weeks.push(week(w, phase, light, roles.map((r) => {
      const d = at.get(r)!, m = Math.min(r === 'rest' ? 45 : 120, (rest * part[r]) / sum);
      return r === 'long' ? easy(d, long, 'Lange rit', phase === 'special' && !o.inside && (o.goal === 'climb' || (o.up ?? 0) > 500)) : r === 'q' && hard ? ride(d, m, two ? hard * 0.55 : hard, next(), w) : r === 'q2' && two && hard ? ride(d, m, hard * 0.45, next(), w) : r === 'rest' ? easy(d, m, 'Herstelrit') : easy(d, m, 'Fietsen');
    })));
  }

  // ── achievable? ──
  const found: [Level, Say][] = [];
  if (tour) {
    const l = gradeOf(reached / tour, [0.4, 0.55, 0.7]), v = { a: Math.round(km(reached) / 5) * 5, b: o.km!, h: nl(Math.round(tour / 6) / 10) };
    found.push([l, { k: l === 'no' ? 'The longest ride in this program is about {a} km. That is too short for {b} km, which takes about {h} hours.' : l === 'tight' ? 'The longest ride in this program is about {a} km. That is just enough for {b} km, about {h} hours.' : 'The longest ride in this program is about {a} km. That is a good basis for {b} km, about {h} hours.', v }]);
  }
  if (o.goal === 'health') { const m = Math.max(...weeks.map((x) => x.minutes)); found.push([gradeOf(m, [0, 100, 150]), { k: m >= 150 ? 'You build up to about {n} minutes a week. For your health, 150 minutes of moderate exercise a week is the advice.' : 'You build up to about {n} minutes a week. The advice for your health is 150 minutes a week: every minute counts, but a bit more is better.', v: { n: m } }]); }
  if (o.goal === 'faster' || o.goal === 'climb') found.push([gradeOf(o.weeks, [0, 6, 10]), { k: o.weeks < 6 ? '{n} weeks is a start. For clearly more power, count on 8 to 12 weeks.' : '{n} weeks is enough to notice that you have more power.', v: { n: o.weeks } }], [gradeOf(o.most, [60, 120, 210]), { k: o.most < 120 ? 'With at most {m} minutes a week you improve slowly.' : 'With up to {m} minutes a week there is room for enough easy and hard riding.', v: { m: o.most } }]);
  const level = worstOf(found.map(([l]) => l)), good = level === 'ample' || level === 'ok', warnings: Say[] = [];
  if (o.inside && tour > 180) warnings.push({ k: 'On an indoor trainer the long rides stop at 2 hours. Do some of the long rides outside before the tour.' });
  return { weeks, check: { level, reasons: found.filter(([l]) => good || l === 'no' || l === 'tight').map(([, s]) => s) }, warnings, unit: 'km' };
}
/** Not achievable: the fewest weeks with which it is. */
export const insteadBike = (o: BikeInput): number | null => { for (let w = o.weeks + 1; w <= BIKE_WEEKS[1]; w++) if (bikePlan({ ...o, weeks: w }).check.level !== 'no') return w; return null; };

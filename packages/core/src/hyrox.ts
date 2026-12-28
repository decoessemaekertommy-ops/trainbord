// Hyrox sessions for the generator: the 8 race stations and running, in six kinds of session.
// Every station has substitutes, in order of preference, so a session works with whatever material and space there is.
// Results have the same shape as the generator's sessions, so the session view, timer, save and plan work unchanged.

import { MATERIALS } from './materials.ts';
import { type Block, type GenData, type Item, type Level, type Mode, type Options, type Session, SPACES, cooldown, finisherBlock, rng, swap, warmup } from './generator.ts';

/** The core: the blocks, plus the pause before a finisher. */
const coreOf = (blocks: Block[]) => blocks.reduce((a, b) => a + b.seconds + (b.finisher ? b.gap ?? 0 : 0), 0);

export type HyroxType = 'compromised' | 'complex' | 'simulation' | 'stations' | 'engine' | 'strength' | 'intervals';
export type HyroxOptions = Omit<Options, 'blocks'> & { type: HyroxType };

export const HYROX_TYPES: Record<HyroxType, { n: string; d: string }> = {
  compromised: { n: 'Compromised running', d: 'Run, then a station, then run again: learning to run on tired legs. The distance changes from session to session.' },
  complex: { n: 'Station complex', d: 'Two stations back to back, then a run: practising the transitions, like in the race.' },
  simulation: { n: 'Race simulation', d: 'Half or full race in race order, scaled to your time. Write down your splits.' },
  stations: { n: 'Station circuit', d: 'Stations with short runs in between, timed. Works for a whole group.' },
  engine: { n: 'Engine EMOM', d: 'Every minute a station at race effort: SkiErg, rowing, wall balls, burpees.' },
  strength: { n: 'Hyrox strength', d: 'Heavy sled, lunges, carries and thrusters: the strength behind the stations.' },
  intervals: { n: 'Run intervals', d: 'Repeats from 400 m to 2 km at race pace or faster, finished with wall balls.' },
};

/** Race weights (Open division), as a note on the stations that use them. */
const WEIGHTS: Record<string, string> = {
  push: 'Race: 102 kg (vrouwen) / 152 kg (mannen), slee inbegrepen',
  pull: 'Race: 78 kg (vrouwen) / 103 kg (mannen), slee inbegrepen',
  farmers: 'Race: 2 × 16 kg (vrouwen) / 2 × 24 kg (mannen)',
  lunges: 'Race: 10 kg (vrouwen) / 20 kg (mannen)',
  wallballs: 'Race: 4 kg (vrouwen) / 6 kg (mannen), doel 2,7 / 3 m',
};

// a station: race volume and, per option, the material it needs, its name, how the volume translates, and a cue
type Alt = { need: string[]; n: string; unit: 'm' | 'reps' | 's' | 'cal'; per: number; q: string };   // per: units for the full race volume
type Station = { k: string; n: string; race: string; est: [number, number, number]; alts: Alt[]; x?: string };
export const STATIONS: Station[] = [
  { k: 'ski', n: 'SkiErg', race: '1000 m', est: [300, 270, 240], alts: [
    { need: ['ski'], n: 'SkiErg', unit: 'm', per: 1000, q: 'Heupen scharnieren, armen lang, trek door tot aan de heupen' },
    { need: ['rope'], n: 'Battle ropes, dubbele slagen', unit: 's', per: 240, q: 'Lage heupen, slagen vanuit de schouders' },
    { need: ['el'], n: 'Straight-arm pulldown met elastiek', unit: 'reps', per: 100, q: 'Armen gestrekt, trek naar de heupen' },
    { need: [], n: 'Squat thrusts', unit: 'reps', per: 60, q: 'Handen op de grond, voeten naar achter en terug' },
  ] },
  { k: 'push', n: 'Sled push', race: '50 m', est: [240, 180, 140], x: 'k', alts: [
    { need: ['slee'], n: 'Sled push', unit: 'm', per: 50, q: 'Armen gestrekt, lage heupen, korte snelle passen' },
    { need: ['kast'], n: 'Zweedse kast duwen', unit: 'm', per: 50, q: 'Lage heupen, duwen vanuit de benen' },
    { need: ['plates'], n: 'Halterschijf duwen over de mat', unit: 'm', per: 50, q: 'Op handen en voeten, lage heupen' },
    { need: [], n: 'Bear crawl', unit: 'm', per: 60, q: 'Knieën net boven de grond, rug vlak' },
  ] },
  { k: 'pull', n: 'Sled pull', race: '50 m', est: [300, 220, 170], x: 's', alts: [
    { need: ['slee'], n: 'Sled pull, hand over hand', unit: 'm', per: 50, q: 'Achteruit stappen, hand over hand, lage heupen' },
    { need: ['trx'], n: 'TRX rows', unit: 'reps', per: 60, q: 'Lichaam in één lijn, borst naar de handen' },
    { need: ['el'], n: 'Roeien met elastiek', unit: 'reps', per: 80, q: 'Ellebogen langs het lichaam naar achter' },
    { need: [], n: 'Achterwaartse bear crawl', unit: 'm', per: 60, q: 'Rustig, rug vlak' },
  ] },
  { k: 'bbj', n: 'Burpee broad jumps', race: '80 m', est: [360, 270, 210], x: 'j', alts: [
    { need: [], n: 'Burpee broad jumps', unit: 'm', per: 80, q: 'Borst op de grond, ver springen met twee voeten, ritme houden' },
    { need: [], n: 'Burpees met stap naar voor', unit: 'reps', per: 40, q: 'Zonder sprong: stap naar achter en terug, dan een grote stap naar voor' },
    { need: ['db'], n: 'Devil press', unit: 'reps', per: 25, q: 'Borst tussen de dumbbells, dan in één zwaai uit de heupen boven het hoofd' },
    { need: [], n: 'Burpees', unit: 'reps', per: 40, q: 'Borst op de grond, explosief omhoog' },
  ] },
  { k: 'row', n: 'Roeien', race: '1000 m', est: [300, 270, 240], alts: [
    { need: ['roei'], n: 'Roeien', unit: 'm', per: 1000, q: 'Benen, rug, armen. Terug: armen, rug, benen' },
    { need: ['fiets'], n: 'Air bike', unit: 'cal', per: 60, q: 'Duwen en trekken, gelijkmatig tempo' },
    { need: ['kb'], n: 'Kettlebell swings', unit: 'reps', per: 80, q: 'Heupen naar achter, explosief strekken' },
    { need: [], n: 'Mountain climbers', unit: 'reps', per: 120, q: 'Heupen laag, schouders boven de handen' },
  ] },
  { k: 'farmers', n: 'Farmers carry', race: '200 m', est: [180, 150, 120], x: 'p', alts: [
    { need: ['kb'], n: 'Farmers carry met kettlebells', unit: 'm', per: 200, q: 'Schouders laag, rechtop, snelle kleine passen' },
    { need: ['db'], n: 'Farmers carry met dumbbells', unit: 'm', per: 200, q: 'Schouders laag, rechtop, snelle kleine passen' },
    { need: ['zak'], n: 'Sandbag bear hug carry', unit: 'm', per: 200, q: 'Zak tegen de borst, rechtop' },
    { need: [], n: 'Plank shoulder taps', unit: 'reps', per: 60, q: 'Heupen stil, wissel rustig' },
  ] },
  { k: 'lunges', n: 'Sandbag lunges', race: '100 m', est: [360, 270, 210], x: 'k', alts: [
    { need: ['zak'], n: 'Sandbag walking lunges', unit: 'm', per: 100, q: 'Zak op de schouders, achterste knie raakt licht de grond' },
    { need: ['db'], n: 'Walking lunges met dumbbells', unit: 'm', per: 100, q: 'Rechtop, achterste knie raakt licht de grond' },
    { need: ['kb'], n: 'Walking lunges met kettlebell', unit: 'm', per: 100, q: 'Kettlebell tegen de borst, rechtop' },
    { need: [], n: 'Walking lunges', unit: 'm', per: 100, q: 'Rechtop, achterste knie raakt licht de grond' },
  ] },
  { k: 'wallballs', n: 'Wall balls', race: '100 reps', est: [420, 330, 270], x: 'k', alts: [
    { need: ['wb'], n: 'Wall balls', unit: 'reps', per: 100, q: 'Diep zitten, bal uit de benen omhoog gooien, vangen en meteen zakken' },
    { need: ['mb'], n: 'Medicijnbal thrusters', unit: 'reps', per: 100, q: 'Diep zitten, explosief strekken en de bal boven het hoofd duwen' },
    { need: ['db'], n: 'Dumbbell thrusters', unit: 'reps', per: 80, q: 'Squat en meteen boven het hoofd duwen' },
    { need: [], n: 'Squat met armstoot', unit: 'reps', per: 100, q: 'Diep zitten, armen explosief omhoog' },
  ] },
];
const RUN_PER_KM: [number, number, number] = [390, 330, 285];   // seconds per km at Hyrox effort

/** Compromised running: how the run distance moves over the rounds. The top distance grows with the level. */
const PATTERNS = { gelijk: 'telkens even ver', aflopend: 'elke ronde korter', oplopend: 'elke ronde langer', piramide: 'eerst langer, dan weer korter' } as const;
type Pattern = keyof typeof PATTERNS;
const TOP: [number[], number[], number[]] = [[400, 600], [600, 800, 1000], [800, 1000, 1200]];
/** The run distance of round k (from 0) of n: steps of 200 m between 200 m and the top, spread over the whole session. */
export function patternMeters(p: Pattern, top: number, k: number, n: number): number {
  const steps = top / 200 - 1, f = n > 1 ? k / (n - 1) : 0;   // f runs from 0 to 1 over the rounds
  const at = (x: number) => 200 * (1 + Math.round(steps * x));
  if (p === 'aflopend') return at(1 - f);
  if (p === 'oplopend') return at(f);
  if (p === 'piramide') return at(1 - Math.abs(2 * f - 1));
  return top;
}
/** Run intervals: distance and rest per repeat, by level. A pyramid has its own list of distances. */
const INTERVALS: [{ m: number[]; rest: number }[], { m: number[]; rest: number }[], { m: number[]; rest: number }[]] = [
  [{ m: [400], rest: 60 }, { m: [600], rest: 75 }, { m: [800], rest: 90 }, { m: [200, 400, 600, 400, 200], rest: 60 }],
  [{ m: [400], rest: 60 }, { m: [800], rest: 75 }, { m: [1000], rest: 90 }, { m: [1500], rest: 120 }, { m: [400, 800, 1200, 800, 400], rest: 90 }],
  [{ m: [800], rest: 60 }, { m: [1000], rest: 90 }, { m: [1500], rest: 120 }, { m: [2000], rest: 150 }, { m: [400, 800, 1200, 1600, 1200, 800, 400], rest: 90 }],
];
const km = (m: number) => (m >= 1000 ? `${String(m / 1000).replace('.', ',')} km` : `${m} m`);
const lv = (l: Level) => ({ beginner: 0, gemengd: 1, gevorderd: 2 })[l];
const hits = (x: string | undefined, inj: string) => !!x && [...x].some((c) => inj.includes(c));

/** How many of one material a station needs: machines and sleds one per station, weights per person working at once. */
function need(o: HyroxOptions, machine: boolean) {
  if (machine) return 1;
  return o.mode === 'pt' ? 1 : o.mode === 'duo' ? 1 : Math.ceil(o.people / Math.min(8, Math.max(1, Math.ceil(o.people / 2))));
}
const MACHINES = new Set(['ski', 'roei', 'fiets', 'slee', 'rope', 'trx', 'kast']);
/** The options of a station that can be done here, best first. Injuries skip to the gentler options. */
function options(st: Station, o: HyroxOptions): Alt[] {
  return st.alts.filter((a) => a.need.every((m) => (o.mats[m] ?? 0) >= need(o, MACHINES.has(m))))
    .filter((a, i, all) => !(st.k === 'bbj' && o.injuries.includes('j') && (a.n === 'Burpee broad jumps' || a.n === 'Burpees') && all.length > 1))
    // material the coach wants used for sure first; the order stays otherwise (a stable sort)
    .map((a, i) => ({ a, i, w: o.must?.length && a.need.some((m) => o.must!.includes(m)) ? 0 : 1 })).sort((x, y) => x.w - y.w || x.i - y.i).map((x) => x.a);
}

/** The race stations that can be done with one material. */
export const hyroxStations = (k: string) => STATIONS.filter((st) => st.alts.some((a) => a.need.includes(k))).map((st) => st.n);

/** How many people run at the same moment: everyone, except in a station circuit, where one small group is at the run station. */
const runners = (o: HyroxOptions, stations = 0) => (o.mode === 'pt' ? 1 : stations ? Math.ceil(o.people / Math.min(stations, o.people)) : o.people);
const RUN_MACHINES: [string, string][] = [['loopband', 'loopband'], ['roei', 'roeier'], ['fiets', 'air bike'], ['ski', 'SkiErg']];

/** Running, or what replaces it when there is no room to run. With `n` people running at once,
 *  a machine only counts as often as it is there: one treadmill is one runner, the others row, bike or run in place. */
function run(o: HyroxOptions, meters: number, n = runners(o)): Item {
  const L = lv(o.level), sp = SPACES[o.space];
  const sec = Math.round((meters / 1000) * RUN_PER_KM[L]);
  const min = `${Math.round(sec / 60 * 10) / 10} min`;
  if (sp.lv >= 2 || o.mats.piste) return { ...blank(), name: `Lopen ${meters >= 1000 ? `${meters / 1000} km` : `${meters} m`}`, dose: meters >= 1000 ? `${meters / 1000} km` : `${meters} m`, cue: 'Op Hyrox-tempo: iets trager dan je 10 km-tempo, gelijkmatig', slot: 'hx:run', est: sec, meters };
  if ((o.mats.loopband ?? 0) >= n) return { ...blank(), name: `Loopband ${meters} m`, dose: `${meters} m`, cue: `Op Hyrox-tempo, 1 % helling${n > 1 ? ' · iedereen op een eigen loopband' : ''}`, slot: 'hx:run', use: ['loopband'], est: sec, meters };
  const have = RUN_MACHINES.filter(([k]) => (o.mats[k] ?? 0) > 0);
  const room = have.reduce((a, [k]) => a + Math.min(o.mats[k], n), 0);
  const place = o.injuries.includes('j') ? 'marcheren met hoge knieën' : 'high knees ter plaatse';
  if (n === 1 && have.length) {
    const [k, l] = have.find(([k]) => k === 'fiets') ?? have.find(([k]) => k === 'roei') ?? have[0];
    return { ...blank(), name: `${l[0].toUpperCase()}${l.slice(1)} in plaats van lopen`, dose: min, cue: 'Stevig, zoals je zou lopen', slot: 'hx:run', use: [k], est: sec, meters };
  }
  if (have.length) {
    // not enough for one machine each: share them out, and whoever has none runs in place; swap every round
    const split = have.map(([k, l]) => `${Math.min(o.mats[k], n)} op de ${l}`).join(', ');
    const rest = n - room;
    const names = have.map(([, l]) => l);
    const name = rest > 0 ? `${names.join(', ')} of ${place}` : `${names.slice(0, -1).join(', ')}${names.length > 1 ? ' of ' : ''}${names[names.length - 1]}`;
    return {
      ...blank(), name: name[0].toUpperCase() + name.slice(1),
      dose: min, cue: `Met ${n} tegelijk: ${split}${rest > 0 ? `, ${rest} ${place}` : ''}. Wissel elke ronde, zodat iedereen eens op een toestel komt. Stevig, zoals je zou lopen.`,
      slot: 'hx:run', use: have.map(([k]) => k), est: sec, meters,
    };
  }
  const reps = Math.max(20, Math.round(sec / 1.2));
  return { ...blank(), name: o.injuries.includes('j') ? 'Marcheren met hoge knieën' : 'High knees ter plaatse', dose: `${min} (± ${reps} passen)`, cue: 'Geen plaats om te lopen: blijf in beweging op looptempo', slot: 'hx:run', est: sec, meters };
}
const blank = (): Item => ({ name: '', cue: '', easier: '', harder: '', dose: '', reps: null, perSide: false, cal: false, slot: '', use: [] });

/** One station at a share of its race volume, with the option at index `alt` (or the best one). */
function station(st: Station, o: HyroxOptions, share: number, alt = 0): Item | null {
  const opts = options(st, o);
  if (!opts.length) return null;
  const a = opts[alt % opts.length];
  const amount = a.unit === 'm' ? Math.max(10, Math.round((a.per * share) / 10) * 10) : Math.max(5, Math.round((a.per * share) / 5) * 5);
  const dose = a.unit === 'm' ? `${amount} m` : a.unit === 'cal' ? `${amount} cal` : a.unit === 's' ? `${amount} s` : `${amount} herhalingen`;
  const est = Math.round(st.est[lv(o.level)] * share * (a.n === st.alts[0].n ? 1 : 0.9));
  return {
    ...blank(), name: a.n, cue: [a.q, a.n === st.alts[0].n ? WEIGHTS[st.k] : `In plaats van ${st.n === 'SkiErg' ? st.n : st.n.toLowerCase()} (${st.race} in de race)`].filter(Boolean).join('. '),
    dose, reps: a.unit === 'reps' ? amount : null, slot: `hx:${st.k}:${opts.indexOf(a)}`, use: a.need, est,
  };
}

const mins = (s: number) => Math.round(s / 60);
function block(form: Block['form'], goal: Block['goal'], items: Item[], rounds: number, how: string, seconds: number, work = 0, rest = 0): Block {
  return { form, goal, focus: 'full', rounds, count: items.length, work, rest, items, seconds, how, loose: false };
}

export function generateHyrox(o: HyroxOptions, data: GenData, seed: number): Session {
  const fin = o.finisher && o.finisher.minutes > 0 ? o.finisher : null;
  const rand = rng(seed), target = Math.max(5, o.core - (fin ? fin.minutes + 1 : 0)) * 60, L = lv(o.level);
  const usable = STATIONS.filter((st) => options(st, o).length && !(hits(st.x, o.injuries) && options(st, o).length < 2));
  const start = Math.floor(rand() * usable.length);
  // a different first station each time; stations with material the coach wants used come first, so short sessions have them too
  const asked = (st: Station) => (o.must?.length && options(st, o)[0].need.some((m) => o.must!.includes(m)) ? 0 : 1);
  const order = usable.slice(start).concat(usable.slice(0, start)).sort((a, b) => asked(a) - asked(b));
  const warnings: string[] = [];
  if (SPACES[o.space].lv < 2 && !o.mats.piste) {
    const n = runners(o);
    if (!o.mats.loopband) warnings.push('Geen ruimte om te lopen: het lopen wordt vervangen door air bike, roeien of high knees.');
    else if (o.mats.loopband < n && o.type !== 'stations' && o.type !== 'engine' && o.type !== 'strength')
      warnings.push(`${o.mats.loopband} ${o.mats.loopband === 1 ? 'loopband' : 'loopbanden'} voor ${n} lopers: wie geen loopband heeft, gebruikt een ander toestel of loopt ter plaatse, en jullie wisselen elke ronde.`);
  }
  let blocks: Block[] = [];

  if (o.type === 'compromised') {
    // rounds of run + one station; the distance follows a pattern, the top distance and station volume grow with the level
    const keys = Object.keys(PATTERNS) as Pattern[];
    const pattern = keys[Math.floor(rand() * keys.length)], meters = TOP[L][Math.floor(rand() * TOP[L].length)], share = [0.3, 0.4, 0.5][L];
    const one = (st: Station, k: number, n: number) => [{ ...run(o, patternMeters(pattern, meters, k, n)), round: k + 1 }, { ...station(st, o, share)!, round: k + 1 }];
    const all = (n: number) => Array.from({ length: n }, (_, k) => one(order[k % order.length], k, n)).flat();
    const secs = (n: number) => all(n).reduce((a, it) => a + (it.est ?? 0), 0);
    let n = 3;   // as many rounds as fit, with the pattern spread over all of them
    while (n < 10 && secs(n + 1) <= target + 60) n++;
    const items = all(n);
    blocks = [block('fortime', 'uithouding', items, n, '', 0)];
    blocks[0].hyrox = { type: 'compromised', meters, share, pattern };
  } else if (o.type === 'complex') {
    // two stations back to back, then a run: the transitions of the race
    const meters = TOP[L][Math.floor(rand() * TOP[L].length)], share = [0.3, 0.4, 0.5][L];
    const one = (k: number) => [
      { ...station(order[(2 * k) % order.length], o, share)!, round: k + 1 }, { ...station(order[(2 * k + 1) % order.length], o, share)!, round: k + 1 },
      { ...run(o, meters), round: k + 1 }];
    const roundSec = (k: number) => one(k).reduce((a, it) => a + (it.est ?? 0), 0);
    let n = 0, t = 0;
    while (n < 6 && t + roundSec(n) <= target + 60) { t += roundSec(n); n++; }
    n = Math.max(2, n);
    const items = Array.from({ length: n }, (_, k) => one(k)).flat().filter((x) => x.name);
    blocks = [block('fortime', 'uithouding', items, n, '', 0)];
    blocks[0].hyrox = { type: 'complex', meters, share };
  } else if (o.type === 'simulation') {
    // race order; full volume when there is time for it, else half a race at a share that fits
    const full = STATIONS.map((st) => station(st, o, 1)).filter((x): x is Item => !!x);
    const runK = run(o, 1000);
    const est = full.reduce((a, it) => a + (it.est ?? 0) + (runK.est ?? 0), 0);
    const half = target / est < 0.5;   // a full race at half the volume or more, else half a race
    const part = half ? (rand() < 0.5 ? STATIONS.slice(0, 4) : STATIONS.slice(4)) : STATIONS;
    const fullPart = part.map((st) => station(st, o, 1)).filter((x): x is Item => !!x);
    const partEst = fullPart.reduce((a, it) => a + (it.est ?? 0) + (runK.est ?? 0), 0);
    const share = Math.min(1, Math.max(0.3, Math.round((target / partEst) * 10) / 10));
    const meters = share >= 0.9 ? 1000 : Math.round((1000 * share) / 100) * 100;
    const items = part.flatMap((st, k) => [{ ...run(o, meters), round: k + 1 }, { ...station(st, o, share)!, round: k + 1 }]).filter((x) => x.name);
    blocks = [block('fortime', 'uithouding', items, part.length, '', 0)];
    blocks[0].hyrox = { type: 'simulation', meters, share };
  } else if (o.type === 'stations') {
    // timed circuit: every station, a short run as one of the stations
    const items = order.map((st) => station(st, o, 0.25)).filter((x): x is Item => !!x);
    items.splice(Math.floor(items.length / 2), 0, { ...run(o, 200, runners(o, items.length + 1)), slot: 'hx:run' });
    const rounds = target >= 35 * 60 ? 3 : 2, count = items.length;
    const L2 = (target - (rounds - 1) * 60) / (rounds * count - 0.25 * rounds), work = Math.max(30, Math.round((L2 * 0.75) / 5) * 5), rest = Math.max(15, Math.round((L2 - work) / 5) * 5);
    for (const it of items) { it.dose = `${work} s`; it.reps = null; it.est = undefined; }
    blocks = [block('circuit', 'uithouding', items, rounds, '', 0, work, rest)];
    blocks[0].hyrox = { type: 'stations' };
  } else if (o.type === 'engine') {
    // every minute one station at race effort
    const pick = ['ski', 'wallballs', 'row', 'bbj', 'farmers', 'lunges'].map((k) => STATIONS.find((s) => s.k === k)!).filter((st) => usable.includes(st)).sort((a, b) => asked(a) - asked(b));
    const share = [0.12, 0.15, 0.2][L];
    const items = pick.slice(0, 4).map((st) => station(st, o, share)).filter((x): x is Item => !!x);
    const rounds = Math.max(2, Math.floor(target / 60 / items.length));
    for (const it of items) it.est = undefined;
    blocks = [block('emom', 'cardio', items, rounds, '', 0)];
    blocks[0].hyrox = { type: 'engine' };
  } else if (o.type === 'strength') {
    // the strength behind the stations: heavy sled, lunges, carries, thrusters
    const reps = [10, 8, 6][L];
    const lift = (n: string, need: string[], dose: string, q: string, r: number | null): Item => ({ ...blank(), name: n, dose, cue: q, reps: r, use: need, slot: 'hx:lift' });
    const items: Item[] = [];
    const push = station(STATIONS[1], o, 0.4); if (push) { push.dose = '4 × 20 m zwaar'; push.reps = null; items.push(push); }
    if (o.mats.lh && o.mats.rack) items.push(lift('Back squat', ['lh', 'rack'], `4 × ${reps}`, 'Laat 2 herhalingen in reserve', reps));
    else if (o.mats.kb || o.mats.db) items.push(lift('Goblet squat', [o.mats.kb ? 'kb' : 'db'], `4 × ${reps + 2}`, 'Diep, borst rechtop', reps + 2));
    const lun = station(STATIONS[6], o, 0.4); if (lun) { lun.dose = '3 × 20 m'; lun.reps = null; items.push(lun); }
    if (o.mats.lh) items.push(lift('Roemeense deadlift', ['lh'], `3 × ${reps}`, 'Heupen naar achter, rug neutraal', reps));
    else if (o.mats.kb || o.mats.db) items.push(lift('Roemeense deadlift met dumbbells', [o.mats.db ? 'db' : 'kb'], `3 × ${reps + 2}`, 'Heupen naar achter, rug neutraal', reps + 2));
    const wb = station(STATIONS[7], o, 0.2); if (wb) { wb.dose = '3 × 20'; wb.reps = 20; items.push(wb); }
    const fc = station(STATIONS[5], o, 0.25); if (fc) { fc.dose = '4 × 50 m'; fc.reps = null; items.push(fc); }
    const pull = station(STATIONS[2], o, 0.4); if (pull) { pull.dose = '3 × 20 m'; pull.reps = null; items.push(pull); }
    const rest = Math.max(60, Math.min(150, Math.round(target / (items.length * 3.6) / 5) * 5 - 30));
    blocks = [block('klassikaal', 'kracht', items, 3, '', 0, 0, rest)];
    blocks[0].hyrox = { type: 'strength' };
  } else {
    // run intervals: one of the formats for this level (short and fast, long at threshold, or a pyramid), then wall balls
    const f = INTERVALS[L][Math.floor(rand() * INTERVALS[L].length)];
    const wb = station(STATIONS[7], o, [0.3, 0.5, 0.6][L]);
    const left = target - (wb?.est ?? 0) - 30;
    let dist: number[];
    if (f.m.length > 1) dist = f.m;   // a pyramid: as it is
    else {
      const one = (run(o, f.m[0]).est ?? 0) + f.rest;
      dist = Array(Math.max(3, Math.min(12, Math.round(left / one)))).fill(f.m[0]);   // as many repeats as fit
    }
    const reps = dist.map((m, k) => ({ ...run(o, m), restAfter: f.rest, round: k + 1 }));
    const items = wb ? [...reps, wb] : reps;
    blocks = [block('fortime', 'cardio', items, dist.length, '', 0)];
    blocks[0].hyrox = { type: 'intervals', meters: f.m[f.m.length - 1], rest: f.rest, pattern: f.m.length > 1 ? 'piramide' : 'gelijk' };
  }
  blocks = blocks.map((b) => settle(b, o));
  if (fin) {
    const f = finisherBlock(o, fin, data, rand, blocks.flatMap((b) => b.items.map((i) => i.name)), true);
    if (f.block) blocks.push(f.block);
    if (f.warning) warnings.push(f.warning);
  }

  const inUse = new Set(blocks.flatMap((b) => b.items.flatMap((i) => i.use)));
  for (const k of (o.must ?? []).filter((m) => (o.mats[m] ?? 0) > 0 && !inUse.has(m))) {
    const n = MATERIALS.find((m) => m.k === k)?.n ?? k, at = hyroxStations(k);
    warnings.push(at.length ? `${n} zit niet in deze training. Het past bij station ${at.join(', ')}: kies een ander type of een langere kern, of zet er genoeg klaar.` : `${n}: geen enkel Hyrox-station gebruikt dit materiaal.`);
  }

  const core = coreOf(blocks);
  if (Math.abs(core - o.core * 60) >= 180) warnings.push(`Deze sessie duurt ongeveer ${mins(core)} min in plaats van ${o.core} min: de tijd hangt af van je tempo.`);
  if (hits('kj', o.injuries)) warnings.push('Met deze blessure worden de stations aangepast. Laat de training nakijken door wie de blessure opvolgt.');
  const go: Options = { ...o, aim: 'hyrox', blocks: [{ form: 'circuit', goal: 'uithouding', focus: 'full', rounds: 1, count: 1 }] };
  const wu = warmup(o.warmup * 60, go, data, rand, new Set()), cd = cooldown(o.cooldown * 60, go, data, rand);
  return {
    title: `Hyrox: ${HYROX_TYPES[o.type].n.toLowerCase()}${o.mode === 'group' ? ` voor ${o.people}` : o.mode === 'duo' ? ' (duo)' : ''}`,
    kind: o.type === 'strength' ? 'strength' : 'hybrid',
    warmup: wu, blocks, cooldown: cd, coreSeconds: core,
    seconds: wu.reduce((a, s) => a + s.seconds, 0) + core + cd.reduce((a, s) => a + s.seconds, 0),
    materials: materials(o, blocks), warnings,
  };
}

function materials(o: HyroxOptions, blocks: Block[]) {
  const mats: Record<string, number> = {};
  for (const b of blocks) for (const it of b.items) for (const m of it.use) mats[m] = Math.max(mats[m] ?? 0, need(o, MACHINES.has(m)));
  return Object.entries(mats).map(([key, count]) => ({ key, count }));
}

// ── rounds: add and remove ───────────────────────────────────────────────────────────────────────────────
const sets = (dose: string) => Number(dose.match(/^(\d+) ×/)?.[1] ?? 0);

/** Numbers the rounds again, sets the rests of the intervals, and works out the time and the explanation of a block. */
function settle(b: Block, o: HyroxOptions): Block {
  const t = b.hyrox?.type;
  let items = b.items;
  const perRound = t === 'compromised' || t === 'complex' || t === 'simulation' || t === 'intervals';
  if (perRound) {
    const order = [...new Set(items.filter((i) => i.round).map((i) => i.round))];
    items = items.map((i) => (i.round ? { ...i, round: order.indexOf(i.round) + 1 } : i));
    if (t === 'intervals') {
      const last = Math.max(...items.map((i) => i.round ?? 0)), rest = b.hyrox!.rest ?? 90;
      items = items.map((i) => (i.round ? { ...i, restAfter: i.round === last ? Math.max(120, rest) : rest } : i));
    }
  }
  const rounds = perRound ? Math.max(0, ...items.map((i) => i.round ?? 0)) : b.rounds;
  const runs = items.filter((i) => i.slot === 'hx:run' && i.round).map((i) => i.meters ?? 0);
  const same = runs.every((m) => m === runs[0]);
  const x: Block = { ...b, items, rounds, count: items.length };
  const n = rounds, g = o.mode === 'group';
  if (t === 'compromised') {
    x.seconds = items.reduce((a, it) => a + (it.est ?? 0), 0);
    x.how = `${n} ${n === 1 ? 'ronde' : 'rondes'}: ${same ? `${km(runs[0])} lopen` : `lopen ${runs.map((m) => m).join('-')} m (${PATTERNS[(b.hyrox!.pattern ?? 'gelijk') as Pattern]})`} en meteen een station, zonder rust. Noteer je tijd per ronde.${g ? ' In een groep start elk groepje aan een ander station en schuift door.' : ''}`;
  } else if (t === 'complex') {
    x.seconds = items.reduce((a, it) => a + (it.est ?? 0), 0);
    x.how = `${n} ${n === 1 ? 'ronde' : 'rondes'}: twee stations na elkaar zonder rust, dan ${km(b.hyrox!.meters ?? 1000)} lopen. Oefen snelle overgangen: geen pauze tussen station en lopen.${g ? ' In een groep start elk groepje aan een ander duo stations.' : ''}`;
  } else if (t === 'simulation') {
    x.seconds = items.reduce((a, it) => a + (it.est ?? 0), 0);
    const pct = Math.round((b.hyrox!.share ?? 1) * 100);
    x.how = `${n === 8 ? 'Volledige race' : `${n} van de 8 stations`} in raceorde, telkens ${b.hyrox!.meters} m lopen ervoor${pct < 100 ? `, op ${pct} % van het racevolume` : ''}. Geen rust: zoals in de wedstrijd. Noteer je splits.${o.mode === 'duo' ? ' Duo: verdeel het werk op de stations, lopen doe je samen.' : ''}`;
  } else if (t === 'intervals') {
    x.seconds = items.reduce((a, it) => a + (it.est ?? 0) + (it.restAfter ?? 0), 0);
    const rest = b.hyrox!.rest ?? 90, fast = runs[0] <= 600;
    x.how = `${same ? `${n} × ${km(runs[0])}` : `Piramide ${runs.join('-')} m`} ${fast ? 'iets sneller dan Hyrox-tempo' : runs[0] >= 1500 ? 'op drempeltempo (zwaar maar vol te houden)' : 'op Hyrox-tempo'} met ${rest} s wandelen${items.some((i) => !i.round) ? ', dan wall balls op vermoeide benen' : ''}. Elke herhaling even snel.`;
  } else if (t === 'stations') {
    x.seconds = n * (items.length * b.work + (items.length - 1) * b.rest) + (n - 1) * 60;
    x.how = `${items.length} stations · ${b.work} s werken / ${b.rest} s wisselen · ${n} ${n === 1 ? 'ronde' : 'rondes'}${g ? ` · ${Math.min(items.length, o.people)} groepjes, schuif door na elke ${b.work} s` : ''}`;
  } else if (t === 'engine') {
    x.seconds = n * items.length * 60;
    x.how = `Elke minuut start je het volgende station; wie klaar is, rust tot de volgende minuut · ${n} ${n === 1 ? 'ronde' : 'rondes'}. Lukt het niet binnen 45 s? Doe minder.`;
  } else if (t === 'strength') {
    x.seconds = items.reduce((a, it) => a + sets(it.dose) * (40 + b.rest), 0);
    x.how = `Sets met ${b.rest} s rust · zwaar maar technisch goed · laat 2 herhalingen in reserve`;
  }
  return x;
}

function withBlock(s: Session, o: HyroxOptions, bi: number, b: Block): Session {
  const blocks = s.blocks.map((x, j) => (j === bi ? settle(b, o) : x));
  const coreSeconds = coreOf(blocks);
  const warnings = s.warnings.filter((w) => !w.startsWith('Deze sessie duurt'));   // the time is now the coach's choice
  return { ...s, blocks, coreSeconds, seconds: s.seconds - s.coreSeconds + coreSeconds, materials: materials(o, blocks), warnings };
}

/** Whether rounds of this block can be added or removed, and what they are called. */
export function roundsOf(b: Block): { label: string; perRound: boolean; min: number; max: number } | null {
  switch (b.hyrox?.type) {
    case 'compromised': return { label: 'Rondes', perRound: true, min: 1, max: 16 };
    case 'complex': return { label: 'Rondes', perRound: true, min: 1, max: 8 };
    case 'simulation': return { label: 'Stations', perRound: true, min: 1, max: 8 };
    case 'intervals': return { label: 'Herhalingen', perRound: true, min: 1, max: 16 };
    case 'stations': return { label: 'Rondes', perRound: false, min: 1, max: 10 };
    case 'engine': return { label: 'Rondes', perRound: false, min: 1, max: 20 };
    case 'strength': return { label: 'Sets', perRound: false, min: 1, max: 8 };
    default: return null;
  }
}

/** One more round: the next station in the rotation (or the next race station), another repeat, or one round/set more. */
export function addRound(s: Session, o: HyroxOptions, bi: number): Session {
  const b = s.blocks[bi], r = roundsOf(b);
  if (!r || b.rounds >= r.max) return s;
  const t = b.hyrox!.type, key = (i: Item) => i.slot.split(':')[1];
  const usable = STATIONS.filter((st) => options(st, o).length && !(hits(st.x, o.injuries) && options(st, o).length < 2));
  if (t === 'compromised') {
    // the station used least so far, after the last one in race order
    const used = (st: Station) => b.items.filter((i) => key(i) === st.k).length;
    const last = STATIONS.findIndex((st) => st.k === key(b.items[b.items.length - 1]));
    const next = [...usable].sort((x, y) => used(x) - used(y) || ((STATIONS.indexOf(x) - last + 8) % 8 || 8) - ((STATIONS.indexOf(y) - last + 8) % 8 || 8))[0];
    if (!next) return s;
    const n = b.rounds + 1;
    const m = [...b.items].reverse().find((i) => i.slot === 'hx:run')?.meters ?? b.hyrox!.meters!;   // one more at the last distance
    return withBlock(s, o, bi, { ...b, items: [...b.items, { ...run(o, m), round: n }, { ...station(next, o, b.hyrox!.share!)!, round: n }] });
  }
  if (t === 'complex') {
    // the two stations used least so far
    const used = (st: Station) => b.items.filter((i) => key(i) === st.k).length;
    const two = [...usable].sort((x, y) => used(x) - used(y) || STATIONS.indexOf(x) - STATIONS.indexOf(y)).slice(0, 2);
    if (two.length < 2) return s;
    const n = b.rounds + 1;
    return withBlock(s, o, bi, { ...b, items: [...b.items, ...two.map((st) => ({ ...station(st, o, b.hyrox!.share!)!, round: n })), { ...run(o, b.hyrox!.meters!), round: n }] });
  }
  if (t === 'simulation') {
    // the first race station that is not in yet, in its place in race order
    const have = new Set(b.items.map(key));
    const next = usable.find((st) => !have.has(st.k));
    if (!next) return s;
    const pairs: Item[][] = [];
    for (let k = 1; k <= b.rounds; k++) pairs.push(b.items.filter((i) => i.round === k));
    pairs.push([{ ...run(o, b.hyrox!.meters!), round: 99 }, { ...station(next, o, b.hyrox!.share!)!, round: 99 }]);
    const pos = (p: Item[]) => STATIONS.findIndex((st) => st.k === key(p[p.length - 1]));
    return withBlock(s, o, bi, { ...b, items: pairs.sort((x, y) => pos(x) - pos(y)).map((p, k) => p.map((i) => ({ ...i, round: k + 1 }))).flat() });
  }
  if (t === 'intervals') {
    const reps = b.items.filter((i) => i.round), rest = b.items.filter((i) => !i.round);
    const lastRun = reps[reps.length - 1];   // a pyramid goes on with its last distance
    return withBlock(s, o, bi, { ...b, items: [...reps, { ...run(o, lastRun.meters ?? b.hyrox!.meters ?? 1000), restAfter: lastRun.restAfter, round: b.rounds + 1 }, ...rest] });
  }
  if (t === 'strength') return withBlock(s, o, bi, { ...b, rounds: b.rounds + 1, items: b.items.map((i) => ({ ...i, dose: i.dose.replace(/^(\d+) ×/, (_, k) => `${Math.min(r.max, Number(k) + 1)} ×`) })) });
  return withBlock(s, o, bi, { ...b, rounds: b.rounds + 1 });
}

/** One round less: the given round (per-round blocks), or the last round or set. */
export function removeRound(s: Session, o: HyroxOptions, bi: number, round?: number): Session {
  const b = s.blocks[bi], r = roundsOf(b);
  if (!r || b.rounds <= r.min) return s;
  if (r.perRound) {
    const k = round ?? b.rounds;
    return withBlock(s, o, bi, { ...b, items: b.items.filter((i) => i.round !== k) });
  }
  if (b.hyrox!.type === 'strength') return withBlock(s, o, bi, { ...b, rounds: b.rounds - 1, items: b.items.map((i) => ({ ...i, dose: i.dose.replace(/^(\d+) ×/, (_, k) => `${Math.max(1, Number(k) - 1)} ×`) })) });
  return withBlock(s, o, bi, { ...b, rounds: b.rounds - 1 });
}

/** Another option for one station (SkiErg, then battle ropes, ...), at the same share of the race volume. */
export function swapHyrox(s: Session, o: HyroxOptions, bi: number, ii: number, data?: GenData, seed = Date.now()): Session {
  if (s.blocks[bi].finisher) return data ? swap(s, { ...o, blocks: [] }, data, bi, ii, seed) : s;
  const it = s.blocks[bi].items[ii];
  const [, k, idx] = it.slot.split(':');
  const st = STATIONS.find((x) => x.k === k);
  if (!st) return s;
  const opts = options(st, o);
  if (opts.length < 2) return s;
  const cur = opts[Number(idx)] ?? opts[0];
  const share = (cur.unit === 'm' || cur.unit === 'reps' || cur.unit === 'cal' || cur.unit === 's') ? Number(it.dose.match(/\d+/)?.[0] ?? cur.per) / cur.per : 0.5;
  const next = station(st, o, share, Number(idx) + 1);
  if (!next) return s;
  if (s.blocks[bi].form === 'circuit' || /×/.test(it.dose)) { next.dose = it.dose; next.reps = it.reps; next.est = it.est; }
  next.round = it.round;
  const blocks = s.blocks.map((b, j) => (j === bi ? { ...b, items: b.items.map((x, m) => (m === ii ? next : x)) } : b));
  return { ...s, blocks };
}
export type { Mode };

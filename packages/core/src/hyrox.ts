// Hyrox sessions for the generator: the 8 race stations and running, in six kinds of session.
// Every station has substitutes, in order of preference, so a session works with whatever material and space there is.
// Results have the same shape as the generator's sessions, so the session view, timer, save and plan work unchanged.

import { type Block, type GenData, type Item, type Level, type Mode, type Options, type Session, SPACES, cooldown, rng, warmup } from './generator.ts';

export type HyroxType = 'compromised' | 'simulation' | 'stations' | 'engine' | 'strength' | 'intervals';
export type HyroxOptions = Omit<Options, 'blocks'> & { type: HyroxType };

export const HYROX_TYPES: Record<HyroxType, { n: string; d: string }> = {
  compromised: { n: 'Compromised running', d: 'Run, then a station, then run again: learning to run on tired legs.' },
  simulation: { n: 'Race simulation', d: 'Half or full race in race order, scaled to your time. Write down your splits.' },
  stations: { n: 'Station circuit', d: 'Stations with short runs in between, timed. Works for a whole group.' },
  engine: { n: 'Engine EMOM', d: 'Every minute a station at race effort: SkiErg, rowing, wall balls, burpees.' },
  strength: { n: 'Hyrox strength', d: 'Heavy sled, lunges, carries and thrusters: the strength behind the stations.' },
  intervals: { n: 'Run intervals', d: 'Running at race pace with short rests, finished with wall balls.' },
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
    .filter((a, i, all) => !(st.k === 'bbj' && o.injuries.includes('j') && a.n === 'Burpee broad jumps' && all.length > 1));
}

/** Running, or what replaces it when there is no room to run. */
function run(o: HyroxOptions, meters: number): Item {
  const L = lv(o.level), sp = SPACES[o.space];
  const sec = Math.round((meters / 1000) * RUN_PER_KM[L]);
  if (sp.lv >= 2 || o.mats.piste) return { ...blank(), name: `Lopen ${meters >= 1000 ? `${meters / 1000} km` : `${meters} m`}`, dose: meters >= 1000 ? `${meters / 1000} km` : `${meters} m`, cue: 'Op Hyrox-tempo: iets trager dan je 10 km-tempo, gelijkmatig', slot: 'hx:run', est: sec };
  if (o.mats.loopband) return { ...blank(), name: `Loopband ${meters} m`, dose: `${meters} m`, cue: 'Op Hyrox-tempo, 1 % helling', slot: 'hx:run', use: ['loopband'], est: sec };
  if (o.mats.fiets || o.mats.roei) {
    const k = o.mats.fiets ? 'fiets' : 'roei';
    return { ...blank(), name: k === 'fiets' ? 'Air bike in plaats van lopen' : 'Roeien in plaats van lopen', dose: `${Math.round(sec / 60 * 10) / 10} min`, cue: 'Stevig, zoals je zou lopen', slot: 'hx:run', use: [k], est: sec };
  }
  const reps = Math.max(20, Math.round(sec / 1.2));
  return { ...blank(), name: o.injuries.includes('j') ? 'Marcheren met hoge knieën' : 'High knees ter plaatse', dose: `${Math.round(sec / 60 * 10) / 10} min (± ${reps} passen)`, cue: 'Geen plaats om te lopen: blijf in beweging op looptempo', slot: 'hx:run', est: sec };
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
    ...blank(), name: a.n, cue: [a.q, a.n === st.alts[0].n ? WEIGHTS[st.k] : `In plaats van ${st.n.toLowerCase()} (${st.race} in de race)`].filter(Boolean).join('. '),
    dose, reps: a.unit === 'reps' ? amount : null, slot: `hx:${st.k}:${opts.indexOf(a)}`, use: a.need, est,
  };
}

const mins = (s: number) => Math.round(s / 60);
function block(form: Block['form'], goal: Block['goal'], items: Item[], rounds: number, how: string, seconds: number, work = 0, rest = 0): Block {
  return { form, goal, focus: 'full', rounds, count: items.length, work, rest, items, seconds, how, loose: false };
}

export function generateHyrox(o: HyroxOptions, data: GenData, seed: number): Session {
  const rand = rng(seed), target = o.core * 60, L = lv(o.level);
  const usable = STATIONS.filter((st) => options(st, o).length && !(hits(st.x, o.injuries) && options(st, o).length < 2));
  const start = Math.floor(rand() * usable.length);
  const order = usable.slice(start).concat(usable.slice(0, start));   // a different first station each time
  const warnings: string[] = [];
  if (SPACES[o.space].lv < 2 && !o.mats.loopband && !o.mats.piste) warnings.push('Geen ruimte om te lopen: het lopen wordt vervangen door air bike, roeien of high knees.');
  let blocks: Block[] = [];

  if (o.type === 'compromised') {
    // rounds of run + one station; the run and station volume grow with the level
    const meters = [400, 600, 1000][L], share = [0.3, 0.4, 0.5][L];
    const one = (st: (typeof order)[number]) => [run(o, meters), station(st, o, share)!];
    const roundSec = (k: number) => one(order[k % order.length]).reduce((a, it) => a + (it.est ?? 0), 0) + 30;
    let n = 0, t = 0;
    while (n < 8 && t + roundSec(n) <= target + 60) { t += roundSec(n); n++; }
    n = Math.max(3, n);
    const items = Array.from({ length: n }, (_, k) => one(order[k % order.length])).flat();
    const groups = o.mode === 'group' ? ` Iedereen start samen; in een groep start elk groepje aan een ander station en schuift door.` : '';
    blocks = [block('fortime', 'uithouding', items, 1, `${n} rondes: ${meters} m lopen en meteen een station, zonder rust. Noteer je tijd per ronde.${groups}`, t)];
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
    const items = part.flatMap((st) => [run(o, meters), station(st, o, share)]).filter((x): x is Item => !!x);
    const t = items.reduce((a, it) => a + (it.est ?? 0), 0);
    blocks = [block('fortime', 'uithouding', items, 1,
      `${half ? `Halve race (station ${part === STATIONS ? '1 tot 8' : part[0] === STATIONS[0] ? '1 tot 4' : '5 tot 8'})` : 'Volledige race'} in raceorde${share < 1 ? ` op ${Math.round(share * 100)} % van het racevolume` : ''}. Geen rust: zoals in de wedstrijd. Noteer je splits.${o.mode === 'duo' ? ' Duo: verdeel het werk op de stations, lopen doe je samen.' : ''}`, t)];
  } else if (o.type === 'stations') {
    // timed circuit: every station, a short run as one of the stations
    const items = order.map((st) => station(st, o, 0.25)).filter((x): x is Item => !!x);
    items.splice(Math.floor(items.length / 2), 0, { ...run(o, 200), slot: 'hx:run' });
    const rounds = target >= 35 * 60 ? 3 : 2, count = items.length;
    const L2 = (target - (rounds - 1) * 60) / (rounds * count - 0.25 * rounds), work = Math.max(30, Math.round((L2 * 0.75) / 5) * 5), rest = Math.max(15, Math.round((L2 - work) / 5) * 5);
    for (const it of items) { it.dose = `${work} s`; it.reps = null; it.est = undefined; }
    const g = o.mode === 'group' ? ` · ${Math.min(count, o.people)} groepjes, schuif door na elke ${work} s` : '';
    blocks = [block('circuit', 'uithouding', items, rounds, `${count} stations · ${work} s werken / ${rest} s wisselen · ${rounds} rondes${g}`, rounds * (count * work + (count - 1) * rest) + (rounds - 1) * 60, work, rest)];
  } else if (o.type === 'engine') {
    // every minute one station at race effort
    const pick = ['ski', 'wallballs', 'row', 'bbj', 'farmers', 'lunges'].map((k) => STATIONS.find((s) => s.k === k)!).filter((st) => usable.includes(st));
    const share = [0.12, 0.15, 0.2][L];
    const items = pick.slice(0, 4).map((st) => station(st, o, share)).filter((x): x is Item => !!x);
    const rounds = Math.max(2, Math.floor(target / 60 / items.length));
    for (const it of items) it.est = undefined;
    blocks = [block('emom', 'cardio', items, rounds, `Elke minuut start je de volgende station; wie klaar is, rust tot de volgende minuut · ${rounds} rondes. Lukt het niet binnen 45 s? Doe minder.`, rounds * items.length * 60)];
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
    blocks = [block('klassikaal', 'kracht', items, 3, `Sets met ${rest} s rust · zwaar maar technisch goed · laat 2 herhalingen in reserve`, items.length * 3 * (40 + rest), 0, rest)];
  } else {
    // run intervals at race pace, then wall balls
    const m = [400, 800, 1000][L];
    const wb = station(STATIONS[7], o, [0.3, 0.5, 0.6][L]);
    const one = (run(o, m).est ?? 0) + 90;
    const n = Math.max(3, Math.min(12, Math.round((target - (wb?.est ?? 0) - 30) / one)));   // as many repeats as fit
    const reps = Array.from({ length: n }, () => ({ ...run(o, m), restAfter: 90 }));
    reps[reps.length - 1].restAfter = 120;
    const items = wb ? [...reps, wb] : reps;
    const t = items.reduce((a, it) => a + (it.est ?? 0) + (it.restAfter ?? 0), 0);
    blocks = [block('fortime', 'cardio', items, 1, `${n} × ${m} m op Hyrox-tempo met 90 s wandelen, dan wall balls op vermoeide benen. Elke herhaling even snel.`, t)];
  }

  const core = blocks.reduce((a, b) => a + b.seconds, 0);
  if (Math.abs(core - target) >= 180) warnings.push(`Deze sessie duurt ongeveer ${mins(core)} min in plaats van ${o.core} min: de tijd hangt af van je tempo.`);
  if (hits('kj', o.injuries)) warnings.push('Met deze blessure worden de stations aangepast. Laat de training nakijken door wie de blessure opvolgt.');
  const go: Options = { ...o, blocks: [{ form: 'circuit', goal: 'uithouding', focus: 'full', rounds: 1, count: 1 }] };
  const wu = warmup(o.warmup * 60, go, data, rand, new Set()), cd = cooldown(o.cooldown * 60, go, data, rand);
  const mats: Record<string, number> = {};
  for (const b of blocks) for (const it of b.items) for (const m of it.use) mats[m] = Math.max(mats[m] ?? 0, need(o, MACHINES.has(m)));
  return {
    title: `Hyrox: ${HYROX_TYPES[o.type].n.toLowerCase()}${o.mode === 'group' ? ` voor ${o.people}` : o.mode === 'duo' ? ' (duo)' : ''}`,
    kind: o.type === 'strength' ? 'strength' : 'hybrid',
    warmup: wu, blocks, cooldown: cd, coreSeconds: core,
    seconds: wu.reduce((a, s) => a + s.seconds, 0) + core + cd.reduce((a, s) => a + s.seconds, 0),
    materials: Object.entries(mats).map(([key, count]) => ({ key, count })), warnings,
  };
}

/** Another option for one station (SkiErg, then battle ropes, ...), at the same share of the race volume. */
export function swapHyrox(s: Session, o: HyroxOptions, bi: number, ii: number): Session {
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
  const blocks = s.blocks.map((b, j) => (j === bi ? { ...b, items: b.items.map((x, m) => (m === ii ? next : x)) } : b));
  return { ...s, blocks };
}
export type { Mode };

// Group classes for the generator: spinning and Swiss Jump (mini-trampoline). Taken over from the first Trainbord app,
// with the same tracks and combinations, now as sessions the session view, timer, save and plan already understand.

import { type Block, type Item, type Level, type Session, type Step, rng } from './generator.ts';
import { DRILLS, type Drill } from './box-rounds.ts';

export type SpinType = 'mix' | 'interval' | 'klim' | 'duur' | 'piramide';
export type JumpType = 'cardio' | 'mix' | 'low';
export type ClassOptions = { level: Level; warmup: number; core: number; cooldown: number; people: number };
export const SPIN_TYPES: Record<SpinType, { n: string; d: string }> = {
  mix: { n: 'Mix', d: 'A bit of everything: flat, climbing, intervals, jumps.' },
  interval: { n: 'Intervals (HIIT)', d: 'Sprints, tabata and pyramids with short recoveries.' },
  klim: { n: 'Climbing (strength)', d: 'Heavy resistance, standing climbs, low cadence.' },
  duur: { n: 'Endurance', d: 'Long steady blocks at a pace you can hold.' },
  piramide: { n: 'Pyramid', d: 'Efforts that get longer and shorter again.' },
};
export const JUMP_TYPES: Record<JumpType, { n: string; d: string }> = {
  cardio: { n: 'Cardio', d: 'Everything on the trampoline, on the music.' },
  mix: { n: 'Cardio + strength', d: 'Jumps alternate with strength next to the trampoline.' },
  low: { n: 'Low impact', d: 'Feet stay on the mat: for beginners, knees and pelvic floor.' },
};

const lv = (l: Level) => ({ beginner: 0, gemengd: 1, gevorderd: 2 })[l];
const shuffle = <T,>(a: T[], rand: () => number) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const blank = (): Item => ({ name: '', cue: '', easier: '', harder: '', dose: '', reps: null, perSide: false, cal: false, slot: '', use: [] });
const sum = (a: { est?: number; seconds?: number }[]) => a.reduce((x, y) => x + (y.est ?? y.seconds ?? 0), 0);

const STRETCH: Record<string, [string, string]> = {
  kuit: ['Kuitstretch', 'Hiel aan de grond, achterste been gestrekt'], quad: ['Quadricepsstretch', 'Hiel naar de bil, knieën naast elkaar'],
  ham: ['Hamstringstretch', 'Op de rug, gestrekt been omhoog'], heup: ['Heupbuigerstretch', 'Diepe lunge, heup naar voren duwen'],
  borst: ['Borst- en schouderstretch', 'Armen openen, borst omhoog'], kind: ['Kindhouding', 'Billen naar de hielen, armen ver vooruit'],
  zij: ['Zijwaartse rek', 'Arm over het hoofd naar de andere kant'], bil: ['Bilstretch', 'Op de rug, enkel op de andere knie'],
};
/** Spreads T seconds over parts of about `unit` seconds; what is left goes to the first. */
function fill(names: string[], T: number, unit: number): Step[] {
  const n = Math.max(1, Math.min(names.length, Math.floor(T / unit)));
  const each = Math.max(5, Math.floor(T / n / 5) * 5);
  const out = names.slice(0, n).map((k) => ({ name: STRETCH[k][0], cue: STRETCH[k][1], seconds: each }));
  out[0].seconds += T - n * each;
  return out;
}

// ── spinning ────────────────────────────────────────────────────────────────────────────────────────────
export type Seg = { sec: number; n: string; pos: 'zittend' | 'staand'; rpm: string; res: number; rpe: number; q: string; rest?: boolean };
const seg = (sec: number, n: string, pos: Seg['pos'], rpm: string, res: number, rpe: number, q: string, rest = false): Seg => ({ sec, n, pos, rpm, res, rpe, q, rest });
const ZONE = (rpe: number) => (rpe <= 3 ? 'herstel' : rpe <= 5 ? 'duur' : rpe <= 6 ? 'tempo' : rpe <= 7 ? 'drempel' : rpe <= 8 ? 'VO2max' : 'anaeroob');

const TRACKS: Record<string, (R: (r: number) => number) => { n: string; s: Seg[] }> = {
  flat: (R) => ({ n: 'Vlakke weg', s: [seg(120, 'Vlakke weg', 'zittend', '90–100', R(4), 6, 'Ronde, soepele trap, schouders los'), seg(60, 'Weerstand erbij', 'zittend', '90–100', R(5), 7, 'Één tandje zwaarder, tempo vasthouden'), seg(60, 'Eindsprint', 'zittend', '100–110', R(5), 8, 'Alles eruit tot de finish')] }),
  climb: (R) => ({ n: 'Beklimming', s: [seg(60, 'Voet van de heuvel', 'zittend', '70–80', R(6), 6, 'Zwaarder, rustig ritme'), seg(60, 'Uit het zadel', 'staand', '60–70', R(7), 7, 'Heupen boven de trappers, handen licht'), seg(60, 'Weer zitten', 'zittend', '60–70', R(8), 8, 'Zwaar, rug lang, ademen'), seg(60, 'Steilste stuk', 'staand', '60–65', R(8), 8, 'Recht omhoog, niet wiebelen'), seg(60, 'Naar de top', 'staand', '60–70', R(9), 9, 'Laatste stuk, alles geven')] }),
  interval: (R) => ({ n: 'Intervallen 30/30', s: Array.from({ length: 6 }, (_, i) => [seg(30, `Sprint ${i + 1}/6`, 'zittend', '100–110', R(6), 9, 'Zo snel als je kan met een stille romp'), seg(30, 'Herstel', 'zittend', '80', R(3), 4, 'Rustig doortrappen', true)]).flat() }),
  tabata: (R) => ({ n: 'Tabata op de fiets', s: Array.from({ length: 8 }, (_, i) => [seg(20, `Tabata ${i + 1}/8`, i % 2 ? 'staand' : 'zittend', i % 2 ? '70–80' : '100–110', R(i % 2 ? 8 : 6), 9, i % 2 ? 'Zwaarder en trager uit het zadel, alles geven' : 'Alles geven'), seg(10, 'Rust', 'zittend', '70', R(2), 3, 'Los trappen', true)]).flat() }),
  jumps: (R) => ({ n: 'Jumps (zit-sta)', s: Array.from({ length: 6 }, (_, i) => seg(30, i % 2 ? 'Staan' : 'Zitten', i % 2 ? 'staand' : 'zittend', '80–90', R(5), 7, 'Om de 8 tellen wisselen tussen zitten en staan, vloeiend')) }),
  pyramid: (R) => ({ n: 'Piramide', s: [15, 30, 45, 60, 45, 30, 15].map((t) => [seg(t, `Versnelling ${t} s`, 'zittend', '100–110', R(6), 8 + (t >= 45 ? 1 : 0), 'Snel en krachtig'), seg(30, 'Herstel', 'zittend', '80', R(3), 4, 'Rustig doortrappen', true)]).flat() }),
  endurance: (R) => ({ n: 'Duurblok', s: [seg(240, 'Steady tempo', 'zittend', '85–95', R(5), 6, 'Gelijkmatig, je kan nog net praten'), seg(240, 'Steady tempo, iets zwaarder', 'zittend', '85–95', R(6), 7, 'Tempo vasthouden, ademhaling regelmatig')] }),
  hills: (R) => ({ n: 'Heuvels op en af', s: Array.from({ length: 3 }, (_, i) => [seg(60, `Heuvel ${i + 1}/3, zittend`, 'zittend', '65–75', R(7), 7, 'Zwaar en rond trappen'), seg(30, `Heuvel ${i + 1}/3, staand`, 'staand', '60–70', R(8), 8, 'Over de top, heupen boven de trappers'), seg(30, 'Bergaf', 'zittend', '85–95', R(3), 4, 'Los trappen, schouders laag', true)]).flat() }),
  cadence: (R) => ({ n: 'Trapritme', s: [seg(60, 'Trapritme 80', 'zittend', '80', R(6), 6, 'Zelfde kracht, tel je ritme op de muziek'), seg(60, 'Trapritme 90', 'zittend', '90', R(5), 6, 'Iets lichter, romp stil'), seg(60, 'Trapritme 100', 'zittend', '100', R(4), 6, 'Licht en rond, niet wippen op het zadel'), seg(60, 'Trapritme 90', 'zittend', '90', R(5), 6, 'Terug naar je ritme')] }),
  racetop: (R) => ({ n: 'Race op de top', s: Array.from({ length: 3 }, (_, i) => [seg(40, `Staand snel ${i + 1}/3`, 'staand', '80–90', R(6), 8, 'Vlot uit het zadel, heupen stil'), seg(20, 'Zitten', 'zittend', '85', R(4), 6, 'Even zitten, tempo houden')]).flat() }),
};
/** The ready-made tracks, for a class of your own. */
export const SPIN_TRACKS = Object.keys(TRACKS);
export const spinTrack = (k: string, level: Level) => TRACKS[k]((r) => Math.max(1, Math.min(10, r + lv(level) - 1)));
/** A class starts calmly, and after a track to the limit comes an easier one. */
const EASY = ['flat', 'cadence'], MIDDLE = ['climb', 'jumps', 'racetop', 'hills'], LIMIT = ['interval', 'pyramid', 'tabata'];
function route(t: SpinType, rand: () => number): string[] {
  const e = shuffle(EASY, rand), m = shuffle(MIDDLE, rand), l = shuffle(LIMIT, rand), up = shuffle(['climb', 'hills'], rand);
  return {
    mix: [e[0], m[0], l[0], m[1], e[1], l[1], m[2], e[0], m[3]], interval: [e[0], l[0], e[1], l[1], 'racetop', e[0], l[2], e[1]],
    klim: [e[0], up[0], 'jumps', up[1], e[1], up[0], 'jumps', up[1]], duur: ['endurance', e[0], 'endurance', e[1], 'climb'], piramide: [e[0], 'pyramid', e[1], 'pyramid', 'racetop', e[0]],
  }[t];
}
const segItem = (s: Seg): Item => ({
  ...blank(), name: s.n, cue: s.q, est: s.sec, rpe: s.rpe, slot: s.rest ? 'rest' : 'seg',
  dose: `${s.pos} · ${s.rpm} rpm · weerstand ${s.res}/10 · RPE ${s.rpe} (${ZONE(s.rpe)})`,
  easier: s.pos === 'staand' && s.res >= 7 ? 'Blijf zitten en hou de weerstand op maximaal 6/10' : '',
});
const segStep = (s: Seg): Step => ({ name: s.n, cue: `${s.pos} · ${s.rpm} rpm · weerstand ${s.res}/10 · RPE ${s.rpe}. ${s.q}`, seconds: s.sec });

export function spinning(o: ClassOptions & { type: SpinType }, seed: number): Session {
  const rand = rng(seed), R = (r: number) => Math.max(1, Math.min(10, r + lv(o.level) - 1));
  // warm-up on the bike
  const W = o.warmup * 60, warmup: Step[] = [];
  if (W > 0) {
    const base = [seg(0, 'Inrijden', 'zittend', '80–90', 2, 3, 'Rustig opstarten, zadel en stuur goed afgesteld'), seg(0, 'Weerstand opbouwen', 'zittend', '85–95', R(4), 4, 'Elke 30 s een kwartdraai zwaarder'),
      seg(0, 'Kort staan', 'staand', '70–80', R(5), 5, 'Even uit het zadel, voelen of alles goed zit'), seg(0, 'Eerste versnellingen', 'zittend', '100–110', R(4), 6, '3× 15 s sneller trappen')];
    const n = W >= 240 ? 4 : W >= 120 ? 2 : 1, each = Math.floor(W / n / 5) * 5;
    base.slice(0, n).forEach((s, i) => warmup.push(segStep({ ...s, sec: each + (i === 0 ? W - each * n : 0) })));
  }
  // the main part: tracks in the order of the type, a recovery minute between them, free riding for what is left
  let K = o.core * 60;
  const blocks: Block[] = [];
  const order = route(o.type, rand);
  let i = 0, guard = 0;
  while (guard++ < 40) {
    const tr = TRACKS[order[i++ % order.length]](R), d = tr.s.reduce((a, x) => a + x.sec, 0);
    const gap = blocks.length ? 60 : 0;
    if (d + gap > K) break;
    // endurance is a pace you can hold: no climbing to the limit and no final sprint
    const items = tr.s.map((x) => segItem(o.type === 'duur' && x.rpe > 7 ? { ...x, n: x.n === 'Eindsprint' ? 'Tempo vasthouden' : x.n, rpe: 7, res: Math.min(x.res, 7), rpm: x.n === 'Eindsprint' ? '90–100' : x.rpm, q: x.n === 'Eindsprint' ? 'Gelijkmatig, tot het einde' : x.q } : x));
    // beginners stay just under their limit
    if (o.level === 'beginner') for (const x of items) if ((x.rpe ?? 0) > 8) { x.rpe = 8; x.dose = x.dose.replace(/RPE \d+ \(.+\)/, `RPE 8 (${ZONE(8)})`); x.cue = 'Stevig, maar je houdt nog iets over'; }
    if (gap) blocks[blocks.length - 1].items.push(segItem(seg(60, 'Herstel', 'zittend', '80', 2, 3, 'Drinken, schouders los', true)));
    blocks.push({ form: 'segments', goal: 'cardio', focus: 'full', rounds: 1, count: items.length, work: 0, rest: 0, items, seconds: 0, how: '', loose: false, title: tr.n, gap: 0 });
    K -= d + gap;
  }
  if (K >= 60 || !blocks.length) blocks.push({ form: 'segments', goal: 'cardio', focus: 'full', rounds: 1, count: 1, work: 0, rest: 0, loose: false, title: 'Vrij rijden', gap: 0, seconds: 0, how: '',
    items: [segItem(seg(K, 'Vrij rijden op eigen tempo', 'zittend', '85–95', R(4), 6, 'Eigen tempo, ademhaling regelmatig'))] });
  else { const last = blocks[blocks.length - 1].items; last[last.length - 1].est! += K; }
  for (const b of blocks) {
    b.count = b.items.length; b.seconds = sum(b.items);
    const hard = Math.max(...b.items.map((x) => x.rpe ?? 0));
    b.how = `${Math.round(b.seconds / 60)} min · tot RPE ${hard} · ${b.items.some((x) => x.dose.startsWith('staand')) ? 'zitten en staan' : 'zittend'}`;
  }
  // cool-down: riding out, then stretching next to the bike
  const C = o.cooldown * 60, cooldown: Step[] = [];
  if (C > 0) {
    const ride = Math.min(180, Math.max(60, Math.round((C * 0.4) / 30) * 30));
    const st = C - ride >= 45 ? fill(['kuit', 'quad', 'ham', 'heup', 'borst', 'bil'], C - ride, 45) : [];
    cooldown.push(segStep(seg(C - sum(st), 'Uitrijden', 'zittend', '70–80', 2, 3, 'Hartslag laten zakken')), ...st);
  }
  const core = blocks.reduce((a, b) => a + b.seconds, 0);
  return {
    title: `Spinning: ${SPIN_TYPES[o.type].n.toLowerCase()}`, kind: 'conditioning', warmup, blocks, cooldown, coreSeconds: core,
    seconds: sum(warmup) + core + sum(cooldown), materials: [{ key: 'spin', count: o.people }], warnings: [],
    prep: ['1 spinningfiets per persoon, vooraf afgesteld (zadel op heuphoogte)', 'Handdoek en drinkbus', 'Muziek: opwarming 120–130 BPM, klimmen 60–80 BPM (op de tel trappen), sprints 130+ BPM'],
  };
}

// ── Swiss Jump ──────────────────────────────────────────────────────────────────────────────────────────
type Move = { n: string; q: string; x: string; alt: string; int: number; tramp: boolean };
const JUMPS: Move[] = ([
  ['Basis-bounce', 'Licht veren in het midden van het doek, voeten blijven bijna op het doek', '', '', 1],
  ['Joggen op de tramp', 'Ontspannen joggen, armen mee', 'j', 'Basis-bounce: Je voeten blijven op het doek', 2],
  ['Jumping jacks', 'Benen open en dicht, armen mee omhoog', 'j', 'Step jacks: Tik om beurten met één voet opzij', 2],
  ['Knieheffen', 'Knieën om beurten tot heuphoogte', 'j', 'Marcheren met hoge knieën: Eén voet blijft altijd op het doek', 2],
  ['Twist', 'Heupen draaien links-rechts, schouders blijven naar voren', 'jr', 'Bounce met kleine heupdraai: Je voeten blijven op het doek', 2],
  ['Kicks vooruit', 'Om beurten een lage kick naar voren', 'jk', 'Voet vooruit tikken: Tik om beurten met je hiel ver vooraan op het doek', 2],
  ['Hielen naar de billen', 'Snel om beurten de hiel naar de bil', 'j', 'Marcheren met de hiel naar de bil: Rustig ritme, knieën wijzen naar beneden', 2],
  ['Boksen op de tramp', 'Licht bouncen en stoten afwisselen', '', '', 1],
  ['Squat-bounce', 'Drie kleine bounces, dan een squat op het doek', 'k', 'Halve squat', 2],
  ['Wisselsprong', 'Lunge-houding, in de sprong van been wisselen', 'jk', 'Split-bounce zonder wissel: Eén voet voor, licht veren, na 20 s van been wisselen', 3],
  ['Tuck jump', 'Hoog springen en knieën naar de borst', 'jk', 'Diepe basis-bounce: Duw het doek ver naar beneden, voeten blijven op het doek', 3],
  ['Sprint op de tramp', 'Zo snel mogelijk lopen, kleine passen', 'j', 'Snel marcheren: Kleine, snelle stappen, armen werken mee', 3],
  ['Skiër', 'Voeten samen zijwaarts links en rechts springen', 'jk', 'Zijwaarts tikken met één voet: Tik om beurten ver opzij, standbeen licht gebogen', 2],
  ['Hielen tikken vooraan', 'Om beurten de hiel vooraan op het doek tikken', '', '', 1],
  ['Bounce met armen omhoog', 'Licht veren, duw om beurten een arm hoog', '', '', 1],
  ['Bounce met gewicht links en rechts', 'Verplaats je gewicht van je ene voet naar je andere', '', '', 1],
] as [string, string, string, string, number][]).map(([n, q, x, alt, int]) => ({ n, q, x, alt, int, tramp: true }));
const STRENGTH: Move[] = ([
  ['Squats naast de tramp', 'Voeten op schouderbreedte, borst omhoog', 'k', 'Halve squat'],
  ['Push-ups met handen op de rand', 'Handen op de stevige rand, lichaam in één lijn', 'sp', 'Push-ups tegen de muur'],
  ['Plank met handen op de rand', 'Lichaam in één lijn, buik aangespannen', 'sp', 'Onderarmplank op de grond'],
  ['Triceps dips op de rand', 'Ellebogen naar achter, schouders laag', 's', 'Triceps extension met elastiek'],
  ['Lunges naast de tramp', 'Om beurten achterwaarts uitstappen', 'k', 'Split squat met steun'],
  ['Glute bridge, voeten op de tramp', 'Heupen omhoog, billen aanspannen', '', ''],
  ['Mountain climbers, handen op de rand', 'Knieën om beurten naar de borst', 'sp', 'Knieën om beurten optrekken in plank op de knieën'],
] as [string, string, string, string][]).map(([n, q, x, alt]) => ({ n, q, x, alt, int: 2, tramp: false }));
/** The low-impact version of a jump (feet stay on the mat). */
const low = (m: Move): Move => (/j/.test(m.x) ? { ...m, n: m.alt.split(':')[0], q: m.alt.includes(':') ? m.alt.split(':')[1].trim() : m.alt, x: m.x.replace('j', ''), alt: '' } : m);

export function swissjump(o: ClassOptions & { type: JumpType }, seed: number): Session {
  const rand = rng(seed), L = lv(o.level), isLow = o.type === 'low';
  const asIs = (m: Move) => (isLow ? low(m) : m);
  // warm-up: easy bounces first
  const W = o.warmup * 60, warmup: Step[] = [];
  if (W > 0) {
    const easy = shuffle(JUMPS.filter((m) => m.int === 1 || ['Knieheffen', 'Joggen op de tramp', 'Jumping jacks'].includes(m.n)), rand)
      .sort((a, b) => (a.n === 'Basis-bounce' ? -1 : 0) - (b.n === 'Basis-bounce' ? -1 : 0) || a.int - b.int).map(asIs);
    const n = Math.max(1, Math.min(easy.length, Math.floor(W / 60))), each = Math.max(5, Math.floor(W / n / 5) * 5);
    easy.slice(0, n).forEach((m, i) => warmup.push({ name: m.n, cue: m.q, seconds: each + (i === 0 ? W - n * each : 0) }));
  }
  // combinations of 4 moves, 2 rounds each, a drink break between combinations
  const [w, r] = ([[30, 20], [40, 20], [45, 15]] as const)[L], rounds = 2;
  const comboSec = rounds * (4 * w + 3 * r) + (rounds - 1) * r;
  const pool = JUMPS.filter((m) => m.int <= L + 2), used = new Set<string>();
  let K = o.core * 60;
  const blocks: Block[] = [], strength = shuffle(STRENGTH, rand);   // one order for the whole class, so they come back as late as possible
  for (let c = 0; c < 8 && K >= comboSec + (blocks.length ? 60 : 0); c++) {
    if (blocks.length) K -= 60;
    // the first combination has no jumps to the limit
    const calm = (m: Move) => c > 0 || m.int < 3, jumps = shuffle(pool.filter((m) => !used.has(m.n) && calm(m)), rand).concat(shuffle(pool.filter(calm), rand));
    const moves: Move[] = [];
    for (let k = 0; k < 4; k++) {
      if (o.type === 'mix' && k % 2) { moves.push(strength[(c * 2 + (k - 1) / 2) % strength.length]); continue; }
      const m = jumps.find((x) => !moves.some((y) => y.n === asIs(x).n) && (!isLow || !/j/.test(x.x) || !!x.alt))!;
      moves.push(asIs(m)); used.add(m.n);
    }
    const items = moves.map((m): Item => ({ ...blank(), name: m.n, cue: m.q, dose: `${w} s`, easier: isLow ? '' : m.alt, slot: m.tramp ? 'jump' : 'strength' }));
    blocks.push({ form: 'circuit', goal: 'cardio', focus: 'full', rounds, count: 4, work: w, rest: r, items, seconds: comboSec, loose: false,
      title: `Combinatie ${String.fromCharCode(65 + c)}`, gap: 60, roundRest: r, how: `${rounds} rondes · ${w} s werken / ${r} s rust · op de muziek` });
    K -= comboSec;
  }
  if (K >= 30 || !blocks.length) {
    const fin = isLow ? low(JUMPS[1]) : JUMPS[11];
    blocks.push({ form: 'segments', goal: 'cardio', focus: 'full', rounds: 1, count: 1, work: 0, rest: 0, loose: false, title: 'Finisher', gap: 0, seconds: K, how: 'Tot de laatste seconde',
      items: [{ ...blank(), name: K >= 60 ? 'Vrij springen op de muziek' : fin.n, cue: K >= 60 ? 'Eigen bewegingen, hou het tempo hoog' : fin.q, dose: `${K} s`, est: K, slot: 'jump' }] });
  } else if (blocks.length) blocks[blocks.length - 1].seconds += K;
  // cool-down: bouncing out, then stretching
  const C = o.cooldown * 60, cooldown: Step[] = [];
  if (C > 0) {
    const b = Math.min(120, Math.max(60, Math.round((C * 0.3) / 60) * 60));
    const st = C - b >= 45 ? fill(['kuit', 'quad', 'ham', 'heup', 'kind', 'zij'], C - b, 45) : [];
    cooldown.push({ name: 'Rustig uitbouncen', cue: 'Steeds kleiner bouncen, diep ademen', seconds: C - sum(st) }, ...st);
  }
  const core = blocks.reduce((a, x) => a + x.seconds, 0) + Math.max(0, blocks.filter((x) => x.gap).length - (blocks[0]?.gap ? 1 : 0)) * 60;
  return {
    title: `Swiss Jump: ${JUMP_TYPES[o.type].n.toLowerCase()}`, kind: 'conditioning', warmup, blocks, cooldown, coreSeconds: core,
    seconds: sum(warmup) + core + sum(cooldown), materials: [{ key: 'tramp', count: o.people }], warnings: [],
    prep: ['1 minitrampoline per persoon, met minstens 1 m ruimte rondom', 'Stevige sportschoenen, drinkbus', 'Muziek: 125–140 BPM, bounce op de tel'],
  };
}

// ── Boxing (boxfit) ─────────────────────────────────────────────────────────────────────────────────────
// Rounds with the bell (2:00–3:00 work, 1:00 rest), on pads, a bag or shadow. Never against each other: no sparring,
// so a coach can give it without a boxing licence and nobody takes a punch. Punches: 1 jab, 2 cross, 3 hook (lead),
// 4 hook (rear), 5 uppercut (lead), 6 uppercut (rear).
export type BoxType = 'pads' | 'partner' | 'bag' | 'shadow';
export const BOX_TYPES: Record<BoxType, { n: string; d: string }> = {
  pads: { n: 'Pads with the coach', d: 'Personal: you hold the pads and call the combinations.' },
  partner: { n: 'Partner pads', d: 'In pairs: one punches, one holds the pads, swap every round.' },
  bag: { n: 'Bag circuit', d: 'Group: rounds on the bags with conditioning in between.' },
  shadow: { n: 'Shadowboxing & conditioning', d: 'No gear needed: technique in the air, footwork and conditioning.' },
};
const SHADOW: Drill[] = [
  { n: 'Voetenwerk in de stance', q: 'Kleine pasjes vooruit, achteruit en opzij, voeten nooit kruisen', hold: '', lv: 0 },
  { n: 'Schaduwboksen: 1-2 en bewegen', q: 'Stoten in de lucht, niet volledig strekken (sparen je ellebogen)', hold: '', lv: 0 },
  { n: 'Schaduwboksen met ontwijken', q: 'Stoot, ontwijk links of rechts, stoot terug', hold: '', lv: 1 },
  { n: 'Schaduwboksen: combinaties naar keuze', q: 'Twee tot vier stoten, dan bewegen; hou je handen hoog', hold: '', lv: 1 },
];
const COND: [string, string, string][] = [
  ['Burpees', 'Rustig landen, rug recht', 'Squat thrusts zonder sprong'], ['Sprawls', 'Benen snel naar achter, heupen laag, meteen terug in je stance', 'Rustige squat thrust'],
  ['Plank met schoudertikken', 'Heupen stil, voeten iets breder', 'Op de knieën'], ['Squat jumps', 'Zacht landen op de voorvoeten', 'Squats zonder sprong'],
  ['Mountain climbers', 'Knieën om beurten naar de borst, heupen laag', 'Langzaam stappen'], ['Romp draaien (Russian twists)', 'Rug lang, draai vanuit de borst', 'Voeten op de grond'],
  ['Push-ups', 'Lichaam in één lijn', 'Op de knieën of tegen een bank'], ['Springtouw of ter plaatse huppen', 'Licht op de voorvoeten', 'Marcheren'],
];

export function boxing(o: ClassOptions & { type: BoxType }, seed: number): Session {
  const rand = rng(seed), L = lv(o.level);
  const [work, rest] = ([[120, 60], [150, 60], [180, 60]] as const)[L];
  const gear = o.type !== 'shadow';
  // warm-up: rope (or hopping), arm circles, light shadowboxing
  const W = o.warmup * 60, warmup: Step[] = [];
  if (W > 0) {
    const base: Step[] = [
      { name: gear ? 'Springtouw' : 'Ter plaatse huppen', cue: 'Licht op de voorvoeten, rustig tempo opbouwen', seconds: 0 },
      { name: 'Armen en schouders losmaken', cue: 'Grote cirkels vooruit en achteruit, nek rustig draaien', seconds: 0 },
      { name: 'Stance en voetenwerk', cue: 'Linkervoet voor (rechtshandig), knieën licht gebogen, kleine pasjes', seconds: 0 },
      { name: 'Licht schaduwboksen', cue: 'Losse jabs en crosses, nog niet hard', seconds: 0 },
    ];
    const n = W >= 240 ? 4 : W >= 120 ? 2 : 1, each = Math.max(5, Math.floor(W / n / 5) * 5);
    base.slice(0, n).forEach((s, i) => warmup.push({ ...s, seconds: each + (i === 0 ? W - each * n : 0) }));
  }
  // the rounds: blocks of 3 rounds, conditioning between the blocks (not for pads with the coach: they rest)
  const pool = DRILLS.filter((d) => d.lv <= L);
  const drills = o.type === 'shadow' ? SHADOW.filter((d) => d.lv <= L).concat(pool) : pool;
  // the first rounds are the basic punches and footwork, then it gets more complex
  const mixed = shuffle(drills, rand), basic = mixed.filter((d) => d.lv === 0).slice(0, 3), order = [...basic, ...mixed.filter((d) => !basic.includes(d))];
  const condSec = o.type === 'pads' ? 0 : 4 * 30 + 3 * 15;
  let K = o.core * 60, r = 0;
  const blocks: Block[] = [], cond = shuffle(COND, rand);
  let done = 0;
  while (blocks.length < 8) {
    const first = blocks.length === 0;
    const per = work + rest;
    const fit = Math.min(3, Math.floor((K - (first ? 0 : condSec + 60)) / per));
    if (fit < 1) break;
    if (!first && condSec) {   // conditioning between two blocks of rounds
      const c = Array.from({ length: 4 }, (_, k) => cond[(done * 4 + k) % cond.length]); done++;   // other exercises every time
      blocks.push({ form: 'circuit', goal: 'cardio', focus: 'full', rounds: 1, count: 4, work: 30, rest: 15, loose: false, title: 'Conditie', gap: 60, seconds: condSec, roundRest: 0,
        how: '4 oefeningen · 30 s werken / 15 s rust', items: c.map(([n, q, e]) => ({ ...blank(), name: n, cue: q, easier: e, dose: '30 s', slot: 'strength' })) });
      K -= condSec + 60;
    }
    const items: Item[] = [];
    for (let k = 0; k < fit; k++) {
      const d = order[r % order.length];
      r++;
      const role = o.type === 'partner' ? ` · ${r % 2 ? 'A stoot, B houdt de pads' : 'B stoot, A houdt de pads'}` : o.type === 'bag' ? ' · op de bokszak' : o.type === 'pads' ? ' · op de pads van de coach' : ' · in de lucht';
      items.push({ ...blank(), name: `Ronde ${r}: ${d.n}`, cue: o.type === 'pads' || o.type === 'partner' ? `${d.q}. Pads: ${d.hold}` : d.q, dose: `${Math.floor(work / 60)}:${String(work % 60).padStart(2, '0')}${role}`, est: work, slot: 'seg', rpe: 7 + (d.n.startsWith('Power') ? 1 : 0) });
      items.push({ ...blank(), name: 'Rust', cue: 'Drinken, schouders los, ademen door de neus', dose: `${rest} s`, est: rest, slot: 'rest', rpe: 3 });
    }
    blocks.push({ form: 'segments', goal: 'cardio', focus: 'full', rounds: 1, count: items.length, work: 0, rest: 0, items, seconds: sum(items), loose: false,
      title: fit === 1 ? `Ronde ${r}` : `Rondes ${r - fit + 1}–${r}`, gap: 0, how: `${fit} ${fit === 1 ? 'ronde' : 'rondes'} · ${Math.floor(work / 60)}:${String(work % 60).padStart(2, '0')} werken / ${rest} s rust · op de bel` });
    K -= sum(items);
  }
  if (!blocks.length) {
    const t = Math.max(60, K);
    blocks.push({ form: 'segments', goal: 'cardio', focus: 'full', rounds: 1, count: 1, work: 0, rest: 0, loose: false, title: 'Ronde', gap: 0, seconds: t, how: '1 ronde',
      items: [{ ...blank(), name: 'Schaduwboksen: 1-2 en bewegen', cue: SHADOW[1].q, dose: `${t} s`, est: t, slot: 'seg' }] });
    K = 0;
  }
  if (K >= 30) {   // what is left: a finisher round
    blocks.push({ form: 'segments', goal: 'cardio', focus: 'full', rounds: 1, count: 1, work: 0, rest: 0, loose: false, title: 'Finisher', gap: 0, seconds: K, how: 'Tot de bel',
      items: [{ ...blank(), name: gear ? 'Rechte stoten aan één stuk (1-2)' : 'Snelle stoten in de lucht (1-2)', cue: 'Zo snel als je kan, handen blijven hoog', dose: `${K} s`, est: K, slot: 'seg', rpe: 9 }] });
  } else if (blocks.length) blocks[blocks.length - 1].seconds += K;
  // cool-down: easy shadowboxing, then stretching (chest, shoulders, hips, calves)
  const C = o.cooldown * 60, cooldown: Step[] = [];
  if (C > 0) {
    const easy = Math.min(120, Math.max(60, Math.round((C * 0.3) / 60) * 60));
    const st = C - easy >= 45 ? fill(['borst', 'zij', 'heup', 'kuit', 'ham', 'kind'], C - easy, 45) : [];
    cooldown.push({ name: 'Rustig uitbewegen', cue: 'Losse stoten en wandelen, hartslag laten zakken', seconds: C - sum(st) }, ...st);
  }
  const core = blocks.reduce((a, x) => a + x.seconds, 0) + blocks.filter((x) => x.gap).length * 60;
  const n = Math.max(1, o.people);
  const materials = o.type === 'shadow' ? [] : [
    { key: 'bokshand', count: n },
    ...(o.type === 'bag' ? [{ key: 'bokszak', count: Math.max(1, Math.ceil(n / 2)) }] : [{ key: 'pads', count: o.type === 'pads' ? 1 : Math.max(1, Math.ceil(n / 2)) }]),
    { key: 'touw', count: n },
  ];
  return {
    title: `Boxing: ${BOX_TYPES[o.type].n.toLowerCase()}`, kind: 'conditioning', warmup, blocks, cooldown, coreSeconds: core,
    seconds: sum(warmup) + core + sum(cooldown), materials, warnings: [],
    prep: [
      'Geen sparren: stoot alleen op pads, een bokszak of in de lucht, nooit op elkaar',
      ...(gear ? ['Bokshandschoenen (en liefst bandages) per persoon', o.type === 'bag' ? '1 bokszak per 2 personen: wisselen per ronde of samen aan één zak' : 'Pads (focus mitts): de houder draagt ze, de bokser draagt handschoenen'] : ['Geen materiaal nodig, wel ruimte om te bewegen (2 × 2 m per persoon)']),
      'Rondetimer of de timer van Trainbord: een bel bij elke wissel', 'Drinkbus en handdoek',
    ],
  };
}

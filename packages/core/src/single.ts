// One workout per sport, next to the programs of weeks: running, cycling, swimming, running with strength, a brick for triathlon
// and mobility. The result is a session of the generator, so the timer, saving and planning work as with every other workout.
// Warm-up, main part and cool-down together fill the chosen minutes; the repetitions come from the tables of the programs.
import { type Block, type GenData, type Item, type Level, type Mode, type Options, type Session, type Space, type Step, generate, rng } from './generator.ts';
import { type MobilityGoal, mobilityPlan } from './mobility-plan.ts';
import { type MadeItem, clamp, five, mss, text } from './plan-kit.ts';
import { type RunZone, type ZoneKey, guide, repPace, tenKFrom, zones } from './running.ts';
import { swimOnce } from './swimming-plan.ts';
import { BIKE_FEEL, BIKE_PCT, CLIMB, SHARP, STEADY, THRESH, UPHILL } from './triathlon.ts';

export type SoloKind = 'run1' | 'bike1' | 'swim1' | 'combo1' | 'brick' | 'mob1';
export type SoloOptions = {
  kind: SoloKind; type: string; minutes: number; level: Level; mode: Mode; people: number;
  tenK?: number | null; ftp?: number | null; inside?: boolean;                                                                   // running: seconds on 10 km; cycling: watts
  longest?: number; stroke?: 'crawl' | 'breast'; pool?: 25 | 50; board?: boolean; test?: { t400: number; t200: number } | null;   // swimming
  mats?: Record<string, number>; must?: string[]; space?: Space; injuries?: string; focus?: 'full' | 'lower' | 'upper';                           // with strength
};
type Info = { n: string; d: string; least?: number; most?: number; who?: Mode[] };   // least, most: the minutes it fits in
export const SOLO_TYPES: Record<SoloKind, Record<string, Info>> = {
  run1: {
    easy: { n: 'Easy run', d: 'One easy pace, you can keep talking.' }, long: { n: 'Long run', d: 'Longer and very easy, for your endurance.', least: 60 }, steady: { n: 'Steady blocks', d: 'Blocks of 3 to 10 minutes, a bit faster than easy.' },
    tempo: { n: 'Threshold', d: 'Hard but controlled, for a faster 5 or 10 km.' }, short: { n: 'Short intervals', d: 'Fast repeats of about a minute, or 400 m when you fill in your 10 km time.' },
    fartlek: { n: 'Fartlek', d: 'Faster and slower on feel, without a watch.' }, hills: { n: 'Hills', d: 'Short climbs, with an easy jog back down.' }, walk: { n: 'Run-walk', d: 'Running and walking in turns, for who is just starting.', most: 45 },
    relay: { n: 'Relay in pairs', d: 'One runs fast, the other recovers. Good when the levels differ.', who: ['duo', 'group'] },
  },
  bike1: {
    easy: { n: 'Endurance ride', d: 'One easy pace, you can keep talking.' }, steady: { n: 'Steady blocks', d: 'Longer blocks just below the threshold.' }, hard: { n: 'Threshold', d: 'Hard blocks you can only just keep up.' },
    sharp: { n: 'Short and very hard', d: 'Blocks of 2 to 4 minutes with as much rest.', least: 45 }, climb: { n: 'Climbing', d: 'Repeats uphill, or with a heavy gear on the flat.' }, recovery: { n: 'Recovery ride', d: 'Very easy, to loosen your legs.', most: 60 },
    line: { n: 'Taking turns in front', d: 'Riding close behind each other, everybody takes a short turn in the wind.', least: 45, who: ['duo', 'group'] },
  },
  swim1: { drill: { n: 'Technique', d: 'Drills and easy lengths, to swim more smoothly.' }, long: { n: 'Endurance', d: 'As far as you can now without stopping, then repeats.' }, fast: { n: 'Speed', d: 'Fast repeats with rest, all equally fast.' } },
  combo1: {
    swap: { n: 'One runs, one lifts', d: 'Half of you runs while the other half does strength, then you change.', who: ['duo', 'group'] },
    mix: { n: 'In turns', d: 'Every round a run and two strength exercises.' }, lift: { n: 'Strength first, then running', d: 'Heavy sets with fresh legs, then an easy run.', least: 45 }, run: { n: 'Running first, then strength', d: 'Threshold blocks first, then strength.', least: 60 },
  },
  brick: {
    bikerun: { n: 'Cycling and running', d: 'Straight from the bike into your running shoes.' }, mini: { n: 'Short bricks', d: 'Several times a short ride and a short run, to practise changing.' }, swimbike: { n: 'Swimming and cycling', d: 'From the water onto the bike.', least: 60 },
  },
  mob1: {
    all: { n: 'Whole body', d: 'A bit of everything, to stay supple.' }, hips: { n: 'Hips', d: 'Deeper squats and looser hips.' }, ankles: { n: 'Ankles and calves', d: 'Bend deeper in your ankle, for squatting, running and jumping.' }, shoulders: { n: 'Shoulders and upper back', d: 'Raise your arms more easily and stand up straighter.' },
    hamstrings: { n: 'Back of the legs', d: 'Towards touching your toes.' }, split: { n: 'Towards the split', d: 'Hips, groin and hamstrings, step by step.' }, desk: { n: 'Loose after sitting', d: 'Neck, chest and hips, for people who sit a lot.' },
  },
};
export const SOLO_MINUTES: Record<SoloKind, number[]> = { run1: [30, 45, 60, 75, 90], bike1: [30, 45, 60, 90, 120], swim1: [30, 45, 60], combo1: [30, 45, 60, 75], brick: [45, 60, 75, 90, 120], mob1: [10, 15, 20, 30, 45] };
/** The kinds of workout that fit in the chosen time. */
export const soloFits = (k: SoloKind, t: string, minutes: number, mode: Mode = 'pt') => (SOLO_TYPES[k][t]?.who ?? [mode]).includes(mode) && minutes >= (SOLO_TYPES[k][t]?.least ?? 0) && minutes <= (SOLO_TYPES[k][t]?.most ?? 999);

const LV: Record<Level, 0 | 1 | 2> = { beginner: 0, gemengd: 1, gevorderd: 2 };
const part = (name: string, seconds: number, x: Partial<Item> = {}): Item => ({ name, cue: '', easier: '', harder: '', dose: '', reps: null, perSide: false, cal: false, slot: 'seg', use: [], est: Math.round(seconds), ...x });
const rounds = (name: string, n: number, work: number, rest: number, easy: string, x: Partial<Item> = {}): Item => part(name, n * work + (n - 1) * rest, { times: { n, work: Math.round(work), rest, easy }, ...x });
const sum = (l: { est?: number; seconds?: number }[]) => l.reduce((a, x) => a + (x.est ?? x.seconds ?? 0), 0);
const block = (title: string, items: Item[], how = '', x: Partial<Block> = {}): Block => ({ form: 'segments', goal: 'cardio', focus: 'full', rounds: 1, count: items.length, work: 0, rest: 0, items, seconds: sum(items), how, loose: false, title, gap: 0, ...x });
const STRETCH: Record<string, [name: string, cue: string]> = {
  kuit: ['Kuitstretch', 'Hiel aan de grond, achterste been gestrekt'], quad: ['Quadricepsstretch', 'Hiel naar de bil, knieën naast elkaar'], ham: ['Hamstringstretch', 'Op de rug, gestrekt been omhoog'],
  heup: ['Heupbuigerstretch', 'Diepe lunge, heup naar voren duwen'], bil: ['Bilstretch', 'Op de rug, enkel op de andere knie'], borst: ['Borst- en schouderstretch', 'Armen openen, borst omhoog'],
};
/** Short stretches at the end: one a minute, half on each side. */
const loose = (keys: string[], n: number): Step[] => keys.slice(0, n).map((k) => ({ name: STRETCH[k][0], cue: STRETCH[k][1], seconds: 60, dose: '30 s per kant' }));
/** A table row that fits: close to the most there is room for, another one each time. */
function fits(list: [number, number][], rest: (m: number) => number, room: number, hard: number, rand: () => number): [number, number] | null {
  const ok = list.filter(([k, m]) => k * m + (k - 1) * rest(m) <= room && k * m <= hard), top = Math.max(0, ...ok.map(([k, m]) => k * m)), near = ok.filter(([k, m]) => k * m >= top * 0.8);
  return near.length ? near[Math.floor(rand() * near.length)] : null;
}
/** How to keep two people or a group together. */
type Tip = Partial<Record<SoloKind, (o: SoloOptions) => string>>;
const DUO_TIP: Tip = {
  run1: () => 'Verschil in niveau? De snelste loopt in de rust terug naar de andere', bike1: () => 'Verschil in niveau? De sterkste rijdt vooraan, de andere blijft in het wiel',
  swim1: () => 'Vertrek 10 s na elkaar in dezelfde baan, de snelste eerst', mob1: () => 'Kijk naar elkaar: rug lang en rustig ademen',
};
const GROUP_TIP: Tip = {
  run1: () => 'Maak 2 of 3 niveaugroepen. Wie sneller is, keert om en sluit achteraan weer aan', bike1: (o) => (o.inside ? 'Iedereen kiest zijn eigen weerstand, het tempo volgt de coach' : 'Rijd per twee naast elkaar en roep gevaren door naar achter'),
  swim1: (o) => { const lanes = Math.max(1, Math.ceil(o.people / 5)); return `Verdeel de groep over ${lanes} ${lanes === 1 ? 'baan' : 'banen'} volgens snelheid en vertrek 10 s na elkaar`; },
  brick: () => 'Zet de fietsen vooraf klaar met genoeg plaats ertussen', mob1: () => 'Zet de matjes in een halve cirkel, zodat iedereen je ziet',
};
const finish = (o: SoloOptions, title: string, kind: Session['kind'], warmup: Step[], blocks: Block[], cooldown: Step[], prep: string[], materials: Session['materials'] = [], warnings: string[] = []): Session => {
  const core = blocks.reduce((a, b) => a + b.seconds + (b.gap ?? 0), 0);
  const together = o.mode === 'group' ? GROUP_TIP[o.kind] : o.mode === 'duo' ? DUO_TIP[o.kind] : undefined;
  return { title, kind, warmup, blocks, cooldown, coreSeconds: core, seconds: sum(warmup) + core + sum(cooldown), materials, warnings, prep: together ? [together(o), ...prep] : prep };
};

// ── running ──
const STEADY_RUN: [number, number][] = [[3, 3], [4, 3], [3, 4], [5, 3], [3, 5], [4, 4], [4, 5], [3, 7], [5, 5], [4, 6], [3, 8], [4, 8], [3, 10]], TEMPO_RUN: [number, number][] = [[3, 3], [4, 3], [3, 4], [3, 5], [4, 4], [4, 5], [3, 6], [5, 4], [3, 8], [4, 6], [5, 5], [4, 7], [3, 10]];
const SHORT_RUN: [number, number][] = [[6, 1], [8, 1], [10, 1], [12, 1], [15, 1], [5, 2], [6, 2], [8, 2]], FARTLEK: [number, number][] = [[5, 1], [6, 1], [8, 1], [5, 2], [6, 2], [8, 2], [6, 3], [7, 3]], WALK: [run: number, walk: number][] = [[1, 1], [2, 1], [3, 1]];
const HARD_RUN = [14, 24, 36];   // minutes hard at most, by level (choice)
type Runs = { items: Item[]; name: string };
const runZones = (o: SoloOptions) => Object.fromEntries(zones({ race: o.tenK ? { m: 10000, s: o.tenK } : null, hrRest: null, hrMax: null }).map((z) => [z.k, z])) as Record<ZoneKey, RunZone>;
/** The hard part of a run that fits in `room` minutes. */
function hardRun(o: SoloOptions, type: string, room: number, rand: () => number): Runs | null {
  const Z = runZones(o), most = HARD_RUN[LV[o.level]], half = (m: number) => (m <= 3 ? 2 : 3);
  if (type === 'short' && o.tenK) {
    const pace = repPace(tenKFrom({ m: 10000, s: o.tenK }), 400), work = five(pace * 0.4), jog = 90, k = Math.min([8, 12, 16][LV[o.level]], Math.floor((room * 60 + jog) / (work + jog)), Math.floor((most * 60) / work));
    if (k < 4) return null;
    return { name: `${k}× 400 m`, items: [rounds(`${k}× 400 m, ${jog} s joggen`, k, work, jog, 'Rustig joggen', { open: true, meters: k * 400, pace, rpe: 9, cue: `${mss(pace * 0.4)} per herhaling. Alle herhalingen even snel.` })] };
  }
  const [list, rest, word, back, rpe, note] = ({
    steady: [STEADY_RUN, half, 'intensieve duur', 'joggen', 6, guide(Z.int)], tempo: [TEMPO_RUN, half, 'op drempeltempo', 'joggen', 8, guide(Z.tempo)], short: [SHORT_RUN, (m: number) => m, 'snel', 'joggen', 9, 'Snel maar gecontroleerd: de laatste even snel als de eerste.'],
    fartlek: [FARTLEK, (m: number) => Math.min(2, m), 'sneller op gevoel', 'joggen', 7, 'Vaartspel: versnel op gevoel of waar het parcours het vraagt.'], hills: [UPHILL, (m: number) => m, 'bergop', 'rustig terug', 8, text(guide(Z.tempo, false), 'Loop bergop met korte passen. Geen helling in de buurt? Neem een brug of de loopband.')],
  } as Record<string, [[number, number][], (m: number) => number, string, string, number, string]>)[type];
  const p = fits(list, rest, room, most, rand); if (!p) return null;
  const [k, m] = p;
  return { name: `${k}× ${m} min`, items: [rounds(`${k}× ${m} min ${word}, ${rest(m)} min ${back}`, k, m * 60, rest(m) * 60, back === 'joggen' ? 'Rustig joggen' : 'Rustig terug naar beneden', { rpe, cue: note })] };
}
function run(o: SoloOptions, rand: () => number): Session {
  const T = o.minutes, Z = runZones(o), stretch = loose(['kuit', 'quad', 'ham', 'heup'], T >= 45 ? 4 : 3), S = stretch.length, prep = ['Loopschoenen en kledij voor het weer', T > 75 ? 'Neem drinken mee' : 'Drink vooraf een glas water'];
  if (o.type === 'walk') {
    const W = 5, C = 3, [r, w] = WALK[Math.min(LV[o.level] + (rand() < 0.5 && o.level === 'gemengd' ? 1 : 0), 2)], k = Math.max(3, Math.floor((T - S - W - C + w) / (r + w))), left = T - S - W - (k * r + (k - 1) * w);
    return finish(o, `Run-walk: ${k * r} min lopen`, 'run', [{ name: 'Stevig wandelen', cue: 'Steeds iets vlotter, armen los', seconds: W * 60 }],
      [block('Lopen en wandelen', [rounds(`${k}× ${r} min lopen, ${w} min wandelen`, k, r * 60, w * 60, 'Wandelen', { rpe: 4, cue: 'Loop heel rustig: je moet kunnen blijven praten.' }), part(`${left} min wandelen`, left * 60, { rpe: 2, cue: 'Hartslag laten zakken' })])], stretch, prep);
  }
  if (o.type === 'easy' || o.type === 'long') {
    const m = T - S, fast = o.type === 'easy' && o.level !== 'beginner' && T >= 45, main = fast ? m - 10 : m, z = o.type === 'long' ? Z.lsd : Z.ext;
    const what = o.type === 'long' ? 'lange duurloop' : 'rustig lopen', items = [part(`${main} min ${what}`, main * 60, { rpe: o.type === 'long' ? 3 : 4, cue: text(o.type === 'long' ? guide(z) : guide(Z.lsd), 'Begin de eerste 5 min extra rustig.', m > 75 && 'Neem drinken mee.') })];
    if (fast) items.push(rounds('5× 20 s versnellingen, 60 s rustig', 5, 20, 60, 'Rustig joggen', { rpe: 7, cue: 'Snel maar ontspannen, geen sprint.' }), part('Uitlopen 4 min', 260, { rpe: 3, cue: 'Heel rustig.' }));
    return finish(o, o.type === 'long' ? `Lange duurloop: ${m} min` : `Duurloop: ${m} min${fast ? ' + versnellingen' : ''}`, 'run', [], [block(o.type === 'long' ? 'Lange duurloop' : 'Duurloop', items)], stretch, prep);
  }
  if (o.type === 'relay') {
    const W = Math.max(8, Math.round(T * 0.2)), C = Math.max(4, Math.round(T * 0.1)), m = 1, sets = T >= 60 ? 3 : 2, room = T - S - W - C - (sets - 1) * 2, k = clamp(Math.floor(room / sets / (2 * m)), 3, 8), left = (T - S) * 60 - sets * k * 2 * m * 60 - (sets - 1) * 120, warm = Math.min(900, Math.round((left * 0.6) / 60) * 60);
    const items = Array.from({ length: sets }, (_, i) => [rounds(`Reeks ${i + 1}: ${k}× ${m} min snel, dan je partner`, k * 2, m * 60, 0, 'Wissel', { rpe: 8, times: { n: k * 2, work: m * 60, rest: 0 }, cue: 'Geef een high five bij de wissel. Wie rust, wandelt of jogt heel rustig.' }), ...(i < sets - 1 ? [part('Samen rustig joggen', 120, { slot: 'rest', rpe: 3 })] : [])]).flat();
    return finish(o, `Aflossing: ${sets}× ${k} beurten elk`, 'run', [{ name: 'Rustig inlopen', cue: guide(Z.lsd), seconds: warm }], [block('Aflossing per twee', items, 'De ene loopt snel, de andere herstelt. Kies een rondje van ongeveer 200 m of loop heen en weer. Oneven? Maak één groepje van 3'), block('Uitlopen', [part('Rustig uitlopen', left - warm, { rpe: 3, cue: guide(Z.lsd, false) })])], stretch, prep);
  }
  const drill = T >= 45 ? 3 : 0, least = Math.max(8, Math.round(T * 0.17)), cool = Math.max(4, Math.round(T * 0.1)), h = hardRun(o, o.type, T - S - drill - least - cool, rand);
  if (!h) return run({ ...o, type: 'easy' }, rand);
  const left = T * 60 - (S + drill) * 60 - sum(h.items), warm = Math.min(1200, Math.max(least * 60, Math.round((left * 0.6) / 60) * 60)), down = left - warm;
  const word = { steady: 'Intensieve duurloop', tempo: 'Tempo-interval', short: 'Intervallen', fartlek: 'Fartlek', hills: 'Heuvels' }[o.type] ?? 'Lopen';
  return finish(o, `${word}: ${h.name}`, 'run', [{ name: 'Rustig inlopen', cue: guide(Z.lsd), seconds: warm }, ...(drill ? [{ name: 'Loopscholing', cue: 'Knieheffen, hielen naar de billen en huppelen, telkens 20 m. Daarna 3 versnellingen.', seconds: drill * 60 }] : [])],
    [block('Kern', [...h.items, part(down > 900 ? 'Rustig doorlopen' : 'Rustig uitlopen', down, { rpe: 3, cue: guide(Z.lsd, false) })])], stretch, prep);
}

// ── cycling ──
const feel = (o: SoloOptions, k: string) => { const p = BIKE_PCT[k]; return text(o.ftp && `Vermogen ${five((o.ftp * p[0]) / 100)}–${five((o.ftp * p[1]) / 100)} watt.`, BIKE_FEEL[k]); };
const HARD_BIKE = [18, 32, 50];
function hardRide(o: SoloOptions, type: string, room: number, rand: () => number): Runs | null {
  const rest = (m: number) => (type === 'climb' ? Math.max(3, Math.round(m * 0.6)) : type === 'sharp' ? m : Math.max(2, Math.round(m / 3))), word = { steady: 'stevig', hard: 'hard', sharp: 'heel hard', climb: 'bergop' }[type] ?? 'stevig';
  const p = fits(type === 'climb' ? CLIMB : type === 'steady' ? STEADY : type === 'sharp' ? SHARP : THRESH, rest, room, type === 'sharp' ? [9, 16, 24][LV[o.level]] : HARD_BIKE[LV[o.level]], rand); if (!p) return null;
  const [k, m] = p;
  return { name: `${k}× ${m} min ${word}`, items: [rounds(`${k}× ${m} min ${word}, ${rest(m)} min rustig${type === 'climb' ? ' terug' : ''}`, k, m * 60, rest(m) * 60, type === 'climb' ? 'Rustig terug naar beneden' : 'Rustig trappen', { rpe: { steady: 7, hard: 8, sharp: 9, climb: 8 }[type] ?? 7,
    cue: text(feel(o, type === 'climb' ? 'hard' : type), type === 'climb' && 'Blijf zitten en trap rond. Geen helling in de buurt? Neem een zware versnelling, 60 tot 70 toeren per minuut.') })] };
}
const bikePrep = (o: SoloOptions) => (o.inside ? ['Zet een ventilator klaar en drink genoeg', 'Handdoek op het stuur'] : ['Draag een helm en neem je licht mee', 'Drinkbus, reserveband en pomp']);
function ride(o: SoloOptions, rand: () => number): Session {
  const T = o.minutes, stretch = o.type === 'recovery' ? [] : loose(['quad', 'heup', 'ham', 'bil'], T >= 45 ? 4 : 2), S = stretch.length;
  if (o.type === 'easy' || o.type === 'recovery') {
    const m = T - S, rec = o.type === 'recovery';
    return finish(o, `${rec ? 'Herstelrit' : 'Fietsen'}: ${m} min`, 'conditioning', [], [block(rec ? 'Herstelrit' : 'Duurrit', [part(`${m} min ${rec ? 'herstelrit' : 'rustig fietsen'}`, m * 60, { rpe: rec ? 2 : 4, cue: text(rec ? 'Heel licht trappen, je benen voelen achteraf losser.' : feel(o, 'easy'), m > 90 && 'Eet en drink elk half uur.') })])], stretch, bikePrep(o));
  }
  if (o.type === 'line') {
    const W = Math.max(10, Math.round(T * 0.25)), C = Math.max(6, Math.round(T * 0.15)), m = [1, 1, 2][LV[o.level]], n = o.inside ? 2 : Math.min(8, Math.max(2, o.people)), turns = Math.max(4, Math.floor((T - S - W - C) / m)), left = (T - S) * 60 - turns * m * 60, warm = Math.round((left * 0.6) / 60) * 60;
    return finish(o, `Fietsen: kop over kop, beurten van ${m} min`, 'conditioning', [{ name: 'Rustig infietsen', cue: text(feel(o, 'easy'), 'Oefen het rijden in elkaars wiel.'), seconds: warm }],
      [block('Kop over kop', [rounds(`${turns} beurten van ${m} min op kop`, turns, m * 60, 0, 'Wissel', { rpe: 7, times: { n: turns, work: m * 60, rest: 0 }, cue: text('Op kop stevig, in het wiel rustiger.', 'Na je beurt schuif je opzij, laat je je zakken en sluit je achteraan aan.') }), part('Rustig uitfietsen', left - warm, { rpe: 3, cue: BIKE_FEEL.easy })], n > 2 ? `Rijd in één lijn, in groepjes van hoogstens 8` : 'Hou ongeveer een wiellengte afstand')], stretch, bikePrep(o));
  }
  const least = Math.max(8, Math.round(T * 0.18)), cool = Math.max(5, Math.round(T * 0.1)), h = hardRide(o, o.type, T - S - least - cool, rand);
  if (!h) return ride({ ...o, type: 'easy' }, rand);
  const left = T * 60 - S * 60 - sum(h.items), warm = Math.min(1500, Math.max(least * 60, Math.round((left * 0.6) / 60) * 60)), down = left - warm;
  return finish(o, `Fietsen: ${h.name}`, 'conditioning', [{ name: 'Rustig infietsen', cue: text(feel(o, 'easy'), 'Rustig opbouwen, 3× 30 s sneller.'), seconds: warm }], [block('Kern', [...h.items, part(down > 900 ? 'Rustig doorfietsen' : 'Rustig uitfietsen', down, { rpe: 3, cue: BIKE_FEEL.easy })])], stretch, bikePrep(o));
}

// ── swimming ──
const swimItems = (l: MadeItem[], per: number): Item[] => l.map((x) => part(x.exercise_name, ((x.distance_m ?? 0) * per) / 100 + (x.rest_s ?? 0) * Math.max(0, (x.sets ?? 1) - 1), { slot: 'swim', dose: x.rest_s ? `${x.rest_s} s rust` : '', cue: x.notes, meters: x.distance_m ?? undefined }));
function swimBlock(o: SoloOptions, minutes: number, rand: () => number, title = 'In het water'): { b: Block; name: string } {
  const longest = o.longest ?? 200, turn = Math.floor(rand() * 6), make = (extra: number) => swimOnce({ goal: 'health', weeks: 8, days: [1], minutes: minutes + extra, longest, stroke: o.stroke ?? 'crawl', pool: o.pool ?? 25, board: o.board ?? true, test: o.test }, o.type === 'swimbike' ? 'long' : (o.type as 'long'), turn), lap = o.pool ?? 25;
  // the one that comes closest to the time there is
  const off = (x: ReturnType<typeof make>) => Math.abs(sum(swimItems(x.s.items, x.per)) - minutes * 60), { s, per } = [5, 7, 9, 11, 3].map(make).reduce((a, x) => (off(x) < off(a) ? x : a)), items = swimItems(s.items, per);
  return { name: s.title, b: { ...block(title, items, `Samen ${s.amount} m, dat zijn ${Math.ceil(s.amount / lap)} banen van ${lap} m`), form: 'fortime' } };
}
const SAFE = 'Zwem waar een redder is en zwem nooit alleen in open water';
function swim(o: SoloOptions, rand: () => number): Session {
  const { b, name } = swimBlock(o, o.minutes, rand);
  return finish(o, name, 'conditioning', [], [b], [], [SAFE, text('Zwembril', o.board && 'en een plankje')]);
}

// ── ride and run, swim and ride ──
function brick(o: SoloOptions, rand: () => number): Session {
  const T = o.minutes, Z = runZones(o), stretch = loose(['quad', 'kuit', 'heup', 'ham'], T >= 60 ? 4 : 3), S = stretch.length, L = LV[o.level], prep = ['Leg je loopschoenen vooraf klaar', ...bikePrep(o)];
  const change = (s: number, cue: string) => part('Wissel', s, { slot: 'rest', rpe: 2, cue });
  if (o.type === 'mini') {
    const k = T >= 90 ? 4 : T >= 60 ? 3 : 2, W = Math.max(5, Math.round(T * 0.12)), each = Math.floor((T - S - W - 4 - k * 2) / k), r = Math.max(3, Math.round(each * 0.32)), b = each - r, left = (T - S - W - k * 2 - k * each) * 60;
    const items = Array.from({ length: k }, (_, i) => [part(`${b} min fietsen, ronde ${i + 1}`, b * 60, { rpe: 6 + Math.min(1, i), cue: feel(o, 'steady') }), change(60, 'Helm af, schoenen aan. Snel maar rustig.'), part(`${r} min lopen, ronde ${i + 1}`, r * 60, { rpe: 6 + Math.min(1, i), cue: text(guide(Z.ext), i === 0 && 'Je benen voelen eerst zwaar, dat went.') }), ...(i < k - 1 ? [change(60, 'Schoenen uit, helm op en vast voor je je fiets neemt.')] : [])]).flat();
    return finish(o, `Koppeltraining: ${k}× fietsen en lopen`, 'conditioning', [{ name: 'Rustig infietsen', cue: feel(o, 'easy'), seconds: W * 60 }], [block('Fietsen en lopen', items), block('Uitlopen', [part('Rustig uitlopen', left + 60, { rpe: 3, cue: 'Hartslag laten zakken' })])], stretch, prep);
  }
  if (o.type === 'swimbike') {
    const { b } = swimBlock(o, Math.round(T * 0.4), rand, 'Zwemmen'), m = Math.max(15, Math.round((T * 60 - b.seconds) / 60) - S - 5), fast = L ? five(m * 0.35) : 0;
    const bike = [part(`${m - fast} min fietsen`, (m - fast) * 60, { rpe: 4, cue: text(feel(o, 'easy'), 'Begin licht: je bloed moet van je armen naar je benen.') }), ...(fast ? [part(`${fast} min stevig fietsen`, fast * 60, { rpe: 7, cue: feel(o, 'steady') })] : [])];
    return finish(o, 'Koppeltraining: zwemmen en fietsen', 'conditioning', [], [b, block('Wissel', [change(300, 'Afdrogen, helm op en vast voor je je fiets neemt.')]), block('Fietsen', bike)], stretch, [SAFE, 'Leg je helm, schoenen en een handdoek klaar bij je fiets', ...bikePrep(o)]);
  }
  const legs = clamp(five(T * [0.2, 0.25, 0.28][L]), 10, 40), all = T - S - 2 - legs, fast = L ? five(all * [0, 0.3, 0.4][L]) : 0;
  const items = [part(`${all - fast} min fietsen`, (all - fast) * 60, { rpe: 4, cue: text(feel(o, 'easy'), all > 90 && 'Eet en drink elk half uur.') }), ...(fast ? [part(`${fast} min stevig fietsen`, fast * 60, { rpe: 7, cue: feel(o, 'steady') })] : [])];
  return finish(o, `Koppeltraining: ${all} min fietsen, ${legs} min lopen`, 'conditioning', [], [block('Fietsen', items), block('Wissel', [change(120, 'Helm af, schoenen aan. Snel maar rustig.')]), block('Lopen', [part(`Meteen ${legs} min lopen`, legs * 60, { rpe: 6, cue: text(guide(Z.lsd), 'Je benen voelen eerst zwaar, dat went.') })])], stretch, prep);
}

// ── running with strength ──
function combo(o: SoloOptions, data: GenData, seed: number, rand: () => number): Session {
  const T = o.minutes, L = LV[o.level], C = T >= 60 ? 5 : 4, Z = runZones(o), focus = o.focus ?? 'full';
  const base = (warmup: number, core: number, form: 'klassikaal' | 'amrap', count: number, sets: number): Options => ({ mode: o.mode, people: o.people, warmup, core, cooldown: C, space: o.space ?? 'fitness', level: o.level, mats: o.mats ?? {}, must: o.must, injuries: o.injuries ?? '', blocks: [{ form, goal: form === 'klassikaal' ? 'kracht' : 'uithouding', focus, rounds: form === 'klassikaal' ? sets : core, count }] });
  if (o.type === 'mix') {
    const W = Math.max(6, Math.round(T * 0.15)), r = [2, 3, 4][L] + (T >= 60 ? 1 : 0), each = r * 60 + 150, room = (T - W - C) * 60, k = Math.max(2, Math.floor(room / each)), s = generate(base(W, 20, 'amrap', 6, 1), data, seed), moves = s.blocks[0].items;
    const extra = Math.floor((room - k * each) / k), pairs = Math.max(1, Math.floor(moves.length / 2));
    const items = Array.from({ length: k }, (_, i) => [
      part(`${r} min lopen`, r * 60, { slot: 'hx:run', round: i + 1, cue: i ? 'Vlot tempo, je kan nog korte zinnen zeggen.' : text(guide(Z.ext), 'Binnen? Neem de loopband.') }),
      ...moves.slice((i % pairs) * 2, (i % pairs) * 2 + 2).map((m) => ({ ...m, round: i + 1, est: 60 + Math.floor(extra / 2) })), part('Rustig wandelen', 30, { slot: 'hx:run', round: i + 1, cue: 'Drink een slok en zet het volgende klaar' })]).flat();
    return { ...finish(o, `Lopen en kracht: ${k} rondes`, 'hybrid', s.warmup, [{ ...block('Om en om', items, `${k} rondes: ${r} min lopen + 2 oefeningen`), form: 'fortime', rounds: k }], s.cooldown, ['Zet het materiaal klaar waar je start en stopt met lopen'], s.materials) };
  }
  if (o.type === 'swap') {
    const W = Math.max(6, Math.round(T * 0.15)), room = T - W - C, turns = (x: number) => Math.max(1, Math.floor(room / (2 * x + 1))), r = [0, 1, -1].map((d) => [3, 4, 5][L] + d).reduce((a, x) => (room - turns(x) * (2 * x + 1) < room - turns(a) * (2 * a + 1) - 1 ? x : a)), k = turns(r), s = generate({ ...base(W, 20, 'amrap', 6, 1), people: Math.max(1, Math.ceil(o.people / 2)) }, data, seed), moves = s.blocks[0].items, half = Math.max(1, Math.ceil(moves.length / 2)), spare = room * 60 - k * (2 * r + 1) * 60, change = 30 + Math.floor(spare / (2 * k));
    const items = Array.from({ length: k }, (_, i) => { const l = moves.slice((i % 2) * half, (i % 2) * half + half), list = (l.length ? l : moves).map((m) => m.name).join(' · '); return [part(`Ronde ${i + 1}: A loopt, B doet kracht`, r * 60, { rpe: 7, cue: list }), part('Wissel', change, { slot: 'rest', rpe: 2 }), part(`Ronde ${i + 1}: B loopt, A doet kracht`, r * 60, { rpe: 7, cue: list }), part('Wissel', change, { slot: 'rest', rpe: 2 })]; }).flat();
    return finish(o, `Lopen en kracht: ${k}× wisselen`, 'hybrid', s.warmup, [{ ...s.blocks[0], title: 'De krachtoefeningen', gap: 0, seconds: 0, form: 'fortime', list: true, how: 'Dit zijn de oefeningen voor wie kracht doet', items: moves.map((m) => ({ ...m, reps: [8, 10, 12][L], dose: `${[8, 10, 12][L]}${m.perSide ? ' per kant' : ''}`, est: 0 })) }, block('Wisselen', items, `Verdeel jullie in A en B · om de ${r} min wisselen · kracht: telkens ${[8, 10, 12][L]} herhalingen per oefening, zoveel rondes als lukt`)], s.cooldown, ['Kies een loopronde van 200 tot 400 m die terugkomt bij het materiaal'], s.materials);
  }
  const first = o.type === 'run', runs = first ? hardRun(o, 'tempo', Math.round(T * 0.33), rand) : null, W = first ? 0 : Math.max(8, Math.round(T * 0.15)), jog = first ? Math.max(8, Math.round(T * 0.15)) : 0;
  const lift = Math.round(first ? T - C - jog - (runs ? sum(runs.items) / 60 : 10) - 5 : (T - W - C) * 0.58), sets = lift < 14 ? 2 : 3;
  // as many exercises as fit in the minutes for strength
  let s = generate(base(W, lift, 'klassikaal', 6, sets), data, seed);
  for (let n = 5; n >= 2 && s.blocks[0].seconds > lift * 60 + 30; n--) s = generate(base(W, lift, 'klassikaal', n, sets), data, seed);
  const strength = { ...s.blocks[0], title: 'Kracht', gap: 0 }, warn = s.warnings.filter((w) => !/^De kern/.test(w)), left = T * 60 - sum(s.cooldown) - strength.seconds;
  if (first) {
    const main = runs?.items ?? [part('10 min rustig lopen', 600, { rpe: 4, cue: guide(Z.ext) })], ease = Math.max(120, left - jog * 60 - sum(main));
    return finish(o, 'Lopen, dan kracht', 'hybrid', [{ name: 'Rustig inlopen', cue: guide(Z.lsd), seconds: jog * 60 }], [block('Lopen', [...main, part('Uitwandelen en klaarzetten', ease, { slot: 'rest', rpe: 2, cue: 'Hartslag laten zakken, drink iets' })]), strength], s.cooldown, ['Loopschoenen aan, materiaal voor kracht klaar'], s.materials, warn);
  }
  const m = Math.max(5, Math.floor((left - sum(s.warmup)) / 60) - 2);
  return finish(o, `Kracht, dan ${m} min lopen`, 'hybrid', s.warmup, [strength, block('Lopen', [part('Drinken en schoenen wisselen', left - sum(s.warmup) - m * 60, { slot: 'rest', rpe: 1 }), part(`${m} min rustig lopen`, m * 60, { rpe: 4, cue: text(guide(Z.lsd), 'Begin traag: je benen zijn al moe.') })])], s.cooldown, ['Loopschoenen klaar, buiten of op de loopband'], s.materials, warn);
}

// ── mobility ──
function mobility(o: SoloOptions, rand: () => number): Session {
  const L = LV[o.level], week = [2, 4, 7][Math.min(L, Math.floor(rand() * (L + 1)))], day = Math.floor(rand() * 6) + 1, long = o.minutes > 30;
  const plan = mobilityPlan({ goal: o.type as MobilityGoal, level: (L + 1) as 1 | 2 | 3, weeks: 8, days: [1, 2, 3, 4, 5, 6, 7], minutes: o.minutes + (o.minutes >= 15 ? 2 : 0) }).weeks[week - 1].sessions[day];
  const items = plan.items.map((x, i, l): Item => {
    if (i === 0 || i === l.length - 1) return part(x.exercise_name, x.duration_s ?? 60, { cue: x.notes });
    const side = /^Per kant/.test(x.notes), work = x.duration_s ?? 30, n = (x.sets ?? 1) * (side ? 2 : 1), rest = n > 1 ? 5 : 0, hold = x.duration_s != null;
    return part(x.exercise_name, n * work + (n - 1) * rest, { link: true, times: { n, work, rest, sides: side }, cue: x.notes.replace(/^Per kant\. ?/, ''), dose: `${x.sets ?? 1} × ${hold ? `${work} s` : '8–10'}${side ? ' per kant' : ''}` });
  });
  const hold = items.findIndex((x) => /× \d+ s/.test(x.dose)), strong = items.findIndex((x, i) => i > hold && hold > 0 && /8–10/.test(x.dose)), end = items.length - 1;
  // a long session with few stretches for this goal: another time for each, at most four
  let spare = o.minutes * 60 - sum(items.slice(1, end)) - 270;
  for (let set = 0; set < 2; set++) for (const x of items.slice(hold, strong > 0 ? strong : end)) {
    const t = x.times!, more = t.sides ? 2 : 1, s = more * (t.work + 5); if (spare < s || t.n >= 4 * more) continue;
    x.times = { ...t, n: t.n + more, rest: 5 }; x.est = x.times.n * t.work + (x.times.n - 1) * 5; x.dose = x.dose.replace(/^\d+/, String(x.times.n / more)); spare -= s;
  }
  const cut = [[1, hold, 'Bewegen'], [hold, strong > 0 ? strong : end, 'Stretchen'], ...(strong > 0 ? [[strong, end, 'Kracht in je nieuwe bereik']] : [])] as [number, number, string][];
  const step = (x: Item): Step => ({ name: x.name, cue: x.cue, seconds: x.est! }), blocks = cut.map(([a, b, t]) => block(t, items.slice(a, b))).filter((b) => b.items.length);
  // what is over or short goes to the easy moving and the breathing
  const over = o.minutes * 60 - blocks.reduce((a, b) => a + b.seconds, 0), warm = clamp(Math.round((over * 0.6) / 30) * 30, 60, long ? 300 : 180), down = clamp(over - warm, 60, 300);
  return finish(o, plan.title, 'mobility', [{ ...step(items[0]), name: 'Rustig bewegen', seconds: warm }], blocks, [{ ...step(items[end]), name: 'Rustig ademen', seconds: down }], ['Een matje en wat ruimte', 'Een stretch mag trekken, maar nooit pijn doen']);
}

export function solo(o: SoloOptions, data: GenData, seed: number): Session {
  const rand = rng(seed), x = SOLO_TYPES[o.kind][o.type] && soloFits(o.kind, o.type, o.minutes, o.mode) ? o : { ...o, type: Object.keys(SOLO_TYPES[o.kind]).find((t) => soloFits(o.kind, t, o.minutes, o.mode))! };
  const s = o.kind === 'run1' ? run(x, rand) : o.kind === 'bike1' ? ride(x, rand) : o.kind === 'swim1' ? swim(x, rand) : o.kind === 'brick' ? brick(x, rand) : o.kind === 'combo1' ? combo(x, data, seed, rand) : mobility(x, rand);
  return s;
}

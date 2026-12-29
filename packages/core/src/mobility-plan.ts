// A mobility and flexibility program of weeks: short sessions at home. First movement, then stretches that are held, then some
// strength in the new range. The holds follow common advice (about a minute per muscle, at least 2 or 3 days a week, never into
// pain) and grow from 30 to 45 seconds; what is chosen for each goal and the order are a choice.
import { type MadeItem, type MadePhase, type MadePlan, type MadeSession, clamp, item, text, week } from './plan-kit.ts';
import { gradeOf, type Level, type Say, worstOf } from './running.ts';

export type MobilityGoal = 'all' | 'hips' | 'ankles' | 'shoulders' | 'hamstrings' | 'split' | 'desk';
export type MobilityInput = { goal: MobilityGoal; level: 1 | 2 | 3; weeks: number; days: number[]; minutes: number };
export const MOBILITY_WEEKS = [4, 6, 8, 10, 12] as const, MOBILITY_MINUTES = [10, 15, 20, 30] as const;
type Part = 'ankle' | 'shin' | 'hip' | 'flexor' | 'ham' | 'calf' | 'quad' | 'adduct' | 'glute' | 'chest' | 'shoulder' | 'upper' | 'back' | 'neck' | 'wrist';
type Move = [name: string, part: Part, side: boolean, level?: 2 | null, note?: string];
const MOVE: Move[] = [
  ['Kat-koe', 'back', false], ['Heupcirkels', 'hip', true], ['Open boek', 'upper', true], ['Beenzwaaien voor-achter', 'ham', true], ['Beenzwaaien zijwaarts', 'adduct', true], ['90/90 heupwissel', 'hip', false], ['Wall slides', 'shoulder', false],
  ['Armcirkels', 'shoulder', false], ['Armen kruisen en openen', 'chest', false], ['Inchworms', 'ham', false, 2], ['Spiderman lunge', 'flexor', true], ['Cossack shift', 'adduct', false, 2], ['Squat to stand', 'ham', false], ['Halsrotaties', 'neck', false],
  ['Schouderblad-squeezes', 'upper', false], ['Polscirkels', 'wrist', false], ['Enkelcirkels', 'ankle', true], ['Knie naar de muur', 'ankle', true, null, 'Zet je voet een handbreedte van de muur en duw je knie tot tegen de muur. Je hiel blijft op de grond.'], ['Thoracale rotatie op handen en knieën', 'upper', true], ['Schouderrollen', 'neck', false],
];
const HOLD: Move[] = [
  ['Hamstringstretch', 'ham', true], ['Kuitstretch', 'calf', true], ['Quadricepsstretch', 'quad', true], ['Heupbuigerstretch', 'flexor', true], ['Bilstretch (figuur 4)', 'glute', true], ['Kindhouding', 'back', false], ['Borststretch', 'chest', false], ['Schouderstretch', 'shoulder', true],
  ['Spreidzit (stretch)', 'adduct', false], ['Liggende hamstringstretch', 'ham', true], ['Knie over het lichaam (rugstretch)', 'back', true], ['Enkel op de knie (heupstretch)', 'glute', true], ['Lopersstretch', 'flexor', true], ['Latstretch op de knieën', 'shoulder', false], ['Zijwaartse nekstretch', 'neck', true],
  ['Onderarmstretch op de knieën', 'wrist', false], ['Bovenrugstretch', 'upper', false], ['Zittende hamstringstretch op de grond', 'ham', false], ['Quadricepsstretch in zijlig', 'quad', true], ['Borststretch met één arm tegen de muur', 'chest', true], ['Deep squat hold', 'hip', false], ['Zittende piriformisstretch', 'glute', true], ['Tricepsstretch', 'shoulder', true],
  ['Staande stretch voor soleus en achillespees', 'ankle', true], ['Kuitbeenspierstretch', 'shin', true], ['Stretch achterste scheenbeenspier', 'shin', true], ['Staande kuitstretch (gastrocnemius)', 'calf', true],
];
const STRONG: Move[] = [['Glute bridges', 'glute', false], ['Bird dog', 'back', true], ['Been voorwaarts heffen', 'ham', true], ['Been zijwaarts heffen', 'adduct', true], ['Y-T-W heffen', 'upper', false], ['Dead bug', 'hip', true], ['Scapula push-ups', 'shoulder', false], ['Kuitheffen', 'ankle', false], ['Kuitheffen op één been op de grond', 'calf', true, 2]];
// the first ones matter most; with little time the last ones drop out
const PARTS: Record<MobilityGoal, Part[]> = {
  all: ['ham', 'flexor', 'chest', 'glute', 'back', 'shoulder', 'calf', 'adduct', 'upper', 'quad', 'hip'], hips: ['flexor', 'glute', 'adduct', 'hip', 'quad', 'back', 'ham'], ankles: ['ankle', 'calf', 'shin', 'hip', 'quad', 'ham'], shoulders: ['chest', 'shoulder', 'upper', 'neck', 'back'],
  hamstrings: ['ham', 'calf', 'glute', 'back', 'adduct'], split: ['ham', 'flexor', 'adduct', 'quad', 'glute', 'hip'], desk: ['neck', 'chest', 'flexor', 'upper', 'wrist', 'shoulder', 'back', 'glute'],
};
const NAME: Record<MobilityGoal, string> = { all: 'Heel het lichaam', hips: 'Heupen', ankles: 'Enkels en kuiten', shoulders: 'Schouders en bovenrug', hamstrings: 'Achterkant van de benen', split: 'Richting spagaat', desk: 'Los na het zitten' };
const TEST: Record<MobilityGoal, [name: string, note: string]> = {
  all: ['Meetmoment: tenen raken', 'Sta met gestrekte benen en buig rustig voorover. Noteer hoeveel centimeter je van de grond bent.'], hamstrings: ['Meetmoment: tenen raken', 'Sta met gestrekte benen en buig rustig voorover. Noteer hoeveel centimeter je van de grond bent.'],
  hips: ['Meetmoment: diepe squat', 'Zak zo diep als je kan met je hielen op de grond. Neem een foto van opzij.'], split: ['Meetmoment: spagaat', 'Zak rustig zo ver als het zonder pijn gaat, met steun van je handen. Noteer de hoogte tot de grond.'],
  ankles: ['Meetmoment: knie naar de muur', 'Zet je voet voor de muur en duw je knie ertegen, met je hiel op de grond. Noteer hoe ver je tenen van de muur kunnen staan, aan elke kant.'],
  shoulders: ['Meetmoment: handen achter de rug', 'Eén hand over je schouder, de andere van onder naar boven. Noteer de afstand tussen je vingers, aan elke kant.'], desk: ['Meetmoment: armen omhoog tegen de muur', 'Sta met je rug tegen de muur en breng je armen gestrekt omhoog. Noteer hoe ver je handen van de muur blijven.'],
};

export function mobilityPlan(o: MobilityInput): MadePlan {
  const days = [...new Set(o.days)].sort((a, b) => a - b), parts = PARTS[o.goal], T = o.minutes * 60;
  const fits = (l: Move[]) => l.filter(([, p, , lv]) => parts.includes(p) && (lv ?? 1) <= o.level);
  /** The moves of one session: the parts of the goal in order, another exercise for it on the next day and in the next block. */
  const pick = (l: Move[], n: number, turn: number, shift: number): Move[] => {
    const out: Move[] = [], all = fits(l), order = parts.filter((p) => all.some((m) => m[1] === p));
    for (let round = 0; out.length < n && round < 4; round++) for (let i = 0; i < order.length && out.length < n; i++) {
      const p = order[(i + shift) % order.length], own = all.filter((m) => m[1] === p), m = own[(turn + round) % own.length];
      if (!out.includes(m) && round < own.length) out.push(m);
    }
    return out;
  };
  const blocks = o.weeks <= 5 ? 2 : 3, weeks = Array.from({ length: o.weeks }, (_, i) => {
    const w = i + 1, b = Math.min(blocks - 1, Math.floor((i / o.weeks) * blocks)), phase: MadePhase = (['base', 'build', 'special'] as const)[b], hold = Math.min(45, [30, 40, 45][b]), sets = 2;
    const sessions = days.map((day, di): MadeSession => {
      const turn = b + di, rows: MadeItem[] = [item('Rustig bewegen 2 min', { duration_s: 120, notes: 'Wandel, marcheer of fiets tot je het warm hebt. Stretch nooit koud.' })];
      let left = T - 120 - 60;
      const test = di === 0 && (w === 1 || w === o.weeks);
      if (test) { rows.push(item(TEST[o.goal][0], { duration_s: 60, notes: TEST[o.goal][1] })); left -= 60; }
      const sec = (m: Move, s: number) => s * (m[2] ? 2 : 1);
      for (const m of pick(MOVE, o.minutes <= 10 ? 2 : o.minutes <= 20 ? 3 : 5, turn, di)) { const s = sec(m, 30); if (s > left * 0.6) continue; left -= s + 10; rows.push(item(m[0], { sets: 1, reps_min: 8, reps_max: 10, notes: text(m[2] && 'Per kant.', m[4] ?? 'Rustig, elke keer iets verder.') })); }
      const strong = b > 0 && o.minutes >= 15 ? pick(o.goal === 'ankles' ? STRONG.filter(([, p]) => p !== 'hip' && p !== 'ham') : STRONG, o.minutes >= 20 ? 2 : 1, turn, o.goal === 'ankles' ? 0 : di) : [], after = strong.reduce((a, m) => a + 2 * sec(m, 30) + 60, 0);
      let first = true, count = 0;
      for (const m of pick(HOLD, 14, turn, o.goal === 'all' ? di * 3 : di)) {
        const s = sets * sec(m, hold) + 20;
        if (s > left - after + 15 && count >= 2) continue;
        left -= s; count++;
        rows.push(item(m[0], { sets, duration_s: hold, rest_s: 10, notes: text(m[2] && 'Per kant.', first && 'Adem rustig door. Het mag trekken, maar geen pijn doen.', b === blocks - 1 && o.level >= 2 && first && 'Span de spier 5 s aan tegen de rek in, ontspan en ga iets dieper.') })); first = false;
      }
      for (const r of rows) if (r.duration_s && r.sets && left - after > 60) { const t = hold * (/^Per kant/.test(r.notes) ? 2 : 1) + 10; if (t <= left - after) { r.sets++; left -= t; } }   // time left: a third time
      for (const m of strong) { left -= 2 * sec(m, 30) + 60; rows.push(item(m[0], { sets: 2, reps_min: 8, reps_max: 10, rest_s: 30, notes: text(m[2] && 'Per kant.', 'Kracht in je nieuwe bereik: traag en gecontroleerd.') })); }
      const end = clamp(60 + Math.max(0, left), 60, 180); rows.push(item(`Rustig ademen ${Math.round(end / 60)} min`, { duration_s: Math.round(end / 60) * 60, notes: 'Lig op je rug en adem langer uit dan in.' }));
      return { day, kind: 'mobility', title: `Mobiliteit: ${NAME[o.goal].toLowerCase()}`, minutes: Math.round((T - left - 60 + end) / 60), amount: 0, items: rows };
    });
    return week(w, phase, false, sessions);
  });
  const n = days.length, found: [Level, Say][] = [
    [gradeOf(n, [2, 3, 4]), { k: n < 3 ? '{n} days a week keeps you supple. To become clearly more flexible, take 3 days or more.' : '{n} days a week is enough to become more flexible.', v: { n } }],
    [gradeOf(o.weeks, [0, 6, 8]), { k: o.weeks < 6 ? '{n} weeks is a start. You usually notice a clear difference after 6 to 8 weeks.' : '{n} weeks is enough to notice a clear difference.', v: { n: o.weeks } }],
  ];
  if (o.goal === 'split') found.push(['tight', { k: 'A full split takes most people many months, and not every hip is built for it. This program brings you closer.' }]);
  const level = worstOf(found.map(([l]) => l));
  return { weeks, check: { level, reasons: found.filter(([l]) => level === 'ok' || level === 'ample' || l === level).map(([, s]) => s) }, warnings: [], unit: null };
}
export const mobilityName = (g: MobilityGoal) => NAME[g];

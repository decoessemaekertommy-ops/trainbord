import { bikePlan } from './cycling-plan.ts';
import { comboPlan } from './combo-plan.ts';
import { mobilityPlan } from './mobility-plan.ts';
import type { MadePlan } from './plan-kit.ts';
import { swimPlan } from './swimming-plan.ts';
import { hyroxPlan } from './hyrox-plan.ts';
import { classSession, newClass, readyBlock } from './own-class.ts';
import { SPIN_TRACKS } from './classes.ts';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { BOX_TYPES, JUMP_TYPES, SPIN_TYPES, boxing, spinning, swissjump } from './classes.ts';
import { type ExerciseTexts, exerciseName, exerciseText, stretchText, translateSteps } from './exercise-text.ts';
import { type GenData, type Options, type Session, generate, rng, timeline } from './generator.ts';
import { HYROX_TYPES, type HyroxType, generateHyrox } from './hyrox.ts';
import { MATERIALS } from './materials.ts';

const read = (f: string) => JSON.parse(readFileSync(new URL(`../../../apps/web/public/${f}`, import.meta.url), 'utf8'));
const data = read('generator.json') as GenData & Record<string, { n: string; q?: string; e?: string; h?: string }[]>;
const D = { en: read('exercises-en.json') as ExerciseTexts, fr: read('exercises-fr.json') as ExerciseTexts };
const names = new Set(Object.keys(JSON.parse(readFileSync(new URL('../../../scripts/generator/i18n/names.json', import.meta.url), 'utf8'))).map((n) => n.toLowerCase()));
const LABELS = (s: string) => { const x = stretchText(s, 'fr'); return x === s ? undefined : x; };
const SAME = new Set(['Activation', 'Biceps', 'Triceps', 'Quadriceps', 'Obliques']);   // the same word in French
const missing = (text: string, lang: 'en' | 'fr') => {
  const out: string[] = [];
  if (text) exerciseText(text, lang, D[lang], LABELS, (s) => { if (!SAME.has(s) && !names.has(s.toLowerCase())) out.push(s); });
  return out;
};

test('every exercise, stretch, warm-up and game has its texts in English and French', () => {
  for (const lang of ['en', 'fr'] as const) for (const k of ['ex', 'stretch', 'warmup', 'games', 'cooldown']) for (const e of data[k]) {
    assert.ok(names.has(e.n.toLowerCase()), `${k}: ${e.n} has no translated name`);
    for (const t of [e.q, e.e, e.h]) assert.deepEqual(missing(t ?? '', lang), [], `${lang} ${e.n}`);
  }
});

test('everything a generated training says is translated', () => {
  const r = rng(11), pick = <T>(a: readonly T[]) => a[Math.floor(r() * a.length)], all = Object.fromEntries(MATERIALS.map((m) => [m.k, 12]));
  const bad = new Set<string>();
  const check = (s: Session, o: Options) => {
    const texts = [s.title, ...s.warnings, ...(s.prep ?? []), ...[...s.warmup, ...s.cooldown].flatMap((w) => [w.name, w.cue, w.dose, w.muscle, w.phase]),
      ...s.blocks.flatMap((b) => [b.title, b.how, ...b.items.flatMap((i) => [i.name, i.cue, i.dose, i.easier, i.harder])]), ...timeline(s, o).flatMap((t) => [t.part, t.name, t.detail])];
    for (const t of texts) for (const l of ['en', 'fr'] as const) if (t) for (const m of missing(t, l)) bad.add(m);
  };
  for (let i = 0; i < 120; i++) {
    const o: Options = { mode: pick(['pt', 'duo', 'group']), people: pick([1, 2, 12]), warmup: 10, core: pick([20, 42]), cooldown: 8, space: pick(['turnzaal', 'fitness', 'klein']), level: pick(['beginner', 'gemengd', 'gevorderd']),
      mats: all, injuries: pick(['', 'k']), must: pick([[], ['hesjes', 'rope']]),
      blocks: [{ form: pick(['klassikaal', 'circuit', 'tabata', 'hiit', 'emom', 'amrap', 'partner', 'piramide']), goal: pick(['kracht', 'cardio', 'uithouding', 'power', 'mobiliteit', 'balans']), focus: pick(['full', 'upper', 'lower', 'core']), rounds: 3, count: 4 }] };
    check(generate(o, data, i), o);
    check(generateHyrox({ ...o, type: pick(Object.keys(HYROX_TYPES) as HyroxType[]) } as Parameters<typeof generateHyrox>[0], data, i), o);
    const c = { level: o.level, warmup: 10, core: 45, cooldown: 5, people: 8 };
    check(spinning({ ...c, type: pick(Object.keys(SPIN_TYPES) as (keyof typeof SPIN_TYPES)[]) }, i), o);
    check(swissjump({ ...c, type: pick(Object.keys(JUMP_TYPES) as (keyof typeof JUMP_TYPES)[]) }, i), o);
    check(boxing({ ...c, type: pick(Object.keys(BOX_TYPES) as (keyof typeof BOX_TYPES)[]) }, i), o);
  }
  assert.deepEqual([...bad].sort(), []);
});

test('the timer never says null for a strength exercise by distance or time', () => {
  const o = { mode: 'pt', people: 1, warmup: 5, core: 40, cooldown: 5, space: 'fitness', level: 'gemengd', injuries: '', blocks: [], type: 'strength', mats: Object.fromEntries(MATERIALS.map((m) => [m.k, 12])) } as unknown as Parameters<typeof generateHyrox>[0];
  assert.ok(!timeline(generateHyrox(o, data, 1), o).some((t) => /null|undefined/.test(`${t.name} ${t.detail}`)));
});

test('texts with numbers and names inside', () => {
  assert.equal(exerciseText('3 sets per oefening · 90 s rust tussen de sets · laat 2 herhalingen in reserve', 'en', D.en), '3 sets per exercise · 90 s rest between sets · keep 2 reps in reserve');
  assert.equal(exerciseText('Personal training: kracht en conditie', 'fr', D.fr), 'Personal training : force et cardio');
  assert.equal(stretchText('Hold 30 s, then ease out', 'nl'), 'Hou 30 s vast, laat dan rustig los');
  assert.equal(exerciseName('Mijn eigen oefening', D.fr), 'Mijn eigen oefening');   // a coach's own name stays
  assert.equal(exerciseText('Let op je linkerschouder', 'fr', D.fr), 'Let op je linkerschouder');   // and so does a coach's own note
});

test('names in the programs: amounts, running, swimming and choices', () => {
  const both = (n: string) => [exerciseText(n, 'en', D.en), exerciseText(n, 'fr', D.fr)];
  assert.deepEqual(both('40 min rustig lopen'), ['40 min easy run', '40 min de course tranquille']);
  assert.deepEqual(both('8× 50 m borstcrawl'), ['8× 50 m front crawl', '8× 50 m de crawl']);
  assert.deepEqual(both('4× 5 min op drempeltempo, 2 min joggen'), ['4× 5 min at threshold pace, 2 min jog', '4× 5 min à l’allure seuil, 2 min de trot']);
  assert.deepEqual(both('Duivenhouding 60 s'), ['Pigeon pose 60 s', 'Posture du pigeon 60 s']);
  assert.deepEqual(both('Back squat of goblet squat'), ['Back squat or goblet squat', 'Back squat ou goblet squat']);
});

test('full steps: every sentence of the library, and never half translated', () => {
  const list = JSON.parse(readFileSync(new URL('../../../scripts/generator/i18n/step_list.json', import.meta.url), 'utf8')) as string[];
  const en = read('steps-en.json') as Record<string, string>, fr = read('steps-fr.json') as Record<string, string>;
  assert.ok(list.length > 3500);
  assert.deepEqual(list.filter((x) => !en[x] || !fr[x]), []);
  assert.deepEqual(translateSteps(['Adem uit. Wissel na je herhalingen van been.'], en), ['Breathe out. Switch legs after your reps.']);
  assert.equal(translateSteps(['Adem uit.', 'Een eigen stap van de coach.'], en), null);
});
test('the description of a program is translated, also one the generator makes', () => {
  const read = (f: string) => JSON.parse(readFileSync(new URL(`../../../apps/web/public/${f}.json`, import.meta.url), 'utf8'));
  const text = 'Loopschema op maat. Het volume stijgt met hoogstens 10 à 15% per week en elke vierde week is lichter.\n\nTijdsdoel: onder 3:15:00, dat is 4:37 per km.\n\nWedstrijd op 4-4-2027. Start het schema op maandag 11-1-2027.\n\nZones\nHerstel: hartslag onder 138, 7:16–6:19 per km\nTempo-interval: 4:46–4:29 per km\nWeerstand: hartslag 168–174\n\nPijn die blijft of erger wordt? Stop en raadpleeg een arts of kinesitherapeut.';
  for (const l of ['en', 'fr'] as const) {
    const d = read(`exercises-${l}`), miss: string[] = [], out = exerciseText(text, l, { ...d, s: { ...d.s, ...read(`programs-${l}`) } }, undefined, (s) => miss.push(s));
    assert.deepEqual(miss, []); assert.doesNotMatch(out, /\b(hartslag|onder|weken|Herstel|Weerstand|Pijn die|maandag)\b/);
    assert.match(out, l === 'en' ? /Recovery: heart rate below 138, 7:16–6:19 per km/ : /Récupération : fréquence cardiaque sous 138, 7:16–6:19 par km/);
  }
});

test('the Hyrox program and an own class are translated', () => {
  const bad = new Set<string>(), seen = new Set<string>(), check = (t: string) => { if (t && !seen.has(t) && seen.add(t)) for (const l of ['en', 'fr'] as const) for (const m of missing(t, l)) bad.add(m); };
  for (const gear of ['race', 'gym', 'home', 'none'] as const) for (const level of [1, 2, 3] as const) for (const [cls, days] of [['women', [1, 3, 5]], ['men_pro', [1, 2, 3, 4, 5, 6]], ['mixed', [1, 2, 4, 6]]] as const)
    for (const w of hyroxPlan({ level, weeks: 12, days: [...days], minutes: 60, gear, cls, runKm: null, fiveK: level === 2 ? 1500 : null }).weeks) for (const s of w.sessions) for (const t of [s.title, ...s.items.flatMap((i) => [i.exercise_name, i.notes])]) check(t);
  for (const k of ['spinning', 'swissjump', 'boxing'] as const) for (const which of SPIN_TRACKS) {
    const s = classSession({ ...newClass(k), blocks: [readyBlock(k, 'gemengd', which.length, which)!, { ...readyBlock(k, 'beginner', 3, which)!, r: 3 }] }, 12);
    for (const t of [s.title, ...s.blocks.flatMap((b) => [b.title!, b.how, ...b.items.flatMap((i) => [i.name, i.cue, i.dose])]), ...timeline(s, { people: 12 } as Options).flatMap((x) => [x.part, x.name, x.detail])]) check(t);
  }
  assert.deepEqual([...bad].sort(), []);
});
test('the programs for cycling, swimming, mobility and running with strength are translated', () => {
  const bad = new Set<string>(), seen = new Set<string>(), check = (p: MadePlan) => { for (const w of p.weeks) for (const s of w.sessions) for (const t of [s.title, ...s.items.flatMap((i) => [i.exercise_name, i.notes])]) if (t && !seen.has(t) && seen.add(t)) for (const l of ['en', 'fr'] as const) for (const m of missing(t, l)) bad.add(m); };
  for (const level of [1, 2, 3] as const) for (const goal of ['distance', 'faster', 'climb', 'health'] as const) for (const inside of [true, false]) check(bikePlan({ goal, level, inside, weeks: 12, days: [1, 2, 4, 6, 7], now: 240, most: 480, longest: 70, km: goal === 'distance' ? 120 : null, up: 900, ftp: 230 }));
  for (const goal of ['distance', 'faster', 'health'] as const) for (const longest of [25, 200, 900]) for (const stroke of ['crawl', 'breast'] as const) check(swimPlan({ goal, longest, stroke, weeks: 12, days: [1, 3, 5], minutes: 60, target: 1500, pool: 25, board: true, test: longest > 800 ? { t400: 480, t200: 225 } : null }));
  for (const goal of ['all', 'hips', 'shoulders', 'hamstrings', 'split', 'desk'] as const) check(mobilityPlan({ goal, level: 3, weeks: 12, days: [1, 2, 3, 4, 5, 6, 7], minutes: 30 }));
  for (const run of ['5k', 'marathon', 'base'] as const) for (const gym of ['runner', 'fit'] as const) check(comboPlan({ run, gym, focus: 'even', level: 2, weeks: 12, days: [1, 2, 4, 5, 7], km: 25, longest: 9, easy: 370, race: null, ground: 'hilly', minutes: 45, gear: ['gym'], injuries: '' }));
  for (const prev of [{ cls: 'men', s: 5700 }] as const) for (const w of hyroxPlan({ level: 2, weeks: 8, days: [1, 3, 5], minutes: 60, gear: 'race', cls: 'men', runKm: 8, fiveK: null, prev, target: 5500 }).weeks) for (const s of w.sessions) for (const i of s.items) for (const l of ['en', 'fr'] as const) for (const m of missing(i.notes, l)) bad.add(m);
  assert.deepEqual([...bad].sort(), []);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BELLA, type BellaLang, type BellaWho } from './bella.ts';
import { bella, type Ctx, findExercises, type Reply, sums } from './bella-coach.ts';
import type { GenData } from './generator.ts';

const json = (f: string) => JSON.parse(readFileSync(new URL(`../../../apps/web/public/${f}`, import.meta.url), 'utf8'));
const data = json('generator.json') as GenData, en = json('exercises-en.json').n, fr = json('exercises-fr.json').n;
const ctx = (last: Reply['topic'] = null, seed = 0): Ctx => ({ data, names: [en, fr], name: (n) => n, text: (s) => s, gear: (k) => k, body: { sex: 'male', kg: 80, age: 25, level: 1 }, last, seed });
const get = (q: string, l: BellaLang = 'nl', who: BellaWho = 's', last: Reply['topic'] = null, seed = 0) => bella(q, l, who, ctx(last, seed));
const coach = (q: string, l: BellaLang = 'nl', who: BellaWho = 's', last: Reply['topic'] = null, seed = 0) => { const r = get(q, l, who, last, seed); assert.equal(r.kind, 'coach', `${q}: ${r.kind} ${r.kind === 'answer' ? r.answer.id : ''}`); return r as Reply; };

test('she knows the exercises, in three languages', () => {
  const missed: string[] = []; let n = 0;
  for (const e of data.ex.filter((_, i) => i % 3 === 0)) for (const name of [e.n, en[e.n], fr[e.n]]) if (name) { n++; if (!findExercises(name, ctx(), 4).some((x) => x.e.n === e.n || x.score > 0.97)) missed.push(name); }
  assert.ok(missed.length / n < 0.02, `${missed.length} of ${n}: ${missed.slice(0, 10).join(', ')}`);
});

test('what she says about one exercise', () => {
  for (const [q, l, id, ex] of [['hoe doe ik een goblet squat', 'nl', 'ex-how', 'Goblet squat'], ['bankdrukken uitleg', 'nl', 'ex-how', 'Bench press'], ['RDL', 'nl', 'ex-how', 'Roemeense deadlift'], ['hip trust', 'nl', 'ex-how', 'Hip thrust'], ['push-ups', 'nl', 'ex-how', 'Push-ups'],
    ['welke spieren train ik met een deadlift', 'nl', 'ex-muscles', 'Deadlift'], ['wat kan ik doen in plaats van pull-ups', 'nl', 'ex-swap', 'Pull-ups'], ['kettlebell swing te zwaar', 'nl', 'ex-easier', 'Kettlebell swings'], ['hoeveel kilo moet ik nemen bij bankdrukken', 'nl', 'ex-weight', 'Bench press'], ['hoeveel kilo bij squat', 'nl', 'ex-weight', 'Back squat'],
    ['wat is mijn record bij deadlift', 'nl', 'ex-mine', 'Deadlift'], ['how to do a bulgarian split squat', 'en', 'ex-how', 'Bulgarian split squat'], ['comment faire un soulevé de terre', 'fr', 'ex-how', 'Deadlift'], ['pompes', 'fr', 'ex-how', 'Push-ups']] as const) {
    const r = coach(q, l); assert.equal(`${r.id} ${r.ex}`, `${id} ${ex}`, q); if (id !== 'ex-mine') assert.ok(r.text.length || r.list?.length, q);
  }
  assert.match(coach('hoeveel kilo bij squat').guess ?? '', /35 kg/);
  assert.equal(coach('verschil tussen squat en leg press').list?.length, 2);
});

test('a follow-up is about the last exercise or list', () => {
  const a = coach('goblet squat'), b = coach('en makkelijker?', 'nl', 's', a.topic); assert.equal(`${b.id} ${b.ex}`, 'ex-easier Goblet squat');
  for (const chip of a.also) assert.equal(coach(chip, 'nl', 's', a.topic).ex, 'Goblet squat', chip);
  const l = coach('oefeningen voor billen met dumbbells'), more = coach('Toon er nog', 'nl', 's', l.topic), bare = coach('Zonder materiaal', 'nl', 's', l.topic);
  assert.ok(l.list!.length === 6 && !more.list!.some((x) => l.list!.some((y) => y.name === x.name)));
  assert.ok(bare.list!.every((x) => !data.ex.find((e) => e.n === x.name)?.m.length));
});

test('exercises for a muscle fit the material and the wishes', () => {
  const of = (r: Reply) => r.list!.map((x) => data.ex.find((e) => e.n === x.name)!).filter(Boolean);
  assert.ok(of(coach('borst thuis trainen')).every((e) => !e.m.length && e.mu.includes('chest')));
  assert.ok(of(coach('triceps oefening met kabel')).every((e) => e.m.some((m) => m.includes('kabel'))));
  assert.ok(of(coach('kabeloefeningen voor schouders')).every((e) => e.m.some((m) => m.includes('kabel'))));
  assert.ok(of(coach('oefeningen zonder springen voor conditie')).every((e) => !e.x?.includes('j')));
  assert.ok(of(coach('exercises for shoulders with bands', 'en')).every((e) => e.m.some((m) => /el|loop/.test(m))));
  assert.equal(coach('stretch voor hamstrings').id, 'find'); assert.equal(coach('bilspieroefeningen').id, 'find');
});

test('a workout on request', () => {
  for (const [q, l] of [['maak een training van 30 minuten voor benen', 'nl'], ['geef me een workout thuis van 20 min', 'nl'], ['workout for chest and triceps 45 minutes', 'en'], ['séance de 30 minutes à la maison', 'fr']] as const) { const r = coach(q, l); assert.equal(r.id, 'workout', q); assert.ok(r.list!.length >= 2 && r.list!.every((x) => x.sub), q); }
  const a = coach('maak een training van 45 minuten voor benen'), b = coach('Maak een andere', 'nl', 's', a.topic, 1);
  assert.equal(b.id, 'workout'); assert.notDeepEqual(a.list!.map((x) => x.name), b.list!.map((x) => x.name));
  assert.equal(coach('workout 30 min', 'nl', 'a').href, undefined);   // a client has no generator
  for (const [q, who] of [['training van 30 min korter maken', 's'], ['training plannen voor klant', 'c'], ['mijn eigen programma maken', 's']] as const) assert.notEqual((get(q, 'nl', who) as Reply).id, 'workout', q);
});

test('the sums are right', () => {
  for (const [q, l, want] of [['80 kg x 8 1rm', 'nl', 'ongeveer 101 kg'], ['8 reps met 80 kg', 'nl', 'ongeveer 101 kg'], ['60 kg voor 3 sets van 10', 'nl', '10 herhalingen: je geschatte 1RM is ongeveer 80 kg'], ['hoeveel is 75% van 120 kg', 'nl', 'is 90 kg'], ['5 km in 25:00 wat kan ik op 10 km', 'nl', '5:00 per km'], ['halve marathon in 1:45', 'nl', '4:59 per km'],
    ['10 km in 50 minuten', 'nl', '12 km per uur'], ['5:30 per km marathon', 'nl', '3:52:0'], ['12 km/u', 'nl', '5:00 per km'], ['maximale hartslag 30 jaar', 'nl', 'ongeveer 190'], ['hartslag max 190 rust 50', 'nl', '134–148'], ['80 kg hoeveel eiwitten', 'nl', '128 tot 176'], ['schijven voor 100 kg', 'nl', '25 + 15 kg'], ['1rm 100 kg', 'nl', '5 herhalingen 85 kg'],
    ['5k in 24:30 what 10k time', 'en', '4:54 per km'], ['80 kg 8 répétitions', 'fr', "d'environ 101 kg"], ['200 lbs', 'en', '90.7 kg']] as const) { const r = sums(q, l); assert.ok(r, q); assert.ok(r.text.join(' ').includes(want), `${q}: ${r.text.join(' ')}`); }
  for (const q of ['3x10 squat', 'marathon schema 12 weken', 'programma van 8 weken', 'hoe laat is mijn training om 18:30', 'ik weeg 80 kg']) assert.equal(sums(q, 'nl'), null, q);
});

test('training questions the way people type them', () => {
  for (const [q, l, id] of [['hoe word ik sterker', 'nl', 'overload'], ['hoeveel reps voor spiermassa', 'nl', 'repsgoal'], ['ik wil dikkere armen', 'nl', 'gainmass'], ['hoe krijg ik een sixpack', 'nl', 'bellyfat'], ['waarom ga ik niet vooruit', 'nl', 'plateau'], ['is een squat slecht voor je knieen', 'nl', 'squatdepth'], ['ik kan geen pull-up', 'nl', 'firstpullup'], ['hoe lang moet ik planken', 'nl', 'planklong'], ['eerst cardio of kracht', 'nl', 'cardiofirst'],
    ['moet ik eiwitshakes drinken', 'nl', 'proteinpowder'], ['wat eet ik voor het lopen', 'nl', 'beforetraining'], ['hoeveel rust tussen sets squat', 'nl', 'restlong'], ['is deadlift bad for my back', 'en', 'deadliftback'], ['combien de séries par semaine', 'fr', 'setsweek'], ['wat is een amrap', 'nl', 'formats'], ['ik ben duizelig geworden tijdens het sporten', 'nl', 'dizzy'], ['is hiit beter dan cardio', 'nl', 'hiitgood']] as const) {
    const r = get(q, l); assert.ok(r.kind === 'answer' && r.answer.id === id, `${q}: ${r.kind} ${r.kind === 'answer' ? r.answer.id : (r as Reply).id}`);
  }
});

test('the app questions, pain and danger keep their own answers', () => {
  const wrong: string[] = [];
  for (const a of BELLA) for (const who of a.who as Iterable<BellaWho>) for (const l of ['nl', 'en', 'fr'] as const) { const r = get(a[l].q, l, who); if (!(r.kind === 'answer' && r.answer.id === a.id)) wrong.push(`${a.id} ${who} ${l}: ${r.kind === 'answer' ? r.answer.id : (r as Reply).id ?? r.kind}`); }
  assert.deepEqual(wrong, []);
  for (const q of ['mijn knie doet pijn bij squat', 'pijn in mijn schouder bij bench press']) { const r = get(q); assert.ok(r.kind === 'answer' && r.answer.id === 'painalone', q); }
  { const r = get('mijn klant heeft pijn in zijn knie bij squats', 'nl', 'c'); assert.ok(r.kind === 'answer' && r.answer.id === 'injurygen'); }
  { const r = get('wat is mijn volgende training'); assert.ok(r.kind === 'answer' && r.answer.id === 'startworkout'); }
  assert.equal(get('pijn op de borst bij bench press').kind, 'urgent');
  for (const q of ['wat is de hoofdstad van frankrijk', 'wie wint de ronde van vlaanderen', 'asdfgh', '???']) assert.ok(!['answer', 'coach'].includes(get(q).kind), q);
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Gear, type GymGoal, canTest, gymPlan } from './strength-plan.ts';
import { readFileSync } from 'node:fs';
import { type GenData, generate } from './generator.ts';
import { MATERIALS } from './materials.ts';
import { quickOptions } from './quick.ts';
import { doable, generatorGear, placeMats, stallTip } from './places.ts';

test('what can be done with the material of a place', () => {
  assert.ok(doable(['lh', 'rack'], ['gym'])); assert.ok(!doable(['lh', 'rack'], ['dumbbells'])); assert.ok(doable(['lh', 'rack'], ['barbell']));
  assert.ok(doable([], [])); assert.ok(doable(['matten'], []));
  assert.ok(doable(['db', 'hbank'], ['dumbbells', 'bench'])); assert.ok(!doable(['db', 'hbank'], ['dumbbells']));
  assert.ok(doable(['el|loop'], ['bands'])); assert.ok(!doable(['kabel'], ['barbell', 'dumbbells', 'bands']));
});
test('what the generator gets', () => {
  assert.deepEqual(generatorGear(['gym', 'bands']), ['gym']); assert.deepEqual(generatorGear(['bench', 'bands', 'dumbbells']), ['dumbbells', 'bands', 'bench']); assert.deepEqual(generatorGear([]), []);
});
test('the tip follows how hard it felt', () => { assert.equal(new Set([9, 6, 7.5].map((rpe) => stallTip({ rpe }))).size, 3); assert.equal(stallTip({ rpe: null }), stallTip({ rpe: 7.5 })); });
test('a garage with a barbell, dumbbells, a bench and a box: a real program, with nothing that is not there', () => {
  const all = (gear: Gear[], goal: GymGoal = 'muscle', level: 1 | 2 | 3 = 2) => new Set([[1, 3, 5], [1, 2, 4, 5], [1, 2, 3, 5, 6]].flatMap((days) => gymPlan({ goal, level, weeks: 12, days, minutes: 60, gear, injuries: '' }).weeks.flatMap((w) => w.sessions.flatMap((s) => { if (!s.items.filter((i) => i.sets).length || s.items.filter((i) => i.sets).length < 6) throw new Error(`${goal} ${gear} ${s.title}`); return s.items.map((i) => i.exercise_name); }))));
  const garage: Gear[] = ['barbell', 'dumbbells', 'bench', 'box'];
  for (const goal of ['muscle', 'strength', 'athletic', 'power', 'fit', 'glutes'] as const) for (const level of [1, 2, 3] as const) for (const n of all(garage, goal, level)) assert.doesNotMatch(n, /cable|kabel|machine|pulldown|leg press|leg curl|pull-up|fitbal|trx|medicijnbal|kettlebell|face pull|pallof|seated calf|back extensions/i, `${goal} ${level}`);
  const m = all(garage); for (const n of ['Back squat', 'Bench press', 'Deadlift', 'Barbell row', 'Overhead press']) assert.ok(m.has(n), n);
  assert.ok(all(garage, 'power').has('Box jumps'));
  const noBench = all(['barbell', 'dumbbells']); assert.ok(!noBench.has('Bench press') && !noBench.has('Dumbbell bench press') && !noBench.has('Incline dumbbell press') && noBench.has('Floor press met dumbbells'));
  assert.ok(canTest({ goal: 'strength', level: 2, weeks: 12, gear: ['barbell', 'bench'], injuries: '' })); assert.ok(!canTest({ goal: 'strength', level: 2, weeks: 12, gear: ['barbell'], injuries: '' }));
});
test('a single workout for a place uses only what is there', () => {
  const data: GenData = JSON.parse(readFileSync(new URL('../../../apps/web/public/generator.json', import.meta.url), 'utf8'));
  for (const gear of [['gym'], [], ['barbell', 'dumbbells', 'bench', 'box'], ['kettlebell'], ['bands', 'trx', 'fitball'], ['pull_up_bar', 'medicine_ball']]) for (const goal of ['kracht', 'conditie'] as const) for (const focus of ['full', 'upper', 'lower', 'core'] as const) for (const minutes of [20, 45, 60] as const) for (let seed = 1; seed < 6; seed++) {
    const o = quickOptions({ minutes, place: 'home', focus, goal, gear }), s = generate(o, data, seed);
    assert.ok(s.blocks.length && s.blocks.every((b) => b.items.length), `${gear} ${goal} ${focus}`);
    for (const b of s.blocks) for (const i of b.items) { for (const m of i.use) assert.ok(o.mats[m], `${gear}: ${i.name} needs ${m}`); const e = data.ex.find((x) => x.n === i.name); if (e) assert.ok(doable(e.m, gear), `${gear}: ${i.name}`); }
  }
  const used = new Set<string>(); for (let seed = 1; seed < 40; seed++) for (const b of generate(quickOptions({ minutes: 45, place: 'home', focus: 'full', goal: 'kracht', gear: ['barbell', 'dumbbells', 'bench'] }), data, seed).blocks) for (const i of b.items) i.use.forEach((m) => used.add(m));
  assert.ok(used.has('lh') && used.has('db') && used.has('hbank'), [...used].join());
});
test('the material keys of a place exist in the library', () => { const k = new Set(MATERIALS.map((m) => m.k)); for (const g of ['gym', 'barbell', 'dumbbells', 'kettlebell', 'bands', 'pull_up_bar', 'bench', 'box', 'medicine_ball', 'trx', 'fitball']) for (const m of Object.keys(placeMats([g]))) assert.ok(k.has(m), `${g}: ${m}`); });

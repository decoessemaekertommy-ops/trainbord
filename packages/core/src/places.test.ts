import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Gear, type GymGoal, canTest, gymPlan } from './strength-plan.ts';
import { doable, generatorGear, stallTip } from './places.ts';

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

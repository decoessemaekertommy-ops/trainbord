import assert from 'node:assert/strict';
import { test } from 'node:test';
import { doable, generatorGear, stallTip } from './places.ts';

test('what can be done with the material of a place', () => {
  assert.ok(doable(['lh', 'rack'], ['gym'])); assert.ok(!doable(['lh', 'rack'], ['dumbbells'])); assert.ok(doable(['lh', 'rack'], ['barbell']));
  assert.ok(doable([], [])); assert.ok(doable(['matten'], []));
  assert.ok(doable(['db', 'hbank'], ['dumbbells', 'bench'])); assert.ok(!doable(['db', 'hbank'], ['dumbbells']));
  assert.ok(doable(['el|loop'], ['bands'])); assert.ok(!doable(['kabel'], ['barbell', 'dumbbells', 'bands']));
});
test('what the generator gets', () => {
  assert.deepEqual(generatorGear(['gym', 'bands']), ['gym']); assert.deepEqual(generatorGear(['bench', 'bands', 'dumbbells']), ['dumbbells', 'bands']); assert.deepEqual(generatorGear([]), []);
});
test('the tip follows how hard it felt', () => { assert.equal(new Set([9, 6, 7.5].map((rpe) => stallTip({ rpe }))).size, 3); assert.equal(stallTip({ rpe: null }), stallTip({ rpe: 7.5 })); });

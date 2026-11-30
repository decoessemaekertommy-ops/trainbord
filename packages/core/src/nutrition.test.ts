import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bmr, recommend, scale, scaleAll, toBasis, total, unitsFor } from './nutrition.ts';

test('scale follows (value per 100 / 100) × amount and never invents', () => {
  assert.equal(scale(372, 60), 223.2);
  assert.equal(scale(13.5, 60), 8.1);
  assert.equal(scale(null, 60), null);
  assert.equal(scale(0.01, 60, 3), 0.006);
  const v = scaleAll({ kcal: 42, sugars_g: 10.6, fiber_g: null }, 330);
  assert.equal(v.kcal, 138.6);
  assert.equal(v.fiber_g, null);
  assert.equal(v.protein_g, null); // not given at all → unknown, not 0
});

test('units: mass for solids, volume for liquids', () => {
  assert.deepEqual(unitsFor('g'), ['g', 'kg']);
  assert.equal(toBasis(0.25, 'kg', 'g'), 250);
  assert.equal(toBasis(0.33, 'l', 'ml'), 330);
  assert.equal(toBasis(200, 'g', 'ml'), null);
  assert.equal(toBasis(0, 'g', 'g'), null);
});

test('totals report missing values', () => {
  assert.deepEqual(total([{ fiber_g: 6.06 }, { fiber_g: null }, { fiber_g: 1 }], 'fiber_g'), { value: 7.06, missing: 1 });
});

test('estimated needs (Mifflin-St Jeor)', () => {
  assert.equal(bmr('male', 80, 180, 30), 1780);
  assert.equal(bmr('female', 60, 165, 25), 1345);
  const r = recommend({ sex: 'male', kg: 80, cm: 180, age: 30, activity: 'moderate', aim: 'lose' });
  assert.equal(r.maintain, 2759);
  assert.equal(r.kcal, 2259);
  assert.equal(r.protein_g, 144);
  assert.equal(r.fat_g, 63);
  assert.equal(r.carbs_g, 279);
  assert.equal(r.water_ml, 2800);
});

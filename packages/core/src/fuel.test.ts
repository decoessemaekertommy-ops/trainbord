import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Done, dayLoad, hardInRow, recoveryPlan } from './fuel.ts';

const S = (day: string, minutes: number, kind = 'strength', rpe: number | null = null, title = 'Training'): Done => ({ day, minutes, kind, rpe, title });
const T = '2026-12-14';

test('day load from minutes and effort; HYROX is never light', () => {
  assert.equal(dayLoad([]), 'rest');
  assert.equal(dayLoad([S(T, 20, 'mobility')]), 'light');
  assert.equal(dayLoad([S(T, 45, 'strength')]), 'moderate');
  assert.equal(dayLoad([S(T, 60, 'strength', 8)]), 'hard');
  assert.equal(dayLoad([S(T, 30, 'strength', 5, 'HYROX stations')]), 'moderate');
});

test('hard days in a row count back from today or yesterday', () => {
  const done = [S('2026-12-11', 70, 'strength', 8), S('2026-12-12', 70, 'conditioning', 8), S('2026-12-13', 70, 'strength', 8)];
  assert.equal(hardInRow(done, T), 3);
  assert.equal(hardInRow(done.slice(0, 2), T), 0);   // a rest day yesterday breaks the row
});

test('three hard days in a row: strained, a lighter session suggested, food not cut', () => {
  const done = [S('2026-12-11', 70, 'strength', 8), S('2026-12-12', 70, 'conditioning', 8), S('2026-12-13', 70, 'strength', 8)];
  const p = recoveryPlan({ today: T, done, planned: { kind: 'conditioning', title: 'Intervals', minutes: 45 } });
  assert.equal(p.status, 'strained');
  assert.match(p.training ?? '', /lighter|recovery routine/);
  assert.ok(p.food.tips.some((t) => /eat enough, not less/.test(t)));
  assert.ok(!p.food.tips.some((t) => /eat less|cut|skip/i.test(t.replace('not less', ''))));
});

test('after a hard HYROX session: carbohydrates and protein, extra water and salt after a long one', () => {
  const p = recoveryPlan({ today: T, done: [S(T, 95, 'hybrid', 8, 'HYROX simulation')], weightKg: 80 });
  assert.equal(p.food.title, 'After HYROX: refill and repair');
  assert.ok(p.food.tips[0].includes('about 25 g'));
  assert.match(p.water, /half a litre extra/);
  assert.match(p.water, /salt/);
});

test('a rest day is not restrictive', () => {
  const p = recoveryPlan({ today: T, done: [S('2026-12-10', 50)] });
  assert.equal(p.food.title, 'Rest day: eat normally');
  assert.match(p.food.tips[0], /no need to eat less/);
  assert.equal(p.status, 'recovered');
});

test('tired at the last review counts, with the reason shown', () => {
  const p = recoveryPlan({ today: T, done: [], review: { tired: true, reasons: ['slow recovery'] } });
  assert.equal(p.status, 'recovering');
  assert.deepEqual(p.reasons, ['slow recovery at the last review']);
});

test('the water line uses the water goal when there is one', () => {
  const p = recoveryPlan({ today: T, done: [], water: { ml: 1200, goal: 2500 } });
  assert.match(p.water, /^1,2 of 2,5 litres/);
});

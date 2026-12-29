import assert from 'node:assert/strict';
import { test } from 'node:test';
import { goalPace, trackGoal } from './goals.ts';

const g = { kind: 'lift' as const, start: 80, target: 100, from: '2026-12-01', due: '2027-03-11' };   // 100 days
test('a lift: on track, ahead, behind, reached, late', () => {
  assert.equal(trackGoal(g, 90, '2027-01-20').state, 'on');       // half way, half the time
  assert.equal(trackGoal(g, 96, '2027-01-20').state, 'ahead');
  assert.equal(trackGoal(g, 82, '2027-01-20').state, 'behind');
  assert.equal(trackGoal(g, 100, '2027-01-20').state, 'reached');
  assert.equal(trackGoal(g, 98, '2027-03-20').state, 'late');
  assert.equal(trackGoal(g, 90, '2027-01-20').share, 0.5);
});
test('the first days nobody is behind; a step back is zero, not less', () => {
  assert.equal(trackGoal(g, 80, '2026-12-08').state, 'on');
  assert.equal(trackGoal(g, 75, '2027-01-20').share, 0);
});
test('what should go down', () => {
  const run = { kind: 'run' as const, start: 3300, target: 3000, from: '2026-12-01', due: '2027-03-11' };
  assert.equal(trackGoal(run, 3150, '2027-01-20').share, 0.5);
  assert.equal(trackGoal(run, 2990, '2027-01-20').state, 'reached');
  const kg = { kind: 'weight' as const, start: 80, target: 76, from: '2026-12-01', due: '2027-03-11' };
  assert.equal(trackGoal(kg, 78, '2027-01-20').state, 'on');
  assert.equal(trackGoal({ ...kg, target: 84 }, 82, '2027-01-20').share, 0.5);   // gaining works too
});
test('a run without a start time: the first time counts as the start', () => {
  const run = { kind: 'run' as const, start: null, target: 3000, from: '2026-12-01', due: '2027-03-11' };
  assert.equal(trackGoal(run, null, '2027-01-20').state, 'waiting');
  assert.equal(trackGoal(run, 3100, '2026-12-05').state, 'on');
});
test('own words: only the person ticks it off', () => {
  const own = { kind: 'own' as const, start: null, target: 1, from: '2026-12-01', due: '2027-03-11' };
  assert.equal(trackGoal(own, null, '2027-01-20').state, 'waiting');
  assert.equal(trackGoal({ ...own, reached: '2027-01-02' }, null, '2027-01-20').state, 'reached');
});
test('is it within reach', () => {
  assert.equal(goalPace('lift', 80, 100, 26), 'fine');
  assert.equal(goalPace('lift', 80, 100, 10), 'too much');
  assert.equal(goalPace('run', 3300, 3000, 12), 'tough');
  assert.equal(goalPace('weight', 80, 70, 6), 'too much');
});

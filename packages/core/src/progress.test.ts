import assert from 'node:assert/strict';
import { test } from 'node:test';
import { programProgress, programWeek, workoutLabel } from './progress.ts';

const W = (id: string, week: number, day: number, position = 0) => ({ id, week, day, position, title: id });
const plan = [W('w1d4', 1, 4), W('w1d2', 1, 2), W('w2d2', 2, 2), W('w2d4', 2, 4)];

test('the week of the program follows the start date and stays inside the program', () => {
  assert.equal(programWeek('2026-12-07', '2026-12-07', 12), 1);
  assert.equal(programWeek('2026-12-07', '2026-12-13', 12), 1);
  assert.equal(programWeek('2026-12-07', '2026-12-14', 12), 2);
  assert.equal(programWeek('2026-12-07', '2026-12-01', 12), 0);     // not started yet
  assert.equal(programWeek('2026-12-07', '2027-06-01', 12), 13);    // past the end
  assert.equal(programWeek('2026-12-07', '2027-06-01', null), 26);
});

test('next workout is the first in program order that is not planned or done yet', () => {
  const p = programProgress(plan, [{ plan_workout_id: 'w1d2', status: 'completed' }, { plan_workout_id: 'w1d4', status: 'planned' }]);
  assert.equal(p.total, 4);
  assert.equal(p.done, 1);
  assert.equal(p.planned, 1);
  assert.equal(p.next?.id, 'w2d2');
  assert.equal(p.state.get('w1d2'), 'done');
  assert.equal(p.state.get('w1d4'), 'planned');
});

test('skipped workouts count as handled, and done wins over planned for the same workout', () => {
  const p = programProgress(plan, [
    { plan_workout_id: 'w1d2', status: 'skipped' }, { plan_workout_id: 'w1d4', status: 'planned' }, { plan_workout_id: 'w1d4', status: 'completed' },
  ]);
  assert.equal(p.next?.id, 'w2d2');
  assert.equal(p.done, 1);
  assert.equal(p.state.get('w1d2'), 'skipped');
  assert.equal(p.state.get('w1d4'), 'done');
});

test('a finished program has no next workout; workouts of other programs are ignored', () => {
  const all = plan.map((w) => ({ plan_workout_id: w.id, status: 'completed' }));
  const p = programProgress(plan, [...all, { plan_workout_id: 'other', status: 'completed' }]);
  assert.equal(p.next, null);
  assert.equal(p.done, 4);
});

test('labels read week, day and title', () => {
  assert.equal(workoutLabel({ week: 3, day: 4, title: 'Kracht B' }), 'Week 3 · Thu · Kracht B');
  assert.equal(workoutLabel({ week: 1, day: null, title: 'Test' }), 'Week 1 · Test');
});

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

test('records with their start, and the gain', async () => {
  const { recordsWithStart, recordGain, gainShare } = await import('./progress.ts');
  const rows = [
    { exercise_name: 'Goblet squat', metric: 'weight', distance_m: null, value: 22, achieved_at: '2026-12-14' },
    { exercise_name: '', metric: 'fastest_time', distance_m: 5000, value: 1712, achieved_at: '2026-12-12' },
    { exercise_name: 'Goblet squat', metric: 'weight', distance_m: null, value: 16, achieved_at: '2026-11-30' },
    { exercise_name: 'Goblet squat', metric: 'weight', distance_m: null, value: 12, achieved_at: '2026-11-16' },
    { exercise_name: '', metric: 'fastest_time', distance_m: 5000, value: 1840, achieved_at: '2026-11-21' },
    { exercise_name: 'Plank', metric: 'max_reps', distance_m: null, value: 3, achieved_at: '2026-11-20' },
  ];
  const r = recordsWithStart(rows);
  assert.equal(r.length, 3);
  assert.deepEqual(r[0].first, { value: 12, at: '2026-11-16' });
  assert.equal(recordGain(r[0]), 10);
  assert.equal(recordGain(r[1]), 128, 'seconds faster');
  assert.equal(recordGain(r[2]), null, 'only one record: no gain');
  assert.ok(gainShare(r[0]) > gainShare(r[1]));
});

test('weeks in a row', async () => {
  const { weekStreak, mondayOf, weekTarget } = await import('./progress.ts');
  assert.equal(mondayOf('2026-12-18'), '2026-12-14');
  assert.equal(mondayOf('2026-12-14'), '2026-12-14');
  assert.equal(mondayOf('2026-12-20'), '2026-12-14');
  assert.equal(weekTarget(4), 3);
  assert.equal(weekTarget(1), 1);
  const days = ['2026-11-16', '2026-11-17', '2026-11-19', '2026-11-23', '2026-11-24', '2026-11-26', '2026-11-30', '2026-12-01', '2026-12-03',
    '2026-12-07', '2026-12-08', '2026-12-10', '2026-12-14', '2026-12-15'];
  assert.equal(weekStreak(days, 3, '2026-12-18'), 4, 'this week is not done yet, the 4 before count');
  assert.equal(weekStreak([...days, '2026-12-17'], 3, '2026-12-18'), 5, 'this week counts once its target is met');
  assert.equal(weekStreak(days.filter((d) => d !== '2026-12-08'), 3, '2026-12-18'), 0, 'a missed week breaks it');
});

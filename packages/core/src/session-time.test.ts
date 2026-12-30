import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type TimedRow, fitTime, followsTime, shownMinutes, timeOption, workoutMinutes } from './session-time.ts';

const lift = (position: number, exercise_name: string, sets: number, reps: number, rest_s: number, tempo = '2/0/2', group_label: string | null = null): TimedRow =>
  ({ position, exercise_name, group_label, sets, reps_min: reps, reps_max: reps, rest_s, duration_s: null, tempo, notes: '' });
const part = (position: number, exercise_name: string, min: number): TimedRow => ({ position, exercise_name, sets: null, reps_min: null, reps_max: null, rest_s: null, duration_s: min * 60 });
const LOWER = [part(0, 'Opwarming 10 min', 10), lift(1, 'Deadlift', 4, 4, 180), lift(2, 'Front squat', 4, 4, 180), lift(3, 'Bulgarian split squat', 3, 7, 90), lift(4, 'Seated calf raise', 3, 9, 0, '2/0/2', 'A1'), lift(5, 'Pallof press', 3, 10, 45, '2/0/2', 'A2')];
const w = { title: 'Lower B', kind: 'strength', est_minutes: 60 };
const names = (r: TimedRow[]) => r.map((x) => x.exercise_name), sets = (r: TimedRow[], n: string) => r.find((x) => x.exercise_name === n)?.sets;

test('the longest version that fits the time someone has', () => {
  assert.deepEqual([null, 20, 30, 50, 60, 74, 75, 120].map(timeOption), [60, 30, 30, 45, 60, 60, 75, 75]);
});
test('an hour, or no time chosen: exactly the workout as written', () => {
  assert.equal(fitTime(LOWER, w, 60), LOWER); assert.equal(fitTime(LOWER, w, null), LOWER);
});
test('less time: the main lifts stay, and it fits', () => {
  for (const t of [30, 45]) {
    const r = fitTime(LOWER, w, t);
    assert.ok(Math.abs(workoutMinutes(r, w.title) - t) <= 4, `${t}: ${workoutMinutes(r, w.title)}`);
    assert.ok(names(r).includes('Deadlift') && names(r).includes('Front squat'));
    assert.ok(!names(r).includes('Pallof press'));
    assert.ok(r.every((x) => !x.group_label), 'no half superset left');
  }
});
test('more time: extra sets, the main lifts first', () => {
  const r = fitTime(LOWER, w, 75);
  assert.equal(sets(r, 'Deadlift'), 5); assert.equal(sets(r, 'Front squat'), 5);
  const m = workoutMinutes(r, w.title); assert.ok(m >= 65 && m <= 79, String(m));   // only real sets are added, never easy cardio
  assert.ok(!names(r).some((n) => /rustig fietsen/i.test(n)));
});
test('a light week stays light: no extra sets and no extra cardio', () => {
  const light = [part(0, 'Opwarming 10 min', 10), ...LOWER.slice(1, 4).map((x) => ({ ...x, sets: 2 })), lift(6, 'Hip thrust', 2, 8, 60), part(7, 'Rustig fietsen of wandelen 16 min', 16)];
  const r = fitTime(light, { ...w, title: 'Lower B (deload)' }, 75);
  assert.ok(r.filter((x) => x.sets).every((x) => x.sets === 2)); assert.equal(r.at(-1)!.exercise_name, 'Rustig fietsen of wandelen 16 min');
});
test('the input is not changed and positions stay the same', () => {
  const before = JSON.stringify(LOWER), r = fitTime(LOWER, w, 45); assert.equal(JSON.stringify(LOWER), before);
  for (const x of r) assert.equal(LOWER.find((o) => o.exercise_name === x.exercise_name || o.position === x.position)!.position, x.position);
});
test('runs, races and tests keep their own length', () => {
  assert.equal(fitTime(LOWER, { ...w, kind: 'run' }, 30), LOWER); assert.equal(fitTime(LOWER, { ...w, title: 'Test: squat 1RM' }, 30), LOWER);
  assert.equal(shownMinutes({ title: 'Lange duurloop', kind: 'run', est_minutes: 60 }, 45), 60); assert.equal(followsTime({ title: 'Core A', kind: 'strength', est_minutes: 25 }), false);
  assert.equal(shownMinutes(w, 45), 45); assert.equal(shownMinutes(w, null), 60);
});

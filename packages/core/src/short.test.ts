import { test } from 'node:test';
import assert from 'node:assert/strict';
import { type ShortRow, canShorten, shorten } from './short.ts';
const L = (id: string, n: number, name: string, sets = 4, g: string | null = null): ShortRow => ({ id, position: n, exercise_name: name, group_label: g, sets, reps_min: 8, reps_max: 10, rest_s: 90, duration_s: null });
const day = [{ ...L('w', 0, 'Opwarming fietsen 10 min', 0), sets: null, reps_min: null, reps_max: null, rest_s: null, duration_s: 600 }, L('a', 1, 'Plank', 3), L('b', 2, 'Back squat'), L('c', 3, 'Bench press'), L('d', 4, 'Biceps curl', 3), L('e', 5, 'Face pull', 3)];
test('the big lifts stay, the rest waits', () => {
  const s = shorten(day), by = new Map(s.changes.map((c) => [c.id, c]));
  assert.ok(!by.get('b')?.skip && !by.get('c')?.skip); assert.equal(by.get('w')?.duration_s, 300);
  assert.ok(by.get('d')?.skip && by.get('e')?.skip); assert.ok(s.minutes <= 22, String(s.minutes));
});
test('at least two exercises, and supersets stay together', () => {
  const s = shorten([L('a', 1, 'Leg press', 5, 'A1'), L('b', 2, 'Lat pulldown', 5, 'A2'), L('c', 3, 'Hip thrust', 5), L('d', 4, 'Crunch', 3)]);
  const gone = new Set(s.changes.filter((c) => c.skip).map((c) => c.id));
  assert.ok(gone.size <= 2); assert.equal(gone.has('a'), gone.has('b'));
});
test('only when there is something to leave out', () => { assert.ok(canShorten(day, 60)); assert.ok(!canShorten(day, 25)); assert.ok(!canShorten(day.slice(0, 2), 60)); });

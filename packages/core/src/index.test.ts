import assert from 'node:assert/strict';
import { test } from 'node:test';
import { duration, e1rm, kg, pace, weekStart } from './index.ts';

test('e1rm matches the database formula', () => {
  assert.equal(e1rm(80, 5), 93.33);
  assert.equal(e1rm(85, 3), 93.5);
  assert.equal(e1rm(100, 1), 100);
  assert.equal(e1rm(100, 16), null);
  assert.equal(e1rm(0, 5), null);
});

test('duration and pace', () => {
  assert.equal(duration(1500), '25:00');
  assert.equal(duration(3725), '1:02:05');
  assert.equal(pace(5020, 1500), '4:59 /km');
  assert.equal(pace(5, 100), null);
});

test('kg formatting', () => {
  assert.equal(kg(93.5, 'nl'), '93,5');
  assert.equal(kg(null), '–');
});

test('weekStart gives the Monday of the week, Sunday included', () => {
  assert.equal(weekStart(new Date(2026, 10, 30)), '2026-11-30'); // Monday
  assert.equal(weekStart(new Date(2026, 11, 6)), '2026-11-30');  // Sunday
  assert.equal(weekStart(new Date(2027, 0, 1)), '2026-12-28');   // across the year
});

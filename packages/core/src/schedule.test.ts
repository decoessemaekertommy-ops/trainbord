import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fitDays, programDates, programStart } from './schedule.ts';

const week = (days: number[], weeks = 2) => Array.from({ length: weeks }, (_, w) => days.map((day, i) => ({ id: `${w + 1}-${i}`, week: w + 1, day, position: i }))).flat();
const fit = (p: number[], m: number[]) => [...fitDays(p, m).values()];

test('the workouts move to the days the athlete chose', () => {
  assert.deepEqual(fit([1, 3, 5], [2, 4, 6]), [2, 4, 6]);
  assert.deepEqual(fit([1, 3, 5], [1, 2, 4, 5, 6]).length, 3);
  assert.deepEqual(fit([1, 4], [1, 3, 7]), [1, 3]);
  assert.deepEqual(fit([1, 3, 5], []), [1, 3, 5]);   // nothing chosen: the program's own days
});
test('rest days stay where they can, and too few days are filled up', () => {
  const g = fit([1, 3, 5], [1, 2, 3, 5, 6]);
  assert.ok(g.every((d, i) => i === 0 || d - g[i - 1] > 1), String(g));
  const f = fit([1, 2, 4, 5], [3, 6]);
  assert.equal(new Set(f).size, 4); assert.ok(f.includes(3) && f.includes(6));
});
test('starting late in the week never puts several workouts on one day', () => {
  const s = week([1, 3, 5]);
  assert.equal(programStart('2026-12-25', s, [1, 3, 5]), '2026-12-28');   // a Friday: week 1 starts on Monday
  assert.equal(programStart('2026-12-28', s, [1, 3, 5]), '2026-12-28');
  assert.equal(programStart('2026-12-29', s, [2, 4, 6]), '2026-12-28');   // Tuesday, and all three days still come
  const d = programDates('2026-12-25', s, [1, 3, 6]);
  assert.deepEqual([...d.values()], ['2026-12-28', '2026-12-30', '2027-01-02', '2027-01-04', '2027-01-06', '2027-01-09']);
  assert.equal(new Set(d.values()).size, d.size);
});
test('two parts of one program day stay together, workouts without a day get their own', () => {
  const d = programDates('2026-12-28', [{ id: 'a', week: 1, day: 2, position: 0 }, { id: 'b', week: 1, day: 2, position: 1 }, { id: 'c', week: 1, day: 6 }], [3, 7]);
  assert.equal(d.get('a'), d.get('b')); assert.equal(d.get('c'), '2027-01-03');
  const n = programDates('2026-12-28', [{ id: 'a', week: 1, day: null, position: 0 }, { id: 'b', week: 1, day: null, position: 1 }], [2, 5]);
  assert.equal(new Set(n.values()).size, 2);
});

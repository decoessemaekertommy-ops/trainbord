import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gymCheck, insteadGym } from './gym-check.ts';
import { GYM_GOALS, GYM_WEEKS, type GymInput } from './strength-plan.ts';

const O: GymInput = { goal: 'muscle', level: 1, weeks: 12, days: [1, 3, 5], minutes: 60, gear: ['gym'], injuries: '' };
const l = (o: Partial<GymInput>, r?: Parameters<typeof gymCheck>[1]) => gymCheck({ ...O, ...o }, r).level;
test('weeks and time a week decide', () => {
  assert.deepEqual([4, 6, 8, 12].map((weeks) => l({ weeks })), ['no', 'tight', 'ample', 'ample']);
  assert.equal(l({ days: [1, 4] }), 'tight'); assert.equal(l({ days: [1, 4], minutes: 30 }), 'no');
  assert.equal(l({ goal: 'strength', weeks: 4 }), 'tight'); assert.equal(l({ goal: 'fit' }), 'ample');
  assert.equal(insteadGym({ ...O, weeks: 4 }), 8);
});
test('a race: the date and, for Hyrox, how far somebody runs now', () => {
  const h = { goal: 'hyrox' as const };
  assert.equal(l(h, { weeksLeft: 7, runKm: null }), 'no'); assert.equal(insteadGym({ ...O, ...h }, { weeksLeft: 7, runKm: null }), 6);
  assert.equal(l(h, { weeksLeft: 12, runKm: 1 }), 'no'); assert.equal(insteadGym({ ...O, ...h }, { weeksLeft: 12, runKm: 1 }), null);
  assert.equal(l(h, { weeksLeft: 14, runKm: 3 }), 'tight'); assert.equal(l(h, { weeksLeft: 14, runKm: 10 }), 'ample');
  assert.equal(l({ goal: 'muscle' }, { weeksLeft: 3, runKm: 1 }), 'ample');   // no race goal: the date does not count
});
test('always a reason', () => { for (const goal of GYM_GOALS) for (const weeks of GYM_WEEKS) assert.ok(gymCheck({ ...O, goal, weeks }).reasons.length); });

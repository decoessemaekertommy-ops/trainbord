import assert from 'node:assert/strict';
import { test } from 'node:test';
import { adjustTarget, describe, fromFeedback, fromReview, swapsFor, weekOf } from './adapt.ts';

const block = { from: '2026-12-14', until: '2027-01-25' };
const names = ['Back squat', 'Roemeense deadlift', 'Overhead press', 'Box jumps', 'Duurloop 6 km'];

test('weeks follow the block; the last kind holds; outside the block nothing', () => {
  const a = { ...block, weeks: ['deload', 'same'] as const };
  assert.equal(weekOf({ ...a, weeks: [...a.weeks] }, '2026-12-16'), 'deload');
  assert.equal(weekOf({ ...a, weeks: [...a.weeks] }, '2026-12-22'), 'same');
  assert.equal(weekOf({ ...a, weeks: [...a.weeks] }, '2027-01-20'), 'same');
  assert.equal(weekOf({ ...a, weeks: [...a.weeks] }, '2027-01-25'), null);
});

test('target changes: deload, lighter, progress, conditioning', () => {
  assert.deepEqual(adjustTarget({ sets: 4, reps_min: 5, load_kg: 100, rpe: 8 }, 'deload', 'same', false), { sets: 3, reps_min: 5, load_kg: 85, rpe: 6 });
  assert.deepEqual(adjustTarget({ sets: 3, reps_min: 8, load_pct_1rm: 70 }, 'lighter', 'same', false), { sets: 2, reps_min: 8, load_pct_1rm: 60 });
  assert.deepEqual(adjustTarget({ sets: 3, reps_min: 5, load_kg: 81 }, 'progress', 'same', false), { sets: 3, reps_min: 5, load_kg: 83 });
  assert.deepEqual(adjustTarget({ sets: 3, reps_min: 10, reps_max: 12 }, 'progress', 'same', false), { sets: 3, reps_min: 11, reps_max: 13 });
  assert.deepEqual(adjustTarget({ distance_m: 6000 }, 'same', 'more', true), { distance_m: 6600 });
  assert.deepEqual(adjustTarget({ sets: 6, duration_s: 180 }, 'deload', 'same', true), { sets: 5, duration_s: 160 });
  assert.deepEqual(adjustTarget({ sets: 1, reps_min: 5 }, 'deload', 'same', false), { sets: 1, reps_min: 5 });   // never below one set
});

test('a tired review: deload first, less conditioning; pain swaps the exercises that load it', () => {
  const p = fromReview({ recovery: 2, energy: 1, sleep: 4, strength: 'About the same', fitness: 'About the same', pain: 'Knie doet pijn bij diep zakken' }, block, names);
  assert.deepEqual(p.adjust?.weeks, ['deload', 'same']);
  assert.equal(p.adjust?.conditioning, 'less');
  assert.deepEqual(p.adjust?.swaps.map((s) => s.from), ['Back squat', 'Box jumps', 'Duurloop 6 km']);
  assert.ok(p.reasons.some((r) => /doctor or physio/.test(r)));
});

test('stronger and fit: heavier and longer; a review with nothing to change proposes nothing', () => {
  const p = fromReview({ recovery: 4, energy: 4, sleep: 4, strength: 'Stronger', fitness: 'Better' }, block, names);
  assert.deepEqual(p.adjust?.weeks, ['progress']);
  assert.equal(p.adjust?.conditioning, 'more');
  assert.equal(fromReview({ recovery: 3, strength: 'About the same', fitness: 'About the same' }, block, names).adjust, null);
});

test('no coach: two very hard sessions make next week lighter; pain swaps; three good sessions go heavier', () => {
  const T = '2026-12-14';
  const hard = fromFeedback([{ day: '2026-12-12', rpe: 9, feeling: 2, pain_area: '', pain_level: null }, { day: '2026-12-10', rpe: 10, feeling: 3, pain_area: '', pain_level: null }], T, names);
  assert.deepEqual(hard?.adjust.weeks, ['lighter']);
  assert.equal(hard?.adjust.until, '2026-12-21');
  const pain = fromFeedback([{ day: '2026-12-13', rpe: 6, feeling: 4, pain_area: 'Shoulder', pain_level: 4 }], T, names);
  assert.deepEqual(pain?.adjust.swaps, [{ from: 'Overhead press', to: 'Landmine press', zone: 'shoulder' }]);
  const good = fromFeedback([1, 3, 5].map((d) => ({ day: `2026-12-1${d - 1}`, rpe: 6, feeling: 4, pain_area: '', pain_level: null })), T, names);
  assert.deepEqual(good?.adjust.weeks, ['progress']);
  assert.equal(fromFeedback([], T, names), null);
});

test('swaps leave unrelated exercises alone and describe reads plainly', () => {
  assert.deepEqual(swapsFor(['Biceps curl', 'Bench press'], ['knee']), []);
  assert.equal(describe({ source: 'auto', from: '2026-12-14', until: '2026-12-21', weeks: ['lighter'], conditioning: 'less', swaps: [{ from: 'Box jumps', to: 'Glute bridge', zone: 'knee' }], note: '' }),
    'lighter: one set less and 10% less weight; Box jumps → Glute bridge');
});

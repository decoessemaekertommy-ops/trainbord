import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FORM, reviewSignals, answered, nextReview, reviewDue } from './assessment.ts';

test('first review 4 weeks after the intake, then every 6 weeks', () => {
  assert.equal(nextReview('intake', '2026-12-11'), '2027-01-08');
  assert.equal(nextReview('review', '2027-01-08'), '2027-02-19');
});

test('a review is due from 3 days before, unless one is already planned', () => {
  assert.equal(reviewDue('2026-12-14', '2026-12-11', false), true);
  assert.equal(reviewDue('2026-12-20', '2026-12-11', false), false);
  assert.equal(reviewDue('2026-12-01', '2026-12-11', false), true);
  assert.equal(reviewDue('2026-12-01', '2026-12-11', true), false);
  assert.equal(reviewDue(null, '2026-12-11', false), false);
});

test('every question has its own key', () => {
  for (const kind of ['intake', 'review', 'nutrition'] as const) {
    const keys = FORM[kind].flatMap((s) => s.fields.map((f) => f.key));
    assert.equal(new Set(keys).size, keys.length, kind);
  }
  assert.deepEqual(answered('review', { progress: 4, plan: '  ', hard: 'Time' }), { done: 2, total: 17 });
});

test('old review keys still exist, so earlier reviews open with all their answers', () => {
  const keys = new Set(FORM.review.flatMap((s) => s.fields.map((f) => f.key)));
  for (const k of ['progress', 'motivation', 'went_well', 'hard', 'pain', 'retest', 'goal_status', 'new_goal', 'plan']) assert.ok(keys.has(k), k);
});

test('a review with low recovery, energy or sleep counts as tired', () => {
  assert.deepEqual(reviewSignals({ recovery: 2, energy: 4, sleep: 1 }), { tired: true, reasons: ['slow recovery', 'bad sleep'] });
  assert.deepEqual(reviewSignals({ recovery: 3, energy: 3 }), { tired: false, reasons: [] });
  assert.deepEqual(reviewSignals({ progress: 1 }), { tired: false, reasons: [] });   // an old review says nothing
});

test('a nutrition talk is followed up after 4 weeks', () => {
  assert.equal(nextReview('nutrition', '2026-12-11'), '2027-01-08');
});

import { CHECK_SEP, SCREENING, checked, track } from './assessment.ts';

test('the screening has its own schedule and keeps ticked options as one string', () => {
  assert.equal(track('screening'), 'screening');
  assert.equal(nextReview('screening', '2026-12-16'), '2027-01-27');
  assert.deepEqual(checked(['Feet turn out', 'Heels come up'].join(CHECK_SEP)), ['Feet turn out', 'Heels come up']);
  assert.deepEqual(checked(''), []);
  const keys = SCREENING.flatMap((s) => s.fields.map((f) => f.key));
  assert.equal(new Set(keys).size, keys.length);
  for (const f of SCREENING.flatMap((s) => s.fields)) if (f.type === 'checks') assert.ok(f.options.every((o) => !o.includes(CHECK_SEP)));
});

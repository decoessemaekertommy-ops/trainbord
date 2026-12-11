import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FORM, answered, nextReview, reviewDue } from './assessment.ts';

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
  assert.deepEqual(answered('review', { progress: 4, plan: '  ', hard: 'Time' }), { done: 2, total: 9 });
});

test('a nutrition talk is followed up after 4 weeks', () => {
  assert.equal(nextReview('nutrition', '2026-12-11'), '2027-01-08');
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Feedback, daysLeft, feedbackFlags, painAdvice } from './feedback.ts';
import { suggestLoad } from './progression.ts';

const now = new Date('2026-12-10T12:00:00');
const s = (daysAgo: number, f: Partial<Feedback>): Feedback => ({ rpe: null, feeling: null, pain_area: '', pain_level: null, at: new Date(now.getTime() - daysAgo * 864e5).toISOString(), ...f });

test('pain in the last week is flagged, the newest report counts; older pain is not', () => {
  const f = feedbackFlags([s(1, { pain_area: 'Knee', pain_level: 6 }), s(3, { pain_area: 'Shoulder', pain_level: 3 }), s(2, {})], now);
  assert.deepEqual(f.pain && { area: f.pain.area, level: f.pain.level }, { area: 'Knee', level: 6 });
  assert.equal(feedbackFlags([s(9, { pain_area: 'Knee', pain_level: 8 })], now).pain, null);
  assert.equal(feedbackFlags([s(1, { pain_area: 'Knee', pain_level: 0 })], now).pain, null);
});

test('three very hard sessions in a row suggest a lighter week; one easier session breaks the streak', () => {
  assert.equal(feedbackFlags([s(1, { rpe: 9 }), s(3, { rpe: 9.5 }), s(5, { rpe: 10 })], now).lighterWeek, true);
  const broken = feedbackFlags([s(1, { rpe: 9 }), s(3, { rpe: 7 }), s(5, { rpe: 10 }), s(7, { rpe: 9 })], now);
  assert.equal(broken.hardStreak, 1); assert.equal(broken.lighterWeek, false);
  // sessions without a rating are skipped, not counted as easy
  assert.equal(feedbackFlags([s(1, { rpe: 9 }), s(2, {}), s(3, { rpe: 9 }), s(5, { rpe: 9 })], now).hardStreak, 3);
});

test('bad days in the last week are counted', () => {
  assert.equal(feedbackFlags([s(1, { feeling: 1 }), s(2, { feeling: 2 }), s(3, { feeling: 4 }), s(10, { feeling: 1 })], now).lowFeeling, 2);
});

test('pain advice never names a cause and sends severe pain to a professional', () => {
  for (const l of [1, 4, 7, 10]) assert.doesNotMatch(painAdvice(l), /tendin|strain|sprain|\btear|injury is|you have (a|an)\b/i);
  assert.match(painAdvice(8), /doctor or physiotherapist/);
});

test('days left in a program', () => {
  assert.equal(daysLeft('2026-10-01', 12, new Date('2026-12-10T08:00:00')), 14);   // ends 24 Dec
  assert.equal(daysLeft('2026-09-01', 12, new Date('2026-12-10T08:00:00')), -16);
});

test('a session that felt maximal holds the weight even when all reps were done', () => {
  const t = { sets: 3, reps_min: 8, reps_max: 8 };
  const sets = [1, 2, 3].map(() => ({ load_kg: 60, reps: 8, completed: true }));
  assert.equal(suggestLoad('Back squat', t, { target: t, sets }, null)?.kind, 'up');
  const hard = suggestLoad('Back squat', t, { target: t, sets, sessionRpe: 9.5 }, null);
  assert.equal(hard?.kind, 'same'); assert.equal(hard?.kg, 60); assert.match(hard!.why, /RPE 9\.5/);
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type WatchDay, watchReadiness } from './recovery.ts';

const day = (n: number) => `2026-12-${String(n).padStart(2, '0')}`;
const normal: WatchDay[] = Array.from({ length: 10 }, (_, i) => ({ day: day(i + 1), sleep_minutes: 450, resting_hr: 50, hrv_ms: 60 }));

test('no watch data today: no score', () => {
  assert.equal(watchReadiness(null, normal), null);
  assert.equal(watchReadiness({ day: day(11), sleep_minutes: null, resting_hr: null, hrv_ms: null }, normal), null);
});

test('a normal day with a good night is ready to go', () => {
  const r = watchReadiness({ day: day(11), sleep_minutes: 480, resting_hr: 50, hrv_ms: 61 }, normal)!;
  assert.equal(r.score, 100);
  assert.equal(r.advice.level, 'go');
  assert.equal(r.baselineDaysLeft, 0);
});

test('low HRV and a high resting heart rate after a short night: take it easy', () => {
  const r = watchReadiness({ day: day(11), sleep_minutes: 300, resting_hr: 58, hrv_ms: 45 }, normal)!;
  assert.ok(r.score < 45, String(r.score));
  assert.equal(r.advice.level, 'easy');
  assert.ok(r.advice.tips.some((t) => /HRV/.test(t)));
});

test('the athlete is compared with their own normal, not with others', () => {
  const lowHrvPerson = normal.map((d) => ({ ...d, hrv_ms: 25, resting_hr: 70 }));
  const r = watchReadiness({ day: day(11), sleep_minutes: 480, resting_hr: 70, hrv_ms: 25 }, lowHrvPerson)!;
  assert.equal(r.score, 100);
});

test('the first days only sleep counts, while the normal is being learned', () => {
  const r = watchReadiness({ day: day(3), sleep_minutes: 480, resting_hr: 80, hrv_ms: 10 }, normal.slice(0, 2))!;
  assert.deepEqual(r.parts.map((p) => p.key), ['sleep']);
  assert.ok(r.baselineDaysLeft > 0);
  assert.equal(r.score, 100);
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { RECOVERY_ROUTINES, advice, load, readinessScore, restAdvice, watchReadiness } from './recovery.ts';

const R = (o: Partial<Parameters<typeof readinessScore>[0]>) => ({ sleep_hours: null, sleep_quality: null, energy: null, soreness: null, stress: null, ...o });

test('the score runs from 0 to 100 and needs at least one answer', () => {
  assert.equal(readinessScore(R({})), null);
  assert.equal(readinessScore(R({ sleep_hours: 9, sleep_quality: 5, energy: 5, soreness: 1, stress: 1 })), 100);
  assert.equal(readinessScore(R({ sleep_hours: 3, sleep_quality: 1, energy: 1, soreness: 5, stress: 5 })), 0);
  assert.equal(readinessScore(R({ energy: 3 })), 50);
});

test('the advice follows the score', () => {
  assert.equal(advice(R({ sleep_hours: 8, sleep_quality: 4, energy: 4, soreness: 2 }))?.level, 'go');
  assert.equal(advice(R({ sleep_hours: 6.5, sleep_quality: 3, energy: 3, soreness: 3 }))?.level, 'steady');
  assert.equal(advice(R({ sleep_hours: 5, sleep_quality: 2, energy: 1, soreness: 5 }))?.level, 'easy');
});

test('short sleep and heavy soreness get their own tip; pain always points to the coach or a doctor', () => {
  const a = advice(R({ sleep_hours: 5, soreness: 5 }))!;
  assert.ok(a.tips.some((t) => t.startsWith('Short night')));
  assert.ok(a.tips.some((t) => t.startsWith('Very sore')));
  assert.ok(a.tips.at(-1)!.includes('doctor'));
});

test('load counts the last 7 days and the days in a row', () => {
  const done = [
    { day: '2026-12-03', minutes: 60 }, { day: '2026-12-02', minutes: 45 }, { day: '2026-12-01', minutes: 30 },
    { day: '2026-11-29', minutes: 50 }, { day: '2026-11-20', minutes: 90 },
  ];
  assert.deepEqual(load(done, '2026-12-03'), { sessions: 4, minutes: 185, streak: 3 });
  // nothing yet today: the streak counts from yesterday
  assert.equal(load(done.slice(1), '2026-12-03').streak, 2);
  assert.equal(load([], '2026-12-03').streak, 0);
});

test('every recovery routine adds up to about its minutes', () => {
  for (const w of RECOVERY_ROUTINES) {
    const s = w.exercises.reduce((a, e) => a + (e.target.duration_s ?? 0), 0);
    assert.ok(Math.abs(s / 60 - w.minutes) <= 1, `${w.title}: ${s / 60} min`);
  }
});

test('Bella advises rest only when the body asks for it', () => {
  const day = (i: number) => `2026-12-${String(i).padStart(2, '0')}`;
  const past = Array.from({ length: 14 }, (_, i) => ({ day: day(i + 1), sleep_minutes: 450, resting_hr: 55, hrv_ms: 60 }));
  const on = (x: { sleep_minutes: number | null; resting_hr: number | null; hrv_ms: number | null }) => watchReadiness({ day: day(20), ...x }, past);
  assert.equal(restAdvice(on({ sleep_minutes: 460, resting_hr: 55, hrv_ms: 61 }), 2), null);
  assert.equal(restAdvice(on({ sleep_minutes: 330, resting_hr: 62, hrv_ms: 47 }), 2)?.kind, 'rest');
  assert.equal(restAdvice(on({ sleep_minutes: 460, resting_hr: 57, hrv_ms: 56 }), 2), null);   // a little lower is normal
  assert.equal(restAdvice(watchReadiness({ day: day(20), sleep_minutes: 300, resting_hr: null, hrv_ms: null }, past), 1)?.kind, 'light');   // one short night
  assert.equal(restAdvice(null, 6)?.kind, 'rest');   // also without a watch
  assert.equal(restAdvice(null, 5), null);
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bestPerDay, kmPerWeek, lastWeeks, sessionsPerWeek, weekStreak } from './stats.ts';

const NOW = new Date(2026, 11, 3, 12);   // Thursday 3 December 2026

test('last weeks end with this week, Mondays, oldest first', () => {
  assert.deepEqual(lastWeeks(3, NOW), ['2026-11-16', '2026-11-23', '2026-11-30']);
});

test('sessions are counted per week under their discipline; older ones fall off', () => {
  const s = sessionsPerWeek([
    { at: '2026-12-01T18:00:00', kind: 'strength' }, { at: '2026-12-02T07:00:00', kind: 'run' }, { at: '2026-12-02T19:00:00', kind: 'conditioning' },
    { at: '2026-11-24T18:00:00', kind: 'mobility' }, { at: '2026-10-01T18:00:00', kind: 'strength' },
  ], 3, NOW);
  assert.deepEqual(s, [
    { week: '2026-11-16', strength: 0, run: 0, other: 0 },
    { week: '2026-11-23', strength: 0, run: 0, other: 1 },
    { week: '2026-11-30', strength: 2, run: 1, other: 0 },
  ]);
});

test('week streak counts back from this week, or from last week while this one is empty', () => {
  const w = (t: number[]) => t.map((total, i) => ({ week: String(i), total }));
  assert.equal(weekStreak(w([1, 0, 2, 3, 1])), 3);
  assert.equal(weekStreak(w([2, 2, 1, 0])), 3);
  assert.equal(weekStreak(w([2, 0, 0])), 0);
  assert.equal(weekStreak(w([])), 0);
});

test('best value per day, sorted', () => {
  assert.deepEqual(bestPerDay([
    { at: '2026-12-02T18:00:00Z', value: 100 }, { at: '2026-11-28T18:00:00Z', value: 95 }, { at: '2026-12-02T18:30:00Z', value: 102.5 },
  ]), [{ day: '2026-11-28', value: 95 }, { day: '2026-12-02', value: 102.5 }]);
});

test('running kilometres per week', () => {
  assert.deepEqual(kmPerWeek([{ at: '2026-12-01T07:00:00', m: 5000 }, { at: '2026-12-03T07:00:00', m: 8250 }, { at: '2026-11-25T07:00:00', m: 10000 }], 2, NOW),
    [{ week: '2026-11-23', km: 10 }, { week: '2026-11-30', km: 13.3 }]);
});

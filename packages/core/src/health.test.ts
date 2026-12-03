import assert from 'node:assert/strict';
import { test } from 'node:test';
import { averagePerDay, clamp, hm, localDay, sleepPerDay, workoutOut } from './health.ts';

process.env.TZ = 'Europe/Brussels';
const at = (d: string) => new Date(d).toISOString();

test('sleep counts on the day you wake up, without time awake or in bed', () => {
  const m = sleepPerDay([
    { value: 0, startDate: at('2026-12-03T23:00:00+01:00'), endDate: at('2026-12-04T03:00:00+01:00'), sleepState: 'asleep', sourceId: 'watch' },
    { value: 0, startDate: at('2026-12-04T03:00:00+01:00'), endDate: at('2026-12-04T03:20:00+01:00'), sleepState: 'awake', sourceId: 'watch' },
    { value: 0, startDate: at('2026-12-04T03:20:00+01:00'), endDate: at('2026-12-04T06:40:00+01:00'), sleepState: 'deep', sourceId: 'watch' },
    { value: 0, startDate: at('2026-12-03T22:30:00+01:00'), endDate: at('2026-12-04T07:00:00+01:00'), sleepState: 'inBed', sourceId: 'phone' },
  ]);
  assert.equal(m.get('2026-12-04'), 440);
  assert.equal(m.size, 1);
});

test('sleep from two sources is not added up', () => {
  const m = sleepPerDay([
    { value: 0, startDate: at('2026-12-03T23:00:00+01:00'), endDate: at('2026-12-04T06:00:00+01:00'), sleepState: 'asleep', sourceId: 'watch' },
    { value: 0, startDate: at('2026-12-03T23:30:00+01:00'), endDate: at('2026-12-04T06:00:00+01:00'), sleepState: 'asleep', sourceId: 'phone' },
  ]);
  assert.equal(m.get('2026-12-04'), 420);
});

test('Health Connect sleep sessions use their stages', () => {
  const m = sleepPerDay([{ value: 480, startDate: at('2026-12-03T23:00:00+01:00'), endDate: at('2026-12-04T07:00:00+01:00'),
    stages: [{ stage: 'light', durationMinutes: 200 }, { stage: 'deep', durationMinutes: 90 }, { stage: 'rem', durationMinutes: 100 }, { stage: 'awake', durationMinutes: 30 }] }]);
  assert.equal(m.get('2026-12-04'), 390);
});

test('HRV readings are averaged per day', () => {
  const m = averagePerDay([
    { value: 60, startDate: at('2026-12-04T02:00:00+01:00'), endDate: at('2026-12-04T02:01:00+01:00') },
    { value: 70, startDate: at('2026-12-04T05:00:00+01:00'), endDate: at('2026-12-04T05:01:00+01:00') },
    { value: 50, startDate: at('2026-12-03T05:00:00+01:00'), endDate: at('2026-12-03T05:01:00+01:00') },
  ]);
  assert.equal(m.get('2026-12-04'), 65);
  assert.equal(m.get('2026-12-03'), 50);
});

test('a workout gets its heart rate and safe values', () => {
  const w = workoutOut({ workoutType: 'running', startDate: at('2026-12-04T18:00:00+01:00'), endDate: at('2026-12-04T18:45:00+01:00'),
    totalDistance: 8210.4, totalEnergyBurned: -3, sourceName: 'Apple Watch', platformId: 'ABC' }, [140, 150, 172]);
  assert.deepEqual([w.id, w.distance_m, w.kcal, w.avg_hr, w.max_hr], ['ABC', 8210, null, 154, 172]);
  assert.equal(workoutOut({ workoutType: 'yoga', startDate: 'x', endDate: 'y' }, []).id, 'x|yoga');
});

test('small helpers', () => {
  assert.equal(clamp(151, 20, 150), null);
  assert.equal(clamp(52.4, 20, 150), 52);
  assert.equal(hm(440), '7 h 20');
  assert.equal(localDay(at('2026-12-03T23:30:00Z')), '2026-12-04');
});

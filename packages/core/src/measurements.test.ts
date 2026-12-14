import assert from 'node:assert/strict';
import { test } from 'node:test';
import { changes, fromRow, parseValue, signed, toTarget, wins } from './measurements.ts';

test('a row keeps known girths and drops empty or unknown ones', () => {
  const m = fromRow({ measured_on: '2026-12-01', weight_kg: '82.40', extra: { waist_cm: 90, hips_cm: '', other: 5, arm_cm: '34.5' } });
  assert.deepEqual(m, { on: '2026-12-01', weight_kg: 82.4, girths: { waist_cm: 90, arm_cm: 34.5 } });
  assert.equal(fromRow({ measured_on: '2026-12-01', weight_kg: null }).weight_kg, null);
});

test('typed values accept a comma and are checked against the range', () => {
  assert.deepEqual(parseValue(' 82,46 ', [20, 400]), { value: 82.5 });
  assert.deepEqual(parseValue('', [20, 400]), { value: null });
  assert.equal(parseValue('4', [20, 400]).error, 'Between 20 and 400.');
  assert.equal(parseValue('abc', [20, 400]).error, 'Between 20 and 400.');
});

test('each measure compares with its own previous value, even when a later check skipped it', () => {
  const c = changes([
    { on: '2026-12-01', weight_kg: 80, girths: { waist_cm: 92 } },
    { on: '2026-09-01', weight_kg: 84, girths: { waist_cm: 96 } },
    { on: '2026-10-15', weight_kg: 82, girths: {} },
  ]);
  const w = c.find((x) => x.key === 'weight_kg')!;
  assert.deepEqual([w.now, w.before, w.diff, w.since, w.first, w.fromFirst], [80, 82, -2, '2026-10-15', 84, -4]);
  const waist = c.find((x) => x.key === 'waist_cm')!;
  assert.deepEqual([waist.now, waist.before, waist.diff, waist.first], [92, 96, -4, null]);   // only two points: no separate start
  assert.equal(c.length, 2);
});

test('a single measurement has no change yet', () => {
  const [w] = changes([{ on: '2026-12-01', weight_kg: 80, girths: {} }]);
  assert.equal(w.before, null);
  assert.equal(w.diff, null);
});

test('target weight in words, both directions', () => {
  assert.equal(toTarget(82, 78), '4 kg above the target.');
  assert.equal(toTarget(70.5, 75), '4,5 kg below the target.');
  assert.equal(toTarget(75.2, 75), 'At the target weight.');
  assert.equal(toTarget(null, 75), null);
});

test('signed numbers use a real minus sign and a decimal comma', () => {
  assert.equal(signed(-1.44), '−1,4');
  assert.equal(signed(0.5), '+0,5');
  assert.equal(signed(0), '0');
});

test('progress beyond the scale: records, sessions and distance', () => {
  const w = wins({ records: [{ exercise_name: 'Back squat' }, { exercise_name: 'Back squat' }, { exercise_name: 'Bench press' }], sessions: 18, weeks: 6, runKm: 42.4, prevSessions: 12 });
  assert.deepEqual(w, ['3 personal records: Back squat, Bench press.', '18 sessions in 6 weeks, 3 a week (6 more than the period before).', '42 km run.']);
  assert.deepEqual(wins({ records: [], sessions: 0, weeks: 6, runKm: 0 }), []);
});

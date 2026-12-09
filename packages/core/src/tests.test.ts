import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TESTS, compare, formatResult, parseResult, testByKey, testFor } from './tests.ts';

test('the test exercises in the programs are recognised', () => {
  for (const [name, k] of [['Test: sprint 10 m', 'sprint_10m'], ['Test: sprint 30 m', 'sprint_30m'], ['Test: verspringen uit stand', 'long_jump'],
    ['Test: verticale sprong (muurtest)', 'vertical_jump'], ['Test: aanloopsprong (3 passen)', 'approach_jump'], ['Test: 5-10-5 shuttle', 'shuttle_5105'],
    ['Test: T-test', 't_test'], ['4× 1 km lopen + station 1 tot 4', 'hyrox_half_1'], ['4× 1 km lopen + station 5 tot 8', 'hyrox_half_2'],
    ['8× 1 km lopen + alle 8 stations', 'hyrox_full']] as const) assert.equal(testFor(name)?.k, k, name);
  assert.equal(testFor('Sprint 10 m vanuit 3-puntsstart'), null, 'a training sprint is no test');
  assert.equal(new Set(TESTS.map((t) => t.k)).size, TESTS.length);
  for (const t of TESTS) assert.match(t.k, /^[a-z0-9_]{2,40}$/, 'fits the database');
});

test('results are read the way people write them', () => {
  const hx = testByKey('hyrox_full')!, sp = testByKey('sprint_10m')!, lj = testByKey('long_jump')!;
  assert.equal(parseResult(hx, '1:12:30'), 4350);
  assert.equal(parseResult(testByKey('run_5k')!, '27:30'), 1650);
  assert.equal(parseResult(sp, '2,05'), 2.05);
  assert.equal(parseResult(lj, '215'), 215);
  for (const bad of ['', 'abc', '-3', '0', '12:75', '1:2:3:4']) assert.equal(parseResult(hx, bad), null, bad);
  assert.equal(formatResult(hx, 4350), '1:12:30');
  assert.equal(formatResult(testByKey('run_5k')!, 1650), '27:30');
  assert.equal(formatResult(sp, 2.05), '2,05 s');
});

test('better means faster for times and further or higher for jumps', () => {
  const sp = testByKey('sprint_10m')!, lj = testByKey('long_jump')!;
  const c = compare(sp, [{ value: 1.92, measured_on: '2026-12-01' }, { value: 2.05, measured_on: '2026-10-01' }])!;
  assert.equal(c.first, 2.05); assert.equal(c.last, 1.92); assert.ok(c.better); assert.equal(c.pct, -6.3);
  assert.ok(compare(lj, [{ value: 200, measured_on: '2026-10-01' }, { value: 215, measured_on: '2026-12-01' }])!.better);
  assert.equal(compare(lj, [{ value: 200, measured_on: '2026-10-01' }]), null);
});

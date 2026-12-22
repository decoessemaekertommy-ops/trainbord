import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TESTS, compare, plankBand, formatResult, guessFocus, inTestOrder, parseResult, suggestTests, testByKey, testFor, unsuitable } from './tests.ts';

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

import { TEST_GROUPS, cooperVo2, hangPercentile, insights, rockportVo2 } from './tests.ts';

test('every test has a group, and the groups hold all tests once', () => {
  assert.equal(TEST_GROUPS.flatMap((g) => g.tests).length, TESTS.length);
  assert.ok(TESTS.every((t) => t.group));
  assert.equal(new Set(TESTS.map((t) => t.k)).size, TESTS.length);
  assert.ok(TESTS.every((t) => /^[a-z0-9_]{2,40}$/.test(t.k)), 'keys fit the database check');
});

test('Cooper VO2max follows (m − 505) / 45', () => {
  assert.equal(cooperVo2(2800), 51);
  assert.equal(cooperVo2(2300), 39.9);
});

test('Rockport VO2max needs weight, age and sex, and corrects under 30', () => {
  assert.equal(rockportVo2(900, 130, {}), null);
  const v40 = rockportVo2(900, 130, { sex: 'male', age: 40, weightKg: 80 })!;
  // 132.853 − 0.0769·176.37 − 0.3877·40 + 6.315 − 3.2649·15 − 0.1565·130
  assert.equal(v40, 40.8);
  const v25 = rockportVo2(900, 130, { sex: 'female', age: 25, weightKg: 60 })!;
  assert.ok(v25 > 0 && v25 < 50);
});

test('flexed arm hang percentiles come from the table', () => {
  assert.equal(hangPercentile(30, 'male'), 50);
  assert.equal(hangPercentile(29, 'female'), 90);
  assert.equal(hangPercentile(10, 'x'), null);
});

test('insights: side bridge ratio, star excursion difference, relative 1RM', () => {
  const day = '2026-12-01';
  const r = (value: number) => [{ value, measured_on: day }];
  const out = insights({ side_bridge_r: r(60), side_bridge_l: r(50), sebt_ant_r: r(70), sebt_ant_l: r(64), bench_1rm: r(80), cooper: r(2800) }, { weightKg: 80 });
  const by = Object.fromEntries(out.map((x) => [x.k, x]));
  assert.equal(by.side_bridge.flag, 'watch');
  assert.equal(by.side_bridge.vars!.r, '1,2');
  assert.equal(by.sebt.flag, 'watch');
  assert.equal(by.bench_1rm.vars!.v, '1');
  assert.equal(by.cooper.vars!.v, '51');
  const even = insights({ side_bridge_r: r(50), side_bridge_l: r(50) }, {});
  assert.equal(even[0].flag, 'ok');
});


test('the focus is guessed from the goal and the sport', () => {
  assert.equal(guessFocus('fitness', 'Ik wil 8 kg afvallen'), 'health');
  assert.equal(guessFocus('running', 'Een halve marathon lopen'), 'endurance');
  assert.equal(guessFocus('team_sport', ''), 'speed');
  assert.equal(guessFocus('strength', 'Sterkere schouders'), 'strength');
  assert.equal(guessFocus('other', ''), 'fitness');
});

test('suggested tests fit the client: submaximal after a yes in the health check, no 1RM for a beginner', () => {
  assert.deepEqual(suggestTests('health', { level: 'beginner' }), ['plank', 'side_bridge_r', 'side_bridge_l', 'push_ups', 'ymca_hr']);
  const strong = suggestTests('strength', { level: 'advanced' });
  assert.ok(strong.includes('bench_1rm') && strong.includes('squat_1rm'));
  const beginner = suggestTests('strength', { level: 'beginner' });
  assert.ok(!beginner.includes('bench_1rm') && !beginner.includes('squat_1rm') && beginner.includes('push_ups'));
  const run = suggestTests('endurance', { level: 'intermediate', healthYes: true, doctorOk: false });
  assert.ok(!run.includes('cooper') && run.includes('ymca_hr'));
  assert.ok(suggestTests('endurance', { level: 'intermediate', healthYes: true, doctorOk: true }).includes('cooper'));
  assert.ok(!suggestTests('speed', { level: 'advanced', healthYes: true }).some((k) => ['sprint_10m', 't_test', 'long_jump', 'vertical_jump'].includes(k)));
});

test('a reason when a test does not fit', () => {
  const cooper = TESTS.find((t) => t.k === 'cooper')!;
  assert.match(unsuitable(cooper, { healthYes: true }) ?? '', /doctor/);
  assert.match(unsuitable(cooper, { age: 70 }) ?? '', /65/);
  assert.equal(unsuitable(cooper, { level: 'beginner' }), null);
});

test('tests are taken in a safe order: balance and core first, cardio last', () => {
  assert.deepEqual(inTestOrder(['cooper', 'push_ups', 'plank', 'bess', 'push_ups']), ['bess', 'plank', 'push_ups', 'cooper']);
});

test('prone bridge: the percentile band from the reference table', () => {
  assert.deepEqual(plankBand(76, 'male', false), { lo: 20, hi: 30 });   // the example in the syllabus portfolio
  assert.deepEqual(plankBand(50, 'male', false), { lo: 10, hi: 20 });
  assert.deepEqual(plankBand(40, 'male', false), { lo: null, hi: 10 });
  assert.deepEqual(plankBand(240, 'male', true), { lo: 90, hi: null });
  assert.deepEqual(plankBand(76, 'female', true), { lo: 40, hi: 50 });
  assert.equal(plankBand(76, null, false), null);
  const n = insights({ plank: [{ value: 76, measured_on: '2026-12-22' }] }, { sex: 'male', sporter: false });
  assert.equal(n[0].text, 'Prone bridge {s} s: between percentile {lo} and {hi} for {g}.');
  assert.equal(n[0].vars?.g, 'men who are not athletes');
  assert.equal(n[0].flag, 'watch');
});

test('side bridge: which side is weaker', () => {
  const n = insights({ side_bridge_r: [{ value: 36.37, measured_on: '2026-12-22' }], side_bridge_l: [{ value: 55.21, measured_on: '2026-12-22' }] }, {});
  assert.match(n[0].text, /right side is weaker/);
  assert.equal(n[0].vars?.r, '0,66');
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dropOff } from './dropoff.ts';

const day = (ago: number) => new Date(Date.parse('2026-12-29T12:00Z') - ago * 864e5).toISOString().slice(0, 10);
const T = '2026-12-29';

test('somebody who trained twice a week and stopped', () => {
  const r = dropOff([15, 18, 22, 25, 29, 32, 36, 39].map(day), T);
  assert.deepEqual(r, { kind: 'stopped', usual: 4, recent: 0, since: 15 });
});
test('from three a week to one in two weeks', () => {
  const r = dropOff([6, 15, 17, 19, 22, 24, 26, 29, 31, 33, 36, 38, 40].map(day), T);
  assert.equal(r?.kind, 'less'); assert.equal(r?.recent, 1);
});
test('no signal: still going, new, or never weekly', () => {
  assert.equal(dropOff([1, 4, 8, 11, 15, 18, 22, 25, 29, 32].map(day), T), null);
  assert.equal(dropOff([16, 20].map(day), T), null);
  assert.equal(dropOff([], T), null);
  assert.equal(dropOff([15, 30, 40, 50, 60].map(day), T), null);
});
test('once a week, one training missed is not a signal', () => assert.equal(dropOff([3, 17, 24, 31, 38, 45, 52].map(day), T), null));

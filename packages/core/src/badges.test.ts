import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type DoneSession, badges, lastBadge, nextBadge, weeksNow } from './badges.ts';

const s = (day: string, kg = 0, prs = 0): DoneSession => ({ id: `w-${day}`, day, kg, prs });
const has = (l: ReturnType<typeof badges>['list'], k: string) => l.find((b) => b.key === k)!;

test('no training, no badge; the first one earns the first step', () => {
  assert.ok(badges([]).list.every((b) => !b.day));
  assert.equal(lastBadge(badges([]).list), null);
  assert.equal(nextBadge(badges([]).list, badges([]).now)!.key, 'trainings-1');
  assert.equal(has(badges([s('2026-12-01')]).list, 'trainings-1').session, 'w-2026-12-01');
});

test('a badge belongs to the training that reached the goal', () => {
  const days = Array.from({ length: 6 }, (_, i) => s(`2026-12-0${i + 1}`, 300, i === 3 ? 1 : 0));
  const { list, now } = badges(days);
  assert.equal(has(list, 'trainings-5').day, '2026-12-05');
  assert.equal(has(list, 'kilos-1000').day, '2026-12-04');
  assert.equal(has(list, 'records-1').day, '2026-12-04');
  assert.equal(has(list, 'trainings-10').day, null);
  assert.equal(now.kilos, 1800);
});

test('weeks in a row need 2 trainings each; a missed week starts again, an earned badge stays', () => {
  const two = [s('2026-11-02'), s('2026-11-04'), s('2026-11-09'), s('2026-11-12')];
  assert.equal(has(badges(two).list, 'weeks-2').day, '2026-11-12');
  assert.equal(has(badges([s('2026-11-02'), s('2026-11-04'), s('2026-11-09')]).list, 'weeks-2').day, null);
  const gap = [...two, s('2026-11-23'), s('2026-11-24')];
  assert.equal(badges(gap).now.weeks, 1);
  assert.equal(has(badges(gap).list, 'weeks-2').day, '2026-11-12');
  const thin = [s('2026-11-02'), s('2026-11-04'), s('2026-11-09'), s('2026-11-16'), s('2026-11-17')];   // the middle week had one
  assert.equal(badges(thin).now.weeks, 1);
});

test('the run as it stands today', () => {
  const two = [s('2026-11-02'), s('2026-11-04'), s('2026-11-09'), s('2026-11-12')];
  assert.equal(weeksNow(two, '2026-11-14'), 2);
  assert.equal(weeksNow(two, '2026-11-18'), 2);   // this week still runs
  assert.equal(weeksNow(two, '2026-11-24'), 0);
  assert.equal(weeksNow([...two, s('2026-11-16')], '2026-11-17'), 2);
  assert.equal(weeksNow([...two, s('2026-11-16')], '2026-11-24'), 0);
});

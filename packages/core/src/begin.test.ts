import assert from 'node:assert/strict';
import { test } from 'node:test';
import { beginFrom } from './begin.ts';
import { gainsOf } from './gains.ts';
import { GYM_GOALS, GYM_WEEKS, type GymInput, OWN_START, gymPlan } from './strength-plan.ts';

const day = (n: number) => new Date(Date.parse('2026-12-30T12:00:00Z') - n * 864e5).toISOString().slice(0, 10);
const run = (from: number, to: number, pain: number | null = null) => Array.from({ length: Math.floor((from - to) / 3) + 1 }, (_, i) => ({ at: day(from - i * 3), pain }));
const base: GymInput = { goal: 'strength', level: 2, weeks: 12, days: [1, 3, 5], minutes: 60, gear: ['gym'], injuries: '' };
const testWeeks = (o: Partial<GymInput>) => gymPlan({ ...base, ...o }).weeks.filter((w) => w.test).map((w) => w.week);

test('the start follows what somebody did lately', () => {
  assert.equal(beginFrom([], day(0)), null);
  assert.equal(beginFrom(run(6, 0), day(0)), null);                       // a week of training is no base
  assert.equal(beginFrom(run(60, 3), day(0))?.begin, 'on');
  assert.equal(beginFrom(run(90, 30), day(0))?.begin, 'base');            // a month without training
  assert.equal(beginFrom([...run(60, 6), { at: day(3), pain: 5 }], day(0))?.begin, 'base');
  assert.equal(beginFrom([...run(60, 6), { at: day(3), pain: 4 }], day(0))?.begin, 'on');
  assert.equal(beginFrom([{ at: day(40), pain: 7 }, ...run(39, 3)], day(0))?.begin, 'on');   // old pain does not count
});
test('building on: one calm week, no whole base again; heavy or explosive work still never comes first', () => {
  for (const goal of GYM_GOALS) for (const level of [1, 2, 3] as const) for (const weeks of GYM_WEEKS) for (const begin of ['on', 'base', null] as const) {
    const w = gymPlan({ ...base, goal, level, weeks, begin }).weeks, at = `${goal} ${level} ${weeks} ${begin}`;
    assert.equal(w.length, weeks, at); assert.ok(w[0].phase <= 3 && (w.find((x) => x.phase !== 1)?.phase ?? 1) <= 3, at);
    if (OWN_START.includes(goal)) continue;
    if (begin === 'on') { assert.equal(w[0].phase, 1, at); assert.ok(w[0].light, at); assert.notEqual(w[1].phase, 1, at); assert.ok(w[0].sets < w[1].sets, at); }
    if (begin === 'base') assert.ok(w[0].phase === 1 && w[2].phase === 1 && !w[0].light, at);
  }
});
test('a test only for the goal strength; from 55 and all the others simply train on', () => {
  for (const goal of GYM_GOALS) for (const level of [1, 2, 3] as const) for (const weeks of GYM_WEEKS) for (const begin of ['on', 'base', null] as const) {
    const p = gymPlan({ ...base, goal, level, weeks, begin });
    if (goal !== 'strength') assert.ok(!p.weeks.some((w) => w.test), goal);
    if (goal === 'senior') assert.ok(p.weeks.every((w) => w.phase <= 3 && w.sessions.every((s) => s.items.every((i) => (i.rpe ?? 0) <= 7 && (i.reps_min == null || i.reps_min >= 4)))), `${level} ${weeks} ${begin}`);
  }
  assert.deepEqual(testWeeks({}), [12]); assert.deepEqual(testWeeks({ weeks: 8 }), [8]);
  assert.deepEqual(testWeeks({ weeks: 4 }), []); assert.deepEqual(testWeeks({ level: 1 }), []);
  assert.deepEqual(testWeeks({ injuries: 's' }), []); assert.deepEqual(testWeeks({ gear: ['dumbbells'] }), []); assert.deepEqual(testWeeks({ test: false }), []);
});
test('the test week: every lift once, one set of 3 to 5, and clearly less work than the week before', () => {
  for (const level of [2, 3] as const) for (const days of [[1, 4], [1, 3, 5], [1, 2, 4, 5], [1, 2, 3, 5, 6], [1, 2, 3, 4, 5, 6]]) for (const minutes of [30, 45, 60]) {
    const w = gymPlan({ ...base, level, days, minutes }).weeks, last = w.at(-1)!, tests = last.sessions.flatMap((s) => s.items).filter((i) => /^Test\./.test(i.notes)), at = `${level} ${days} ${minutes}`;
    assert.deepEqual(tests.map((t) => t.exercise_name).sort(), ['Back squat', 'Bench press', 'Deadlift'], at);
    for (const t of tests) assert.deepEqual([t.sets, t.reps_min, t.reps_max], [1, 3, 5]);
    assert.ok(last.sets <= w.at(-2)!.sets * (minutes > 45 ? 0.8 : minutes > 30 ? 1.05 : 1.1), `${at}: ${last.sets} / ${w.at(-2)!.sets}`);
  }
});
test('building on for strength: muscle first, then one heavy block with the test', () => {
  assert.deepEqual(gymPlan({ ...base, begin: 'on' }).weeks.map((w) => w.phase), [1, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4]);
});
test('how much stronger: the same lift at the start and at the end', () => {
  const s = (name: string, at: string, kg: number, reps: number) => ({ name, at, kg, reps });
  const g = gainsOf([s('Deadlift', day(60), 80, 10), s('Deadlift', day(60), 80, 8), s('Deadlift', day(2), 120, 4), s('Goblet squat', day(60), 16, 10), s('Goblet squat', day(2), 24, 10), s('Bench press', day(5), 60, 5), s('Bench press', day(2), 70, 5)]);
  assert.deepEqual(g.map((x) => x.name), ['Deadlift', 'Goblet squat']); assert.equal(g[0].first.reps, 10); assert.equal(g[0].plus, 29);
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dueNow, partsOf, verdict } from './evaluate.ts';
import { forPerson } from './for-person.ts';
import { GYM_GOALS, GYM_WEEKS, gymPlan } from './strength-plan.ts';

const ph = (l: number[]) => l.map((phase, i) => ({ week: i + 1, phase }));
const work = (to: number, state = 'completed', all = 12) => Array.from({ length: all * 2 }, (_, i) => ({ week: (i >> 1) + 1, state: (i >> 1) + 1 <= to ? state : 'planned' }));

test('a part per phase; the calm week goes with what follows; without phases about every four weeks', () => {
  assert.deepEqual(partsOf(12, ph([1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4])), [{ from: 1, to: 4 }, { from: 5, to: 8 }, { from: 9, to: 12 }]);
  assert.deepEqual(partsOf(12, ph([1, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4])), [{ from: 1, to: 4 }, { from: 5, to: 8 }, { from: 9, to: 12 }]);
  assert.deepEqual(partsOf(12), [{ from: 1, to: 4 }, { from: 5, to: 8 }, { from: 9, to: 12 }]);
  assert.deepEqual(partsOf(4), [{ from: 1, to: 4 }]); assert.deepEqual(partsOf(1), [{ from: 1, to: 1 }]);
  const whole = (n: number, l: { from: number; to: number }[]) => { assert.equal(l[0].from, 1); assert.equal(l.at(-1)!.to, n); l.forEach((p, i) => { assert.ok(p.to >= p.from && p.to - p.from < 7); if (i) assert.equal(p.from, l[i - 1].to + 1); }); };
  for (let n = 1; n <= 52; n++) whole(n, partsOf(n));
  for (const goal of GYM_GOALS) for (const weeks of GYM_WEEKS) for (const begin of ['on', 'base', null] as const) whole(weeks, partsOf(weeks, gymPlan({ goal, level: 2, weeks, days: [1, 4], minutes: 60, gear: ['gym'], injuries: '', begin }).weeks));
});
test('asked once, when a part is over, and at the end until it is answered', () => {
  const p = partsOf(12);
  assert.equal(dueNow(p, work(3), 4, []), null);
  assert.deepEqual(dueNow(p, work(4), 4, []), { from: 1, to: 4, end: false, planned: 8, done: 8, next: { from: 5, to: 8 }, last: false });
  assert.equal(dueNow(p, work(4), 5, [4]), null);
  assert.equal(dueNow(p, work(4), 7, []), null);                         // too late to say something useful
  assert.equal(dueNow(p, work(12, 'skipped'), 13, []), null);            // nothing done: nothing to look back on
  const end = dueNow(p, work(10), 30, [4, 8])!;
  assert.ok(end.end); assert.equal(end.done, 20); assert.equal(end.planned, 24);
  assert.equal(dueNow(p, work(12), 12, [4, 8, 12]), null);
});
test('heavier never with pain or many missed workouts', () => {
  const d = dueNow(partsOf(12), work(4), 5, [])!;
  assert.equal(verdict('good', d, 4).kind, 'good');   // the limit is 5
  assert.equal(verdict('easy', d, 5).kind, 'pain'); assert.deepEqual(verdict('easy', d, 5).weeks, ['lighter']);
  assert.equal(verdict('easy', { ...d, done: 3 }, null).kind, 'missed');
  assert.deepEqual(verdict('easy', d, null), { kind: 'easy', weeks: ['progress'], days: 28 });
  assert.deepEqual(verdict('hard', d, 2), { kind: 'hard', weeks: ['lighter'], days: 7 });
  assert.equal(verdict('good', d, null).weeks, null);
});
test('easy in the last part of an endurance program changes nothing: that part leads to the race', () => {
  const p = partsOf(12), a = dueNow(p, work(4), 5, [])!, b = dueNow(p, work(8), 9, [4])!;
  assert.deepEqual(verdict('easy', a, null, true), { kind: 'longer', weeks: ['progress'], days: 14 });
  assert.deepEqual(verdict('easy', b, null, true), { kind: 'good', weeks: null, days: 0 });
});
test('a ready-made program: another version of the pull-up for who cannot do it yet', () => {
  const l = ['Pull-ups', 'Dips', 'Bench press'].map((exercise_name) => ({ exercise_name, notes: '', exercise_id: 'x' })), n = (sex: string | null, level: string | null) => forPerson(l, { sex, level }).map((x) => x.exercise_name);
  assert.deepEqual(n('female', 'intermediate'), ['Lat pulldown', 'Dips op een bank', 'Bench press']);
  assert.deepEqual(n('male', 'beginner')[0], 'Lat pulldown');
  for (const s of ['female', 'male', null]) { assert.deepEqual(n(s, 'advanced'), l.map((x) => x.exercise_name)); assert.ok(!n(s, 'intermediate').includes('Pull-ups')); assert.ok(!n(s, null).includes('Pull-ups')); }
  assert.equal(forPerson([...l, { exercise_name: 'Lat pulldown', notes: '', exercise_id: 'y' }], { sex: 'female', level: null })[0].exercise_name, 'Lat pulldown met weerstandsband');
  assert.equal(forPerson(l, { sex: 'female', level: null })[0].exercise_id, null);
});
test('the generator: women get full pull-ups only when advanced, and not for sets of 12; the number of sets is the same as for men', () => {
  const o = { goal: 'muscle' as const, weeks: 12, days: [1, 2, 4, 5], minutes: 60, gear: ['gym' as const], injuries: '' };
  for (const level of [1, 2, 3] as const) {
    const w = gymPlan({ ...o, level, sex: 'female' }).weeks, m = gymPlan({ ...o, level, sex: 'male' }).weeks;
    for (const x of w) if (level < 3 || x.phase < 3) assert.ok(!x.sessions.some((s) => s.items.some((i) => i.exercise_name === 'Pull-ups')), `${level} ${x.week}`);
    const sum = (l: typeof w) => l.reduce((a, x) => a + x.sets, 0);
    assert.ok(Math.abs(sum(w) - sum(m)) <= sum(m) * 0.05, `${level}: ${sum(w)} ${sum(m)}`);
  }
});

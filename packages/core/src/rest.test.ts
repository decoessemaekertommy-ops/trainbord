import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Load, clash, loadOf, nextDay, placeAll, readyAgain, tooClose } from './rest.ts';
import { fitDays, movedForRest, programDates } from './schedule.ts';
import { GYM_GOALS, gymPlan, type Gear } from './strength-plan.ts';
import { swimPlan } from './swimming-plan.ts';

const s = (title: string) => loadOf({ title, kind: 'strength' });
const sets: number[][] = []; for (let m = 1; m < 128; m++) { const d = [1, 2, 3, 4, 5, 6, 7].filter((x) => m & (1 << (x - 1))); if (d.length >= 2 && d.length <= 6) sets.push(d); }
const pairs = (l: { day: number; title: string }[]) => l.flatMap((a) => l.filter((b) => (b.day - a.day + 7) % 7 === 1 && clash(s(a.title), s(b.title))).map((b) => `${a.title} > ${b.title}`));

test('what a training asks of the body', () => {
  assert.deepEqual(s('Full body A'), ['legs', 'push', 'pull']); assert.deepEqual(s('Onderlichaam B'), ['legs']); assert.deepEqual(s('Bovenlichaam A'), ['push', 'pull']);
  assert.deepEqual(s('Push: borst, schouders, triceps'), ['push']); assert.deepEqual(s('Pull: rug, biceps'), ['pull']);
  assert.deepEqual(loadOf({ title: 'Herstelloop: 30 min', kind: 'run' }), []); assert.deepEqual(loadOf({ title: 'Lange duurloop (LSD): 12 km', kind: 'run' }), ['hard']);
  assert.deepEqual(loadOf({ title: 'Duurloop: 30 min rustig + versnellingen', kind: 'run' }), []); assert.deepEqual(loadOf({ title: 'Mobiliteit', kind: 'mobility' }), []); assert.deepEqual(loadOf({ title: 'Zwemmen: techniek', kind: 'other' }), []);
});
test('strength program: never the same muscles two days in a row, for every goal and all days', () => {
  for (const goal of GYM_GOALS) for (const gear of [['gym'], ['bands'], []] as Gear[][]) for (const days of sets) {
    const w = gymPlan({ goal, level: 2, weeks: 4, days, minutes: 60, gear, injuries: '' }).weeks[1];
    assert.equal(w.sessions.length, days.length); assert.deepEqual(pairs(w.sessions), [], `${goal} ${gear} ${days}`);
    assert.ok((goal === 'upper' || goal === 'posture' || w.sessions.some((x) => s(x.title).includes('legs'))) && w.sessions.some((x) => s(x.title).includes('pull') || goal === 'glutes' || goal === 'posture'), `${goal} ${gear} ${days}`);
  }
});
test('full body on Monday, Wednesday and Friday, chosen days Monday, Wednesday, Thursday: Thursday moves', () => {
  const slots = [1, 3, 5].map((day, i) => ({ id: `w${i}`, week: 1, day, title: `Full body ${'ABC'[i]}`, kind: 'strength' }));
  const on = [...programDates('2026-12-28', slots, [1, 3, 4]).values()].map((d) => ((new Date(`${d}T12:00Z`).getUTCDay() + 6) % 7) + 1).sort();
  for (const d of on) assert.ok(!on.includes((d % 7) + 1), on.join()); assert.ok(on.includes(1) || on.includes(3));
  assert.ok(movedForRest(slots, [1, 3, 4])); assert.equal(movedForRest(slots, [2, 4, 6]), null);
  const split = [{ ...slots[0], title: 'Onderlichaam A' }, { ...slots[1], title: 'Bovenlichaam A' }, { ...slots[2], title: 'Onderlichaam B' }];
  assert.equal(movedForRest(split, [1, 2, 4]), null);
  assert.deepEqual([...fitDays([1, 3, 5], [1, 3, 4]).values()], [1, 3, 4]);   // without titles nothing is known, so the chosen days stay
});
test('catching up leaves a day between the same muscles', () => {
  const legs: Load[] = ['legs'], up: Load[] = ['push', 'pull'], busy = [{ day: '2026-12-29', load: legs }, { day: '2027-01-02', load: legs }];
  assert.equal(nextDay(busy, legs, '2026-12-30'), '2026-12-31'); assert.equal(nextDay(busy, up, '2026-12-30'), '2026-12-30');
  const got = placeAll(busy, [legs, up, legs], '2026-12-30'); assert.deepEqual(got, ['2026-12-31', '2026-12-30', '2027-01-04']);
  assert.equal(tooClose(busy, '2026-12-30', legs).length, 1); assert.equal(readyAgain('2026-12-29', legs), '2026-12-31');
});
test('start to swim grows step by step and ends with the goal', () => {
  for (const longest of [0, 25, 50]) for (const target of [100, 200, 400]) for (const weeks of [8, 12, 16]) for (const days of [[2, 5], [1, 3, 5]]) {
    const p = swimPlan({ goal: 'start', weeks, days, minutes: 45, longest, target, stroke: 'crawl', pool: longest < 50 ? 25 : 50, board: true });
    assert.equal(p.weeks.length, weeks); assert.ok(p.weeks.every((w) => w.sessions.length === days.length && w.sessions.every((x) => x.items.length >= 3 && x.minutes <= 60)));
    assert.match(p.weeks.at(-1)!.sessions.at(-1)!.title, new RegExp(`${target} m`)); assert.equal(p.weeks[0].amount === 0, longest < 25);
    if (longest < 25) assert.ok(p.warnings[0].k.startsWith('You cannot swim 25 m'));
  }
  const p = swimPlan({ goal: 'start', weeks: 12, days: [2, 5], minutes: 45, longest: 25, target: 200, stroke: 'crawl', pool: 25, board: true }), m = p.weeks.filter((w) => !w.light && w.phase !== 'race').map((w) => w.amount);
  assert.equal(p.check.level, 'ok'); m.forEach((x, i) => assert.ok(!i || (x >= m[i - 1] * 0.95 && x <= m[i - 1] * 1.3), m.join()));
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { suggestLoad } from './progression.ts';
import { type Body, startLoad } from './start-load.ts';
import { GYM_GOALS, GYM_WEEKS, type GymInput, gymPlan } from './strength-plan.ts';

const M: Body = { sex: 'male', kg: 80, age: 30, level: 1 }, F: Body = { sex: 'female', kg: 65, age: 30, level: 1 };
test('a woman starts lighter, and the difference is bigger in the upper body', () => {
  const r = (n: string) => startLoad(n, 10, 7, F)!.about / startLoad(n, 10, 7, M)!.about;
  for (const n of ['Dumbbell bench press', 'Lat pulldown', 'Dumbbell shoulder press', 'Seated cable row']) assert.ok(r(n) > 0.5 && r(n) < 0.6, `${n} ${r(n)}`);
  for (const n of ['Leg press', 'Goblet squat', 'Hip thrust']) assert.ok(r(n) > 0.6 && r(n) < 0.7, `${n} ${r(n)}`);
});
test('real, careful weights', () => {
  for (const b of [M, F]) for (const level of [1, 2, 3] as const) for (const kg of [45, 60, 80, 130]) for (const age of [18, 40, 75]) for (const n of ['Goblet squat', 'Dumbbell bench press', 'Lateral raises', 'Leg press', 'Hammer curls', 'Kettlebell swings', 'Back squat of goblet squat', 'Seated leg curl']) {
    const s = startLoad(n, 12, 6, { ...b, level, kg, age })!; if (s.kg == null) continue;
    assert.ok(s.kg >= 1 && s.kg <= s.about + 4 && s.kg <= kg * 1.5, `${n} ${s.kg}`);
  }
  assert.equal(startLoad('Goblet squat', 12, 7, { ...M, age: 70 })!.kg! < startLoad('Goblet squat', 12, 7, M)!.kg!, true);
});
test('lighter than an empty bar: says so instead of a weight nobody can load', () => {
  const s = startLoad('Bench press', 10, 7, F)!; assert.equal(s.kg, null); assert.match(s.k.k, /empty bar/); assert.ok(startLoad('Back squat', 8, 7, { ...M, level: 2 })!.kg! >= 20);
});
test('no estimate without a sex, for a child, or without a weight', () => {
  assert.equal(startLoad('Leg press', 10, 7, { ...M, sex: '' }), null); assert.equal(startLoad('Leg press', 10, 7, { ...M, age: 14 }), null);
  for (const n of ['Push-ups', 'Pull-ups', 'Step-ups', 'Walking lunges', 'Plank', 'Glute bridge op één been', 'Squat met lichaamsgewicht', 'Squat naar een bank', 'Bird dog', 'Single-leg calf raise', 'Leg curl op fitbal', 'Face pull (elastiek)', 'Dead bug', 'Dips']) assert.equal(startLoad(n, 10, 7, M), null, n);
  const t = { sets: 3, reps_min: 10, reps_max: 12, rpe: 7 };
  assert.equal(suggestLoad('Leg press', t, null, null, F)!.kind, 'first'); assert.ok(suggestLoad('Leg press', t, null, null, F)!.kg! > 0); assert.equal(suggestLoad('Leg press', t, null, null)!.kg, null);
});
test('light dumbbells go up by 1 kg, and a big step is said', () => {
  const t = { sets: 2, reps_min: 10, reps_max: 12 }, done = (kg: number) => ({ target: t, sets: [1, 2].map(() => ({ load_kg: kg, reps: 12, completed: true })) });
  assert.equal(suggestLoad('Dumbbell shoulder press', t, done(5), null)!.kg, 6); assert.equal(suggestLoad('Dumbbell shoulder press', t, done(14), null)!.kg, 16);
  assert.match(suggestLoad('Lat pulldown', t, done(15), null)!.why, /big step/); assert.doesNotMatch(suggestLoad('Lat pulldown', t, done(50), null)!.why, /big step/);
});
test('programs for women: body weight on the arms comes later, and every workout stays complete', () => {
  const names = (o: GymInput) => gymPlan(o).weeks.flatMap((w) => w.sessions.flatMap((s) => s.items.map((i) => i.exercise_name)));
  for (const goal of GYM_GOALS) for (const level of [1, 2, 3] as const) for (const days of [[1, 4], [1, 3, 5], [1, 2, 4, 5], [1, 2, 3, 4, 5, 6]]) for (const gear of [['gym'], ['dumbbells'], [], ['pull_up_bar', 'bands']] as GymInput['gear'][]) for (const weeks of [GYM_WEEKS[0], 12]) {
    const o: GymInput = { goal, level, weeks, days, minutes: 60, gear, injuries: '', sex: 'female' }, p = gymPlan(o);
    for (const w of p.weeks) for (const s of w.sessions) assert.ok(s.items.filter((i) => i.sets).length >= 4, `${goal} ${level} ${gear} ${s.title}`);
    if (level === 1 && weeks === 4) assert.ok(!names(o).some((n) => /^(Pull-ups|Dips|Push-ups|Pike push-up)$/.test(n)), `${goal} ${gear}`);
    assert.deepEqual(gymPlan({ ...o, sex: 'male' }), gymPlan({ ...o, sex: undefined }));
  }
});

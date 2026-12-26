import assert from 'node:assert/strict';
import { test } from 'node:test';
import { workoutMinutes } from './session-time.ts';
import { GYM_WEEKS, type Gear, type GymGoal, type GymInput, gymPlan, phasesFor } from './strength-plan.ts';

const base: GymInput = { goal: 'muscle', level: 2, weeks: 12, days: [1, 2, 4, 5], minutes: 60, gear: ['gym'], injuries: '' };
const names = (o: Partial<GymInput>) => gymPlan({ ...base, ...o }).weeks.flatMap((w) => w.sessions.flatMap((s) => s.items.map((i) => i.exercise_name)));

test('every length, on the chosen days, with weeks that count up', () => {
  for (const weeks of GYM_WEEKS) {
    const p = gymPlan({ ...base, weeks });
    assert.deepEqual(p.weeks.map((w) => w.week), Array.from({ length: weeks }, (_, i) => i + 1));
    for (const w of p.weeks) assert.deepEqual(w.sessions.map((s) => s.day), [1, 2, 4, 5]);
  }
});
test('beginners start at the base; heavy and explosive work never comes first', () => {
  for (const goal of ['fit', 'fat_loss', 'muscle', 'strength', 'power'] as GymGoal[]) for (const n of [1, 2, 3, 4]) {
    assert.equal(phasesFor(goal, 1, n)[0], 1);
    assert.equal(phasesFor(goal, 1, n).length, n);
    for (const l of [1, 2, 3] as const) assert.ok(phasesFor(goal, l, n)[0] <= 3);
  }
});
test('each phase builds up and ends lighter when another one follows', () => {
  const p = gymPlan(base), light = p.weeks.filter((w) => w.light).map((w) => w.week);
  assert.deepEqual(light, [4, 8]);
  for (const w of light) assert.ok(p.weeks[w - 1].sets < p.weeks[w - 2].sets);
});
test('the exercises stay the same within a phase', () => {
  const p = gymPlan(base), lifts = (w: number) => p.weeks[w - 1].sessions.map((s) => s.items.filter((i) => i.sets).map((i) => i.exercise_name));
  assert.deepEqual(lifts(9), lifts(11));
  assert.notDeepEqual(lifts(3), lifts(7));
});
test('only what the material allows', () => {
  for (const n of names({ gear: [] })) assert.ok(!/bench press|dumbbell|kettlebell|cable|pulldown|barbell|machine|leg press|band|pull-up|pallof|trx/i.test(n), n);
  for (const n of names({ gear: ['dumbbells'] })) assert.ok(!/barbell|cable|pulldown|leg press|^back squat|kettlebell|trx/i.test(n), n);
});
test('injured parts are spared', () => {
  for (const n of names({ injuries: 'k', goal: 'power' })) assert.ok(!/squat(?! naar een bank)|lunge|leg press|step-up|jump/i.test(n), n);
  for (const n of names({ injuries: 's' })) assert.ok(!/overhead|shoulder press|bench press|lateral raise|dips|pull-ups/i.test(n), n);
  for (const n of names({ injuries: 'r', goal: 'strength' })) assert.ok(!/deadlift|back squat|barbell row/i.test(n), n);
});
test('about the chosen time, no exercise twice, every workout with warm-up and cool-down', () => {
  const gears: Gear[][] = [['gym'], ['dumbbells'], ['kettlebell', 'bands'], []];
  for (const goal of ['fit', 'fat_loss', 'muscle', 'strength', 'power'] as GymGoal[]) for (const level of [1, 2, 3] as const) for (const gear of gears)
    for (const days of [[1, 4], [1, 3, 5], [1, 2, 4, 5], [1, 2, 3, 5, 6], [1, 2, 3, 4, 5, 6]]) for (const minutes of [30, 45, 60]) for (const w of gymPlan({ ...base, goal, level, gear, days, minutes }).weeks) for (const s of w.sessions) {
      const m = workoutMinutes(s.items, s.title), list = s.items.map((i) => i.exercise_name);
      assert.ok(Math.abs(m - minutes) <= 5, `${goal} ${level} ${gear} ${days} ${minutes}: ${s.title} ${m}`);
      assert.equal(new Set(list).size, list.length);
      assert.match(list[0], /^Opwarming/); assert.match(list.at(-1)!, /^Cooldown/);
      assert.deepEqual(s.items.map((i) => i.position), s.items.map((_, k) => k));
      for (const i of s.items) { const g = i.group_label; if (g) assert.equal(s.items.filter((x) => x.group_label?.[0] === g[0]).length, 2, `${s.title} ${g}`); }
    }
});

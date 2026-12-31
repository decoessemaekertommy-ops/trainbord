import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isJump, jumpOf } from './plyo.ts';
import { workoutMinutes } from './session-time.ts';
import { MOST_METRES, ROOMS, isSprint, metres, sprintOf, sprintsFor } from './sprint.ts';
import { type Gear, type GymInput, gymPlan } from './strength-plan.ts';

const apart = (a: number, b: number) => { const x = Math.abs(a - b); return Math.min(x, 7 - x); };
const DAYS = [[1, 4], [1, 2], [1, 3, 5], [1, 2, 3], [1, 2, 4, 5], [1, 2, 3, 5, 6], [1, 2, 3, 4, 5, 6]];
const GOALS = ['speed', 'speed_jump'] as const;
const base: GymInput = { goal: 'speed', level: 2, weeks: 12, days: [1, 3, 5], minutes: 60, gear: ['gym'], injuries: '', room: 60 };

test('sprints: every week, 48 hours in between, within the metres, the room and the level, with a full rest', () => {
  for (const goal of GOALS) for (const level of [1, 2, 3] as const) for (const room of ROOMS) for (const gear of [['gym'], ['dumbbells'], []] as Gear[][]) for (const days of DAYS) for (const weeks of [4, 8, 12, 16]) for (const minutes of [30, 60]) {
    let before = 0;
    for (const w of gymPlan({ ...base, goal, level, room, gear, days, weeks, minutes }).weeks) {
      const at = `${goal} ${level} ${room} ${gear} ${days} ${weeks} ${minutes} week ${w.week}`, on: number[] = []; let top = 0;
      for (const s of w.sessions) {
        const l = s.items.filter((i) => sprintOf(i.exercise_name)); if (l.length || s.items.some((i) => jumpOf(i.exercise_name))) on.push(s.day);
        assert.ok(metres(s.items) <= MOST_METRES[level], `${at}: ${metres(s.items)} m`);
        for (const i of l) {
          const x = sprintOf(i.exercise_name)!; top = Math.max(top, x.stage);
          assert.ok(x.room <= room, `${at}: ${i.exercise_name}`); assert.equal(i.rest_s, x.rest, at); assert.equal(i.group_label, null, at); assert.ok(i.sets! >= 2 && i.reps_max === 1, at);
          assert.ok(x.e[3] <= Math.min(3, w.week > 3 ? level + 1 : level), `${at}: ${i.exercise_name}`);
        }
        const names = s.items.filter((i) => i.sets).map((i) => i.exercise_name), last = names.findLastIndex((n) => sprintOf(n)), heavy = names.findIndex((n) => /squat|deadlift|jump/i.test(n));
        if (last >= 0 && heavy >= 0) assert.ok(last < heavy, `${at}: ${names}`);
        if (l.length) assert.ok(s.items[0].duration_s! >= 480, `${at}: warm-up`);
      }
      assert.ok(w.sessions.some((s) => s.items.some((i) => sprintOf(i.exercise_name))), `${at}: no sprint`);
      assert.ok(on.length <= 3, at); for (const a of on) for (const b of on) assert.ok(a === b || apart(a, b) >= 2, `${at}: ${on}`);
      assert.ok(top <= before + 1 || w.week === 1 && top <= 2, `${at}: from ${before} to ${top}`); before = Math.max(before, top);
    }
  }
});
test('speed trains the start and top speed, speed and jumping has both every week', () => {
  for (const level of [1, 2, 3] as const) for (const days of [[1, 4], [1, 3, 5], [1, 2, 4, 5]]) {
    const real = (goal: 'speed' | 'speed_jump') => gymPlan({ ...base, goal, level, days }).weeks;
    assert.deepEqual([...new Set(real('speed').flatMap((w) => w.sessions.flatMap((s) => s.items)).map((i) => sprintOf(i.exercise_name)?.kind).filter(Boolean))].sort(), ['start', 'top'], `${level} ${days}`);
    for (const w of real('speed_jump')) { const l = w.sessions.flatMap((s) => s.items.map((i) => i.exercise_name)); assert.ok(l.some((n) => sprintOf(n)) && l.some(isJump), `${level} ${days} week ${w.week}: ${l}`); }
  }
});
test('the hamstrings are trained every week, and a light week has fewer sprints', () => {
  for (const goal of GOALS) for (const level of [2, 3] as const) for (const days of [[1, 4], [1, 3, 5], [1, 2, 4, 5]]) {
    const p = gymPlan({ ...base, goal, level, days, gear: level === 2 ? [] : ['gym'] }), runs = (w: number) => p.weeks[w - 1].sessions.reduce((a, s) => a + metres(s.items), 0);
    for (const w of p.weeks) assert.ok(w.sessions.some((s) => s.items.some((i) => /^nordic/i.test(i.exercise_name))), `${goal} ${level} ${days} week ${w.week}`);
    assert.ok(runs(8) < runs(7), `${goal} ${level} ${days}: ${runs(7)} ${runs(8)}`);
  }
});
test('nothing to run or jump with sore knees or ankles, and it says so', () => {
  for (const goal of GOALS) for (const injuries of ['k', 'e', 'j']) { const p = gymPlan({ ...base, goal, injuries }); assert.ok(p.warnings.some((w) => /no sprints/.test(w.k))); for (const w of p.weeks) for (const s of w.sessions) for (const i of s.items) assert.ok(!isSprint(i.exercise_name) && !isJump(i.exercise_name) && !/versnelling|skips/i.test(i.exercise_name), i.exercise_name); }
  assert.ok(gymPlan({ ...base, room: 20 }).warnings.some((w) => /20 m/.test(w.k)));
});
test('what counts as a sprint; other goals have none', () => {
  for (const n of ['Sprint 10 m', 'Vliegende sprint 20 m (20 m aanloop)', 'Weerstandssprint 15 m']) assert.ok(isSprint(n), n);
  for (const n of ['Prowler sprint', 'Sprinttriatlon', 'Versnellingsloop 20 m', 'Back squat']) assert.ok(!/^Versn/.test(n) ? !isSprint(n) : isSprint(n), n);
  for (const goal of ['jump', 'power', 'team_sport'] as const) for (const w of gymPlan({ ...base, goal }).weeks) for (const s of w.sessions) for (const i of s.items) assert.equal(sprintOf(i.exercise_name), null);
  assert.deepEqual(sprintsFor(3, 'top', 40, 0, 1, () => true).map((e) => e[0]), ['Vliegende sprint 10 m']);
  assert.ok(workoutMinutes(gymPlan(base).weeks[6].sessions[0].items, 'Full body A') < 64);
});
test('everything these programs say is translated', async () => {
  const { exerciseText } = await import('./exercise-text.ts'), miss = new Set<string>(), d = { n: {}, s: {} };
  for (const goal of GOALS) for (const room of ROOMS) for (const w of gymPlan({ ...base, goal, room, level: 3, gear: [] }).weeks) for (const s of w.sessions) for (const i of s.items) if (isSprint(i.exercise_name) || /^(Versnel|A-skips|Nordic|Opwarming)/.test(i.exercise_name)) exerciseText(i.notes, 'fr', d, undefined, (x) => miss.add(x));
  assert.deepEqual([...miss].filter((x) => !/^Per (been|kant)$/.test(x)), []);
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MOST_LANDINGS, isJump, jumpDays, jumpOf, landings, stageOf } from './plyo.ts';
import { type Gear, type GymGoal, gymPlan } from './strength-plan.ts';

const JUMPERS: GymGoal[] = ['jump', 'power', 'team_sport', 'athletic', 'runner', 'speed', 'speed_jump'];
const DAYS = [[1, 4], [1, 3, 5], [1, 2, 3], [1, 2, 4, 5], [1, 2, 3, 5, 6], [1, 2, 3, 4, 5, 6]];
const apart = (a: number, b: number) => { const x = Math.abs(a - b); return Math.min(x, 7 - x); };

test('jumps build up: landing first, the hardest ones only later and only for who can', () => {
  assert.deepEqual([stageOf(1, 0, true), stageOf(1, 0, false), stageOf(1, 3, false), stageOf(2, 0, false), stageOf(2, 2, false), stageOf(3, 0, false), stageOf(3, 1, false)], [1, 2, 2, 1, 3, 2, 3]);
  for (const goal of JUMPERS) for (const level of [1, 2, 3] as const) for (const gear of [['gym'], ['dumbbells'], []] as Gear[][]) for (const days of DAYS) for (const weeks of [4, 8, 12, 16]) {
    let before = 0;
    for (const w of gymPlan({ goal, level, weeks, days, minutes: 60, gear, injuries: '' }).weeks) {
      const at = `${goal} ${level} ${gear} ${days} ${weeks} week ${w.week}`, on: number[] = [];
      let top = 0;
      for (const s of w.sessions) {
        const l = s.items.filter((i) => jumpOf(i.exercise_name));
        if (l.length) on.push(s.day);
        for (const i of l) { const j = jumpOf(i.exercise_name)!; top = Math.max(top, j.stage); assert.ok(j.e[3] <= Math.max(level, w.week > 4 ? Math.min(3, level + 1) : level), `${at}: ${i.exercise_name}`); assert.ok(i.reps_max! <= 6 || j.way === 'quick', at); assert.ok(i.rest_s! >= j.rest, `${at}: ${i.exercise_name} rest ${i.rest_s}`); }
        assert.ok(landings(s.items) <= MOST_LANDINGS[level], `${at}: ${landings(s.items)}`);
        if (level < 3 || goal === 'runner') assert.ok(!l.some((i) => i.exercise_name === 'Depth jumps'), at);
      }
      assert.ok(on.length <= 3, at); for (const a of on) for (const b of on) assert.ok(a === b || apart(a, b) >= 2, `${at}: jumps on ${on}`);
      assert.ok(top <= before + 1 || w.week === 1 && top <= 2, `${at}: from ${before} to ${top}`);
      before = Math.max(before, top);
    }
  }
});
test('no jumps for sore knees or ankles, nor for who may not jump', () => {
  for (const goal of JUMPERS) for (const injuries of ['k', 'e', 'j']) for (const w of gymPlan({ goal, level: 3, weeks: 12, days: [1, 3, 5], minutes: 60, gear: ['gym'], injuries }).weeks) for (const s of w.sessions) for (const i of s.items) assert.ok(!isJump(i.exercise_name), `${goal} ${injuries}: ${i.exercise_name}`);
});
test('jumps come right after the warm-up, before the heavy lifts', () => {
  for (const w of gymPlan({ goal: 'jump', level: 2, weeks: 12, days: [1, 3, 5], minutes: 60, gear: ['gym'], injuries: '' }).weeks) for (const s of w.sessions) assert.ok(isJump(s.items[1].exercise_name), `week ${w.week}: ${s.items[1].exercise_name}`);
});
test('what counts as a jump', () => {
  for (const n of ['Box jumps', 'Lateral bounds', 'Zijwaartse sprong', 'Depth jumps (box 30 à 40 cm)']) assert.ok(isJump(n), n);
  for (const n of ['Jump rope', 'Jumping jacks', 'Back squat', 'Burpee broad jumps', 'Squats zonder sprong']) assert.ok(!isJump(n), n);
  assert.deepEqual([...jumpDays([1, 2, 4, 5], [false, true, false, true])], [1, 3]);
});

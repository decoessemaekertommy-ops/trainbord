import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isJump } from './plyo.ts';
import { workoutMinutes } from './session-time.ts';
import { GYM_GOALS, GYM_WEEKS, type Gear, type GymInput, gymPlan, phasesFor } from './strength-plan.ts';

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
  for (const goal of GYM_GOALS) for (const n of [1, 2, 3, 4]) {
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
const CORE = /dead bug|plank|zijbrug|hollow|pallof|bird dog|suitcase|superman|marcheren|fitbal|rollout|fallout|kabel|crunch|russian|elleboog naar|buigen|tikken|knee raises|leg raises|schaar|back extensions|punches/i;
test('the core has a lot of variation, and every job of the core comes back', () => {
  for (const [gear, n] of [[['gym'], 15], [['dumbbells'], 13], [[], 11]] as [Gear[], number][]) for (const goal of ['fit', 'muscle', 'strength', 'runner'] as const) for (const level of [1, 2, 3] as const) {
    const p = gymPlan({ ...base, goal, level, gear, weeks: 12, days: [1, 3, 5] }), first = p.weeks.flatMap((w) => w.sessions.map((s) => s.items.filter((i) => i.sets && CORE.test(i.exercise_name)).map((i) => i.exercise_name)));
    const all = new Set(first.flat()); assert.ok(all.size >= n, `${goal} ${level} ${gear}: ${all.size}`);
    for (const w of p.weeks.filter((x) => x.phase < 4)) { const c = w.sessions.map((s) => s.items.filter((i) => i.sets && !isJump(i.exercise_name))[0].exercise_name); assert.equal(new Set(c).size, c.length, `week ${w.week}: ${c}`); }
  }
});
test('the lifts stay the same within a phase; the core changes halfway', () => {
  const p = gymPlan(base), lifts = (w: number) => p.weeks[w - 1].sessions.map((s) => s.items.filter((i) => i.sets && !CORE.test(i.exercise_name)).map((i) => i.exercise_name));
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
  for (const goal of GYM_GOALS) for (const level of [1, 2, 3] as const) for (const gear of gears)
    for (const days of [[1, 4], [1, 3, 5], [1, 2, 4, 5], [1, 2, 3, 5, 6], [1, 2, 3, 4, 5, 6]]) for (const minutes of [30, 45, 60]) for (const w of gymPlan({ ...base, goal, level, gear, days, minutes }).weeks) for (const s of w.sessions) {
      const m = workoutMinutes(s.items, s.title), list = s.items.map((i) => i.exercise_name);
      assert.ok(m <= minutes + 6 && m >= minutes - (minutes < 60 ? 6 : w.light || w.week <= 2 || w.phase <= 2 ? 20 : 14) - (w.light || w.week === 1 ? 8 : 0), `${goal} ${level} ${gear} ${days} ${minutes}: ${s.title} ${m}`);
      assert.equal(new Set(list).size, list.length);
      assert.match(list[0], /^Opwarming/); assert.match(list.at(-1)!, /^Cooldown/);
      assert.deepEqual(s.items.map((i) => i.position), s.items.map((_, k) => k));
      for (const i of s.items) { const g = i.group_label; if (g) assert.equal(s.items.filter((x) => x.group_label?.[0] === g[0]).length, 2, `${s.title} ${g}`); }
    }
});
const SIX_GOALS = ['athletic', 'muscle', 'strength', 'team_sport', 'hyrox'];
test('an hour has at least six exercises, never easy cycling as filler; pull-ups only for the advanced and the goals that ask for it', () => {
  for (const goal of GYM_GOALS) for (const level of [1, 2, 3] as const) for (const sex of ['male', 'female', null] as const) for (const gear of [['gym'], ['dumbbells'], ['bands'], ['pull_up_bar'], []] as Gear[][])
    for (const days of [[1, 4], [1, 3, 5], [1, 2, 4, 5]]) for (const minutes of [45, 60, 75]) for (const w of gymPlan({ ...base, goal, level, sex, gear, days, minutes, weeks: 8 }).weeks) for (const s of w.sessions) {
      const at = `${goal} ${level} ${sex} ${gear} ${days} ${minutes} week ${w.week} ${s.title}`;
      if (minutes >= 60) assert.ok(s.items.filter((i) => i.sets).length >= 6, at);
      for (const i of s.items) {
        assert.doesNotMatch(i.exercise_name, /rustig fietsen of wandelen/i, at);
        if (/^(pull-ups?|chin-ups?|weighted pull)/i.test(i.exercise_name) && !/hulp/.test(i.exercise_name)) assert.ok(level === 3 && SIX_GOALS.includes(goal), `${at}: ${i.exercise_name}`);
      }
    }
});
test('every goal gives its own program', () => {
  const seen = new Map<string, string>();
  for (const goal of GYM_GOALS) {
    const k = JSON.stringify(gymPlan({ ...base, goal, days: [1, 3, 5] }).weeks.map((w) => w.sessions.map((s) => s.items.map((i) => [i.exercise_name, i.sets, i.reps_min, i.rpe]))));
    assert.equal(seen.get(k), undefined, `${goal} = ${seen.get(k)}`); seen.set(k, goal);
  }
});
test('athletic build: no machines, a jump or throw once the base is there, conditioning at the end', () => {
  for (const level of [1, 2, 3] as const) for (const days of [[1, 4], [1, 3, 5], [1, 2, 4, 5], [1, 2, 3, 5, 6], [1, 2, 3, 4, 5, 6]]) for (const w of gymPlan({ ...base, goal: 'athletic', level, days }).weeks) {
    const l = w.sessions.map((s) => s.items.map((i) => i.exercise_name));
    for (const n of l.flat()) assert.doesNotMatch(n, /leg press|leg curl|toestel|pulldown|cable row/i);
    if (w.phase >= 2) for (const s of l) assert.ok(s.some((n) => /jump|bounds|sprong|slam|swing|power clean|push press/i.test(n)), `level ${level} week ${w.week}: ${s}`);
    if (w.phase >= 2 && !w.light) assert.ok(l.some((s) => s.some((n) => /^AMRAP/.test(n))));
  }
  assert.deepEqual(phasesFor('athletic', 2, 3), [2, 3, 5]);
});
test('at most three hard conditioning blocks a week, no stations when a body part is spared', () => {
  for (const goal of ['fat_loss', 'cardio', 'hyrox', 'athletic'] as const) for (const w of gymPlan({ ...base, goal, days: [1, 2, 3, 4, 5, 6] }).weeks)
    assert.ok(w.sessions.filter((s) => s.items.some((i) => /^(Intervallen|AMRAP)/.test(i.exercise_name))).length <= 3);
  for (const n of names({ goal: 'hyrox', injuries: 'k' })) assert.doesNotMatch(n, /AMRAP/);
});
test('what makes a goal special is really in it, in every phase', () => {
  const has: [GymInput['goal'], RegExp][] = [['athletic', /farmers|bear crawl/i], ['glutes', /abduct|kickback/i], ['posture', /face pull|pull-apart|externe rotatie/i], ['runner', /calf/i], ['cyclist', /calf/i], ['team_sport', /nordic|copenhagen|adduct/i], ['hyrox', /farmers/i], ['senior', /balans/i]];
  for (const [goal, x] of has) for (const w of gymPlan({ ...base, goal, days: [1, 3, 5] }).weeks) assert.ok(w.sessions.some((s) => s.items.some((i) => x.test(i.exercise_name))), `${goal} week ${w.week}`);
});

const PRESS = /bench press|chest press|push-?up|overhead press|shoulder press|arnold|floor press|push press|^dips/i, DRAW = /\brow\b|pull-?up|pulldown|pull-apart|^superman/i;
test('as an experienced trainer would want it: a pull in every week with a press, pull-ups only for who can, no bird dog after a press', () => {
  for (const goal of GYM_GOALS) for (const level of [1, 2, 3] as const) for (const minutes of [30, 45, 60]) for (const gear of [['gym'], ['dumbbells'], []] as Gear[][]) for (const days of [[1, 4], [1, 3, 5], [1, 2, 4, 5]]) for (const w of gymPlan({ ...base, goal, level, weeks: 12, minutes, gear, days }).weeks) {
    const all = w.sessions.flatMap((s) => s.items).filter((i) => i.sets), at = `${goal} ${level} ${minutes} ${gear} ${days} week ${w.week}`;
    if (all.some((i) => PRESS.test(i.exercise_name))) assert.ok(all.some((i) => DRAW.test(i.exercise_name)), at);
    if (level === 1) assert.ok(!all.some((i) => i.exercise_name === 'Pull-ups'), at);
    if (level === 2) for (const i of all) if (i.exercise_name === 'Pull-ups') assert.ok(i.reps_max! <= 10, at);
    assert.ok(!all.some((i) => i.group_label && /bird dog/i.test(i.exercise_name)), at);
    if (level === 1) assert.ok(!all.some((i) => i.exercise_name === 'Single-leg deadlift' && i.group_label), at);
  }
});
test('strength: the third day is squat, bench and deadlift family too; heavy lifts come before the core', () => {
  for (const level of [2, 3] as const) for (const w of gymPlan({ ...base, goal: 'strength', level, gear: ['gym'], weeks: 12, days: [1, 3, 5] }).weeks.filter((x) => x.phase === 4)) {
    const c = w.sessions[2].items.filter((i) => i.sets).map((i) => i.exercise_name);
    assert.match(c[0], /front squat|box squat/i); assert.match(c[1], /bench press/i); assert.ok(!c.some((n) => /goblet|machine/i.test(n)));
    for (const s of w.sessions) assert.match(s.items.filter((i) => i.sets)[0].exercise_name, /squat|deadlift/i);
  }
});
test('building muscle: arms and calves get their own sets', () => {
  for (const [days, n] of [[[1, 3, 5], 6], [[1, 2, 4, 5], 6]] as [number[], number][]) for (const w of gymPlan({ ...base, goal: 'muscle', level: 2, gear: ['gym'], weeks: 12, days }).weeks.filter((x) => x.phase === 3 && !x.light)) {
    const sets = (r: RegExp) => w.sessions.flatMap((s) => s.items).filter((i) => i.sets && r.test(i.exercise_name)).reduce((a, i) => a + i.sets!, 0);
    for (const r of [/^(barbell|cable|preacher|hammer) curl/i, /triceps|skull|close-grip bench|^dips/i, /calf|kuit/i]) assert.ok(sets(r) >= n, `${days} week ${w.week} ${r}: ${sets(r)}`);
  }
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type CatalogPlan, SCREENING, anyYes, screeningAdvice, screeningDone, suggestPrograms } from './intake.ts';

const plan = (title: string, goal: string, level: number, spw: number): CatalogPlan => ({ id: title, title, goal, level, sessions_per_week: spw, duration_weeks: 12 });
const CAT = [
  plan('5 km in 12 weken (3× per week)', 'running', 1, 3), plan('10 km in 12 weken (3× per week)', 'running', 2, 3), plan('Marathon (4× per week)', 'running', 4, 4),
  plan('Halve marathon (3× per week)', 'running', 3, 3), plan('Hyrox basis (2× per week)', 'hyrox', 2, 2), plan('Hyrox elite (6× per week)', 'hyrox', 5, 6),
  plan('Afvallen (3× per week)', 'fat_loss', 2, 3), plan('Spieropbouw (4× per week)', 'muscle', 3, 4), plan('Sneller sprinten (2× per week)', 'speed', 2, 2),
];

test('the screening: every question answered, a yes leads to the doctor, never to a diagnosis', () => {
  const no = Object.fromEntries(SCREENING.map((s) => [s.k, false]));
  assert.ok(screeningDone(no)); assert.ok(!anyYes(no));
  assert.ok(!screeningDone({ heart: false }));
  const yes = { ...no, joints: true };
  assert.ok(anyYes(yes));
  assert.match(screeningAdvice(yes, false), /doctor/);
  assert.match(screeningAdvice(no, false), /You can start/);
  for (const t of [screeningAdvice(yes, false), screeningAdvice(yes, true), screeningAdvice(no, false)]) assert.doesNotMatch(t, /you have (a|an)\b|diagnos|not allowed|may not/i);
});

test('a beginner who wants a 5 km and trains 3 times gets the 5 km plan first', () => {
  const s = suggestPrograms({ sport: 'running', level: 'beginner', goal: 'Mijn eerste 5 km lopen', training_days: [1, 3, 6] }, CAT);
  assert.equal(s[0].plan.title, '5 km in 12 weken (3× per week)');
  assert.match(s[0].why, /goal|distance/);
  assert.ok(!s.some((x) => x.plan.title.startsWith('Marathon')), 'no marathon for a beginner');
});

test('the goal words beat the sport: a runner who wants to lose weight sees weight loss', () => {
  const s = suggestPrograms({ sport: 'running', level: 'intermediate', goal: 'afvallen en fitter worden', training_days: [2, 4, 6] }, CAT);
  assert.equal(s[0].plan.goal, 'fat_loss');
});

test('days and level steer within a sport; nothing that does not fit at all', () => {
  const s = suggestPrograms({ sport: 'hyrox', level: 'beginner', goal: '', training_days: [1, 4] }, CAT);
  assert.equal(s[0].plan.title, 'Hyrox basis (2× per week)');
  assert.ok(!s.some((x) => x.plan.title.includes('elite')));
  assert.deepEqual(suggestPrograms({ sport: 'other', level: '', goal: '', training_days: [] }, CAT), []);
});

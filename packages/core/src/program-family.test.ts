import test from 'node:test';
import assert from 'node:assert/strict';
import { bareTitle, CATEGORIES, categoryOf, families, familyTitle } from './program-family.ts';
const p = (title: string, goal: string, d: number, level = 2) => ({ id: `${title}${d}`, title, goal, level, sessions_per_week: d, duration_weeks: 12 });

test('days a week is a setting, not another program', () => {
  const f = families([p('Marathon (5× per week)', 'running', 5), p('Marathon (3× per week)', 'running', 3), p('Marathon (4× per week)', 'running', 4), p('Halve marathon (3× per week)', 'running', 3)]);
  assert.equal(f.length, 2);
  assert.deepEqual(f[0].plans.map((x) => x.sessions_per_week), [3, 4, 5]);
  assert.equal(f[0].main.sessions_per_week, 3);
  assert.equal(families([p('Marathon (4× per week)', 'running', 4), p('Marathon (5× per week)', 'running', 5)], 5)[0].main.sessions_per_week, 5);
});
test('all Hyrox programs are one, and full body too', () => {
  assert.equal(families([p('Hyrox basis (2× per week)', 'hyrox', 2), p('Hyrox in 12 weken', 'hyrox', 4), p('Hyrox elite (6× per week)', 'hyrox', 6)]).length, 1);
  const f = families([p('Full body 2× per week', 'strength', 2), p('Full body 3× per week', 'strength', 3), p('Kracht 5× per week (squat, bench, deadlift)', 'strength', 5)]);
  assert.equal(f.length, 2);
  assert.equal(familyTitle(f[0], 'Full body 3× par semaine'), 'Full body');
});
test('titles in three languages lose only the days', () => {
  assert.equal(bareTitle('Semi-marathon (3× par semaine)'), 'Semi-marathon');
  assert.equal(bareTitle('Half marathon (3× a week)'), 'Half marathon');
  assert.equal(bareTitle('Sterker worden (powerlifting-basis)'), 'Sterker worden (powerlifting-basis)');
});
test('ten categories, every goal in one of them', () => {
  assert.equal(CATEGORIES.length, 10);
  const all = CATEGORIES.flatMap((c) => c.goals);
  assert.equal(new Set(all).size, all.length);
  for (const g of ['strength', 'muscle', 'athletic', 'running', 'hyrox', 'fat_loss', 'posture', 'core_mobility', 'team_sport', 'swimming', 'cycling', 'triathlon', 'speed', 'stretching', 'boxing']) assert.ok(categoryOf(g), g);
});

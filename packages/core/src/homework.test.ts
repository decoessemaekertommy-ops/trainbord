import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { exerciseName, exerciseText, stretchText } from './exercise-text.ts';
import { holdCue } from './stretching.ts';
import { PRESETS, daysUntil, taskOpen, taskWeek } from './homework.ts';

test('a week of homework runs from Monday to today', () => {
  const days = ['2026-12-20', '2026-12-21', '2026-12-23', '2026-12-23', '2026-12-26'];
  assert.deepEqual(taskWeek(3, days, '2026-12-26'), { done: 3, goal: 3, today: true, full: true });
  assert.deepEqual(taskWeek(3, days, '2026-12-27'), { done: 3, goal: 3, today: false, full: true });
  assert.deepEqual(taskWeek(3, days, '2026-12-28'), { done: 0, goal: 3, today: false, full: false });
});
test('a task ends on its last day or when the coach stops it', () => {
  assert.equal(taskOpen({ until: '2026-12-26', ended_at: null }, '2026-12-26'), true);
  assert.equal(taskOpen({ until: '2026-12-25', ended_at: null }, '2026-12-26'), false);
  assert.equal(taskOpen({ until: null, ended_at: 'x' }, '2026-12-26'), false);
});
test('days until counts calendar days, also over the change of the clock', () => {
  assert.equal(daysUntil('2026-12-26', '2026-12-29'), 3);
  assert.equal(daysUntil('2027-03-27', '2027-03-29'), 2);
});
test('every ready-made task reads well in English and French', () => {
  for (const lang of ['en', 'fr'] as const) {
    const d = JSON.parse(readFileSync(new URL(`../../../apps/web/public/exercises-${lang}.json`, import.meta.url), 'utf8'));
    const say = (s: string) => exerciseText(s, lang, d, lang === 'fr' ? (q) => { const t = stretchText(q, 'fr'); return t === q ? undefined : t; } : undefined);
    const same = ['Dead bug', 'World’s greatest stretch'];
    for (const p of PRESETS) for (const i of p.items) {
      assert.ok(exerciseName(i.name, d) !== i.name || say(i.name) !== i.name || same.includes(i.name), `${lang}: ${i.name}`);
      assert.ok(!/per kant|herhalingen|richting/.test(say(i.amount)), `${lang}: ${i.amount}`);
    }
  }
});
test('every ready-made exercise has an explanation to look at', () => {
  const g = JSON.parse(readFileSync(new URL('../../../apps/web/public/generator.json', import.meta.url), 'utf8'));
  const all = new Map<string, string>([...g.cooldown, ...g.warmup, ...g.stretch, ...g.ex].map((x: { n: string; q?: string }) => [x.n, x.q ?? '']));
  for (const p of PRESETS) for (const i of p.items) assert.ok(all.get(i.name) || holdCue(i.name), i.name);
});

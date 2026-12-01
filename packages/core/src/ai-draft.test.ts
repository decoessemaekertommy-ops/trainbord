import assert from 'node:assert/strict';
import { test } from 'node:test';
import { expandDraft, itemLine, scaleItem, tidy, type Draft, DEFAULT_ITEM } from './ai-draft.ts';

const it = (o: Partial<typeof DEFAULT_ITEM>) => ({ ...DEFAULT_ITEM, ...o });
const draft: Draft = {
  title: 'Test', summary: '', kind: 'strength', safety_notes: [],
  sessions: [
    { day: 4, title: 'B', kind: 'run', est_minutes: 40, notes: '', items: [it({ name: 'Easy run', duration_s: 1800 })] },
    { day: 1, title: 'A', kind: 'weird', est_minutes: 60, notes: 'Focus', items: [it({ name: 'Warm-up', duration_s: 300 }), it({ name: 'Squat', sets: 4, reps_min: 6, reps_max: 8, rpe: 7 }), it({ name: '  ', sets: 3 })] },
  ],
  weeks: [{ week: 1, volume: 1, focus: 'Rustig starten' }, { week: 2, volume: 1.1, focus: '' }, { week: 3, volume: 0.6, focus: 'Deload' }],
};

test('expands every week and day in order', () => {
  const rows = expandDraft(draft);
  assert.equal(rows.length, 6);
  assert.deepEqual(rows.slice(0, 2).map((r) => [r.week, r.day, r.position]), [[1, 1, 0], [1, 4, 1]]);
  assert.equal(rows[0].kind, 'other');
  assert.match(rows[0].notes, /Week 1: Rustig starten/);
  assert.equal(rows[0].items.length, 2, 'blank names dropped');
});

test('volume scales the main work, not the warm-up', () => {
  const rows = expandDraft(draft);
  const deload = rows.find((r) => r.week === 3 && r.day === 1)!;
  assert.equal(deload.items[0].duration_s, 300);
  assert.equal(deload.items[1].sets, 2);
  assert.equal(deload.items[1].rpe, 6, 'deload lowers effort');
  assert.equal(rows.find((r) => r.week === 2 && r.day === 4)!.items[0].duration_s, 1980);
});

test('scaleItem never goes below one set', () => {
  assert.equal(scaleItem(it({ name: 'Plank', sets: 2 }), 0.5).sets, 1);
  assert.equal(scaleItem(it({ name: 'Row', sets: 1, duration_s: 600 }), 0.5).duration_s, 300);
});

test('itemLine reads like a prescription', () => {
  assert.equal(itemLine(it({ sets: 3, reps_min: 8, reps_max: 10, rpe: 7, rest_s: 90 })), '3 × 8–10 · RPE 7 · rest 90 s');
  assert.equal(itemLine(it({ duration_s: 1200 })), '20 min');
  assert.equal(itemLine(it({ distance_m: 5000 })), '5 km');
});

test('tidy fixes values the database would refuse', () => {
  const t = tidy(it({ name: 'X', sets: 0, reps_min: 12, reps_max: 8, rpe: 0.5, rest_s: -5 }));
  assert.deepEqual([t.sets, t.reps_min, t.reps_max, t.rpe, t.rest_s], [null, 8, 12, 1, null]);
});

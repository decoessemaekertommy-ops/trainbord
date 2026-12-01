import assert from 'node:assert/strict';
import { test } from 'node:test';
import { describeLast, roundTo, step, suggestLoad } from './progression.ts';

const sets = (load: number, reps: number[]) => reps.map((r) => ({ load_kg: load, reps: r, completed: true, kind: 'working' }));

test('increments: dumbbells 2 kg, heavy lower-body lifts 5 kg, the rest 2.5 kg', () => {
  assert.equal(step('Dumbbell bench press', 20), 2);
  assert.equal(step('Goblet squat', 16), 2);
  assert.equal(step('Back squat', 80), 5);
  assert.equal(step('Back squat', 30), 2.5);
  assert.equal(step('Bench press', 80), 2.5);
  assert.equal(roundTo(61.3, 2.5), 62.5);
  assert.equal(roundTo(61.3, 2.5, 'down'), 60);
});

test('percentage of 1RM uses the known 1RM', () => {
  const s = suggestLoad('Squat', { sets: 4, reps_min: 3, reps_max: 3, load_pct_1rm: 85 }, null, 140);
  assert.equal(s?.kg, 120);
  assert.match(s!.why, /85% of 1RM 140 kg/);
  // no 1RM yet: ask for it
  assert.equal(suggestLoad('Squat', { sets: 4, reps_min: 3, load_pct_1rm: 85 }, null, null)?.kind, 'need1rm');
});

test('double progression: all reps at the top of the range → heavier', () => {
  const s = suggestLoad('Bench press', { sets: 3, reps_min: 8, reps_max: 10 }, { target: { sets: 3, reps_min: 8, reps_max: 10 }, sets: sets(60, [10, 10, 10]) }, null);
  assert.equal(s?.kg, 62.5);
  assert.equal(s?.kind, 'up');
});

test('double progression: inside the range → same weight, aim for more reps', () => {
  const s = suggestLoad('Bench press', { sets: 3, reps_min: 8, reps_max: 10 }, { target: { sets: 3, reps_min: 8, reps_max: 10 }, sets: sets(60, [10, 9, 8]) }, null);
  assert.equal(s?.kg, 60);
  assert.equal(s?.kind, 'same');
});

test('missed the bottom of the range in most sets → 5% lighter', () => {
  const s = suggestLoad('Bench press', { sets: 3, reps_min: 8, reps_max: 10 }, { target: { sets: 3, reps_min: 8, reps_max: 10 }, sets: sets(60, [8, 6, 5]) }, null);
  assert.equal(s?.kg, 57.5);
  assert.equal(s?.kind, 'down');
});

test('fewer reps or higher RPE than last time → heavier, from the estimated 1RM', () => {
  // last: 4 × 10 at 60 kg, RPE 7 (3 in reserve) → this week 4 × 8 at RPE 8 (2 in reserve)
  const s = suggestLoad('Back squat', { sets: 4, reps_min: 8, reps_max: 8, rpe: 8 }, { target: { sets: 4, reps_min: 10, reps_max: 10, rpe: 7 }, sets: sets(60, [10, 10, 10, 10]) }, null);
  // e1RM = 60 × (1 + 13/30) = 86; load for 10 effective reps = 86 / (1 + 10/30) = 64.5 → 62.5 (rounded down, 2.5 kg steps below 40… 5 kg above: 60)
  assert.equal(s?.kind, 'up');
  assert.ok(s!.kg > 60 && s!.kg <= 65, `got ${s!.kg}`);
});

test('lighter week (lower RPE) → lighter weight', () => {
  const s = suggestLoad('Bench press', { sets: 2, reps_min: 10, reps_max: 10, rpe: 6 }, { target: { sets: 4, reps_min: 10, reps_max: 10, rpe: 8 }, sets: sets(60, [10, 10, 10, 10]) }, null);
  assert.equal(s?.kind, 'down');
  assert.ok(s!.kg < 60);
});

test('no history, bodyweight or time-based exercises → no number', () => {
  assert.equal(suggestLoad('Bench press', { sets: 3, reps_min: 8, reps_max: 10 }, null, null)?.kind, 'first');
  assert.equal(suggestLoad('Push-ups', { sets: 3, reps_min: 8, reps_max: 12 }, { target: {}, sets: [{ load_kg: null, reps: 12, completed: true, kind: 'working' }] }, null), null);
  assert.equal(suggestLoad('Plank 40 s', { sets: 3, duration_s: 40 }, null, null), null);
  // warm-up sets and unfinished sets do not count
  const s = suggestLoad('Bench press', { sets: 3, reps_min: 8, reps_max: 10 }, { target: { sets: 3, reps_min: 8, reps_max: 10 },
    sets: [{ load_kg: 40, reps: 10, completed: true, kind: 'warmup' }, ...sets(60, [10, 10, 10]), { load_kg: 100, reps: 1, completed: false, kind: 'working' }] }, null);
  assert.equal(s?.kg, 62.5);
});

test('last time reads as load × reps, sets at the same load grouped', () => {
  assert.equal(describeLast(sets(60, [10, 10, 9])), '60 kg × 10, 10, 9');
  assert.equal(describeLast([...sets(60, [10]), ...sets(62.5, [8, 8])]), '60 kg × 10 · 62,5 kg × 8, 8');
  assert.equal(describeLast([{ load_kg: null, reps: 12, completed: true }, { load_kg: 0, reps: 10, completed: true }]), '12, 10 reps');
  assert.equal(describeLast([{ load_kg: 40, reps: 10, completed: true, kind: 'warmup' }, { load_kg: 60, reps: 5, completed: false }]), '');
});

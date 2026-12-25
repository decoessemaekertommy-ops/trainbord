import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { badges } from './badges.ts';
import { blocks, isBarbell, platesPerSide, moveUp, toggleSuperset, warmupSets } from './lifting.ts';

const it = (id: string, group_label: string | null = null) => ({ id, group_label });

test('A1 and A2 are a superset; a letter alone, or one exercise left, is not', () => {
  const b = blocks([it('w'), it('x', 'A1'), it('y', 'A2'), it('z', 'B1'), it('q', 'B2'), it('r', 'C1')]);
  assert.deepEqual(b.map((x) => [x.superset, x.items.length]), [[null, 1], ['A', 2], ['B', 2], [null, 1]]);
  assert.ok(blocks([it('a', 'A'), it('b', 'A')]).every((x) => !x.superset));
});

test('join and take apart supersets', () => {
  assert.deepEqual(toggleSuperset([it('a'), it('b'), it('c')], 1), [it('a', 'A1'), it('b', 'A2')]);
  assert.deepEqual(toggleSuperset([it('a', 'A1'), it('b', 'A2'), it('c')], 2), [it('c', 'A3')]);
  assert.deepEqual(toggleSuperset([it('a', 'A1'), it('b', 'A2'), it('c')], 1), [it('a'), it('b')]);
  assert.deepEqual(toggleSuperset([it('a'), it('b'), it('c', 'A1'), it('d', 'A2')], 1), [it('a', 'A1'), it('b', 'A2'), it('c', 'B1'), it('d', 'B2')]);
  assert.deepEqual(toggleSuperset([it('a', 'A'), it('b', 'B'), it('c', 'B')], 1), [it('a', 'A1'), it('b', 'A2')]);
  assert.deepEqual(toggleSuperset([it('a')], 0), []);
});

test('plates on each side of the bar', () => {
  assert.deepEqual(platesPerSide(62.5, 20), { plates: [20, 1.25], left: 0 });
  assert.deepEqual(platesPerSide(140, 20), { plates: [25, 25, 10], left: 0 });
  assert.deepEqual(platesPerSide(20, 20), { plates: [], left: 0 });
  assert.deepEqual(platesPerSide(61, 20), { plates: [20], left: 1 });
  assert.equal(platesPerSide(15, 20), null);
});

test('which exercises use a bar', () => {
  for (const n of ['Back squat', 'Bench press', 'Roemeense deadlift', 'Deadlift', 'Overhead press', 'Hip thrust', 'Barbell row', 'Back squat of goblet squat', 'Squat: top set']) assert.ok(isBarbell(n), n);
  for (const n of ['Goblet squat', 'Dumbbell bench press', 'Roemeense deadlift met dumbbells', 'Trap bar deadlift', 'Leg press', 'Lat pulldown', 'Bulgarian split squat', 'Goblet squat of back squat', 'Push-ups', 'Hack squat of goblet squat']) assert.ok(!isBarbell(n), n);
});

test('warm-up sets climb and stay under the working weight', () => {
  assert.deepEqual(warmupSets('Back squat', 100), [{ kg: 20, reps: 10 }, { kg: 50, reps: 8 }, { kg: 70, reps: 5 }, { kg: 85, reps: 2 }]);
  assert.deepEqual(warmupSets('Bench press', 30), [{ kg: 20, reps: 10 }, { kg: 22.5, reps: 5 }]);
  assert.deepEqual(warmupSets('Goblet squat', 20), [{ kg: 10, reps: 10 }, { kg: 16, reps: 5 }]);
  assert.deepEqual(warmupSets('Back squat', 20), []);
});

test('the database gives notice of the same badges as the app shows', () => {
  const sql = readFileSync(new URL('../../../supabase/migrations/20261225120000_badge_notices.sql', import.meta.url), 'utf8');
  for (const f of ['trainings', 'weeks', 'records', 'kilos']) {
    const g = new RegExp(`'${f}-' \\|\\| g(?: k)? from unnest\\(array\\[([^\\]]+)\\]`).exec(sql)![1].split(',').map(Number);
    assert.deepEqual(g, badges([]).list.filter((b) => b.family === f).map((b) => b.goal), f);
  }
});

test('moving an exercise up never splits a superset', () => {
  const at = (...l: [string, string | null][]) => l.map(([id, group_label], position) => ({ id, group_label, position }));
  const after = (items: ReturnType<typeof at>, i: number) => {
    const c = new Map(moveUp(items, i).map((x) => [x.id, x]));
    return items.map((x) => ({ ...x, ...c.get(x.id) })).sort((a, b) => a.position - b.position).map((x) => x.id + (x.group_label ?? '')).join(' ');
  };
  const w = at(['s', null], ['p', 'A1'], ['r', 'A2'], ['k', null]);
  assert.equal(after(w, 3), 's k pA1 rA2');
  assert.equal(after(w, 2), 's rA1 pA2 k');
  assert.equal(after(w, 1), 'pA1 rA2 s k');
  assert.equal(after(at(['p', 'A1'], ['r', 'A2'], ['x', 'B1'], ['y', 'B2']), 2), 'xA1 yA2 pB1 rB2');
  assert.deepEqual(moveUp(w, 0), []);
});

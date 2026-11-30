import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MATERIAL_GROUPS, MATERIALS, WEIGHTS, storedCount } from './materials.ts';

test('every material belongs to a known group and keys are unique', () => {
  const groups = new Set(MATERIAL_GROUPS.map((g) => g.k));
  assert.ok(MATERIALS.every((m) => groups.has(m.g)));
  assert.equal(new Set(MATERIALS.map((m) => m.k)).size, MATERIALS.length);
  assert.ok(Object.keys(WEIGHTS).every((k) => MATERIALS.some((m) => m.k === k)));
});

test('stored counts follow the generator rules', () => {
  const db = MATERIALS.find((m) => m.k === 'db')!, trap = MATERIALS.find((m) => m.k === 'trap')!;
  assert.equal(storedCount(db, 0), 1);
  assert.equal(storedCount(db, 250), 99);
  assert.equal(storedCount(trap, 1), 999);
});

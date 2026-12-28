import test from 'node:test';
import assert from 'node:assert/strict';
import { BELLA_LEVELS, bellaNow } from './bella-level.ts';
const day = (n: number) => new Date(Date.UTC(2026, 0, 1 + n)).toISOString().slice(0, 10);
const list = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `w${i}`, day: day(i) }));

test('Bella starts at 4 kg and ends at 32 kg', () => {
  assert.deepEqual([bellaNow([]).now.kg, bellaNow([]).left], [4, 3]);
  assert.equal(bellaNow(list(10)).now.kg, 12);
  assert.deepEqual([bellaNow(list(400)).now.kg, bellaNow(list(400)).next], [32, null]);
  assert.ok(BELLA_LEVELS.every((l, i) => !i || (l.kg > BELLA_LEVELS[i - 1].kg && l.days > BELLA_LEVELS[i - 1].days)));
});
test('two trainings on one day count once', () => {
  assert.equal(bellaNow([{ id: 'a', day: day(0) }, { id: 'b', day: day(0) }, { id: 'c', day: day(1) }]).days, 2);
});
test('only the training that did it makes her grow', () => {
  assert.equal(bellaNow(list(3), 'w2').grew?.kg, 4);
  assert.equal(bellaNow(list(3), 'w1').grew, null);
  assert.equal(bellaNow(list(12), 'w9').grew?.kg, 8);
  assert.equal(bellaNow([...list(3), { id: 'again', day: day(2) }], 'again').grew, null);
});

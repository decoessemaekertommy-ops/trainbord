import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
// What a workout without equipment may hold: nothing that needs a bar, a bench, a ball or a towel around a post.
const { ex } = JSON.parse(fs.readFileSync(new URL('../../../apps/web/public/generator.json', import.meta.url), 'utf8')) as { ex: { n: string; m: string[]; q?: string }[] };
test('an exercise without equipment does not need equipment', () => {
  const bad = ex.filter((e) => !e.m.length && !/stretch|yoga/i.test(e.n) && (/\b(dips?|trx|dumbbell|kettlebell|fitbal|handdoek|touw|decline|captain|rack|ab wheel|borstdip|inverted row)\b/i.test(e.n) || /\b(naar|aan) de (stang|bank|bar)\b|stevige paal/i.test(e.q ?? '')));
  assert.deepEqual(bad.map((e) => e.n).filter((n) => n !== 'Tricepsdips op de grond'), []);
});

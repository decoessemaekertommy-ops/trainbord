import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { allSteps, easierHarder, known } from './easier-harder.ts';

const read = (f: string) => JSON.parse(readFileSync(new URL(`../../../apps/web/public/${f}`, import.meta.url), 'utf8'));
type Ex = { n: string; e?: string; h?: string };

test('every exercise of the generator has an easier and a harder version', () => {
  const ex = read('generator.json').ex as Ex[];
  for (const e of ex) {
    const s = easierHarder(e.n, e);
    assert.ok(s?.easier && s.harder && s.easier !== s.harder, e.n);
  }
  assert.ok(ex.filter((e) => !e.e && !known(e.n)).length < 15);   // nearly all of them by a rule of their own
});
test('hand-written versions go first', () => {
  assert.deepEqual(easierHarder('Plank', { e: 'a', h: 'b' }), { easier: 'a', harder: 'b' });
});
test('warm-up, cool-down and rest have none', () => {
  for (const n of ['Opwarming 10 min', 'Cooldown 5 min', 'Rustig fietsen of wandelen 12 min', 'Rust 2 min', '']) assert.equal(easierHarder(n), null);
});
test('the right kind of movement', () => {
  const is = (n: string, x: RegExp) => assert.match(easierHarder(n)!.easier, x, n);
  is('Push-ups', /knieën/); is('Push-up op de knieën', /muur/); is('Pull-ups', /hulpband/); is('Back squat of goblet squat', /^Goblet squat/); is('Goblet squat', /bank/);
  is('Roemeense deadlift', /onder de knie/); is('Roeien', /praattempo/); is('Roeien met kettlebell, twee armen', /bank/); is('Duurloop: 40 min', /wandel/); is('Rustige duurloop 42 min', /wandel/); is('Rustig duurwerk 24 min', /wandel/); is('Staand kuitheffen met dumbbells', /steun/);
});
test('every text is translated', () => {
  for (const f of ['exercises-en.json', 'exercises-fr.json']) { const d = read(f).s; for (const t of allSteps()) assert.ok(d[t], `${f}: ${t}`); }
});

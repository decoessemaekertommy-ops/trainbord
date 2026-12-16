import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { AIM_DRILLS, aimsFromScreening } from './corrective.ts';
import { type GenData, type Options, generate } from './generator.ts';

const data: GenData = JSON.parse(readFileSync(new URL('../../../apps/web/public/generator.json', import.meta.url), 'utf8'));
const base: Options = {
  mode: 'pt', people: 1, warmup: 12, core: 43, cooldown: 5, space: 'fitness', level: 'gemengd', injuries: '',
  mats: { matten: 1, db: 2, kb: 1, el: 1, bank: 1, loop: 1, roller: 1 },
  blocks: [{ form: 'klassikaal', goal: 'kracht', focus: 'lower', rounds: 3, count: 4 }],
};

test('every drill and stretch named for an aim exists in the generator data', () => {
  for (const [aim, d] of Object.entries(AIM_DRILLS)) {
    for (const n of d.warm) assert.ok(data.warmup.some((w) => w.n === n), `${aim}: ${n}`);
    for (const n of d.cool) assert.ok(data.cooldown.some((c) => c.n === n), `${aim}: ${n}`);
  }
});

test('the screening points to aims, most often named first', () => {
  const a = { ohs: 'Knees move in|Heels come up|Feet flatten', sls_r: 'Knee moves in (valgus)', thomas_l: 'Resting thigh rises (hip flexors)', aslr_r: 'Below the kneecap (not good)' };
  assert.deepEqual(aimsFromScreening(a), ['glutes', 'ankle', 'hips']);
  assert.deepEqual(aimsFromScreening({}), []);
});

test('the aims go first in the warm-up and the cool-down, and the warm-up keeps its time', () => {
  for (let seed = 1; seed <= 8; seed++) {
    const s = generate({ ...base, aims: ['glutes', 'ankle', 'hips'] }, data, seed);
    assert.equal(s.warmup.reduce((x, w) => x + w.seconds, 0), 12 * 60);
    const aimed = s.warmup.filter((w) => w.aim).map((w) => w.aim);
    assert.ok(aimed.length >= 2, `seed ${seed}: ${aimed}`);
    assert.ok(s.cooldown.some((c) => c.aim), `seed ${seed}: cool-down`);
  }
  assert.ok(!generate(base, data, 1).warmup.some((w) => w.aim));
});

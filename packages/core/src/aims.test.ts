import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { AIMS, type Aim, aimBlocks, aimTimes } from './aims.ts';
import { type GenData, type Mode, generate } from './generator.ts';

const data: GenData = JSON.parse(readFileSync(new URL('../../../apps/web/public/generator.json', import.meta.url), 'utf8'));
const FORMS: Record<Mode, string[]> = {
  pt: ['klassikaal', 'circuit', 'emom', 'amrap', 'tabata', 'piramide'],
  duo: ['partner', 'klassikaal', 'circuit', 'emom', 'amrap', 'tabata', 'piramide'],
  group: ['circuit', 'klassikaal', 'tabata', 'emom', 'amrap', 'partner', 'piramide'],
};

test('every aim gives a full session for personal, duo and group training', () => {
  for (const { k } of AIMS.filter((a) => a.k !== 'hyrox')) {
    for (const mode of ['pt', 'duo', 'group'] as Mode[]) {
      const blocks = aimBlocks(k as Exclude<Aim, 'hyrox'>, mode);
      for (const b of blocks) assert.ok(FORMS[mode].includes(b.form), `${k}/${mode}: ${b.form} is a form for ${mode}`);
      const t = aimTimes(k, mode);
      const s = generate({ mode, people: mode === 'pt' ? 1 : mode === 'duo' ? 2 : 12, ...t, space: 'fitness', level: 'gemengd', injuries: '', mats: { matten: 12, db: 12, kb: 6 }, blocks, aim: k }, data, 3);
      assert.equal(s.blocks.length, blocks.length, `${k}/${mode}`);
      assert.ok(s.blocks.every((b) => b.items.length > 0), `${k}/${mode}: every block has exercises`);
      assert.ok(s.cooldown.some((c) => c.phase === 'Static stretch'), `${k}/${mode}: stretching`);
    }
  }
});

test('strength works heavy and few reps, conditioning works on the heart', () => {
  assert.ok(aimBlocks('strength', 'pt').every((b) => b.goal === 'kracht'));
  assert.ok(aimBlocks('conditioning', 'group').every((b) => b.goal === 'cardio'));
  assert.equal(aimTimes('hyrox', 'pt').warmup, 12);
});

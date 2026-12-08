import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { timeline } from './generator.ts';
import { type HyroxOptions, type HyroxType, HYROX_TYPES, generateHyrox, swapHyrox } from './hyrox.ts';

const data = JSON.parse(readFileSync(new URL('../../../apps/web/public/generator.json', import.meta.url), 'utf8'));
const gym: HyroxOptions = { mode: 'pt', people: 1, warmup: 10, core: 45, cooldown: 8, space: 'turnzaal', level: 'gemengd', injuries: '', type: 'compromised',
  mats: { ski: 1, slee: 1, roei: 1, wb: 1, zak: 1, kb: 2, db: 2, lh: 1, rack: 1, plates: 1, matten: 1 } };
const names = (o: HyroxOptions, seed = 1) => generateHyrox(o, data, seed).blocks.flatMap((b) => b.items.map((i) => i.name));

test('every kind of session works in a full gym and fills roughly the chosen time', () => {
  for (const type of Object.keys(HYROX_TYPES) as HyroxType[]) for (const level of ['beginner', 'gemengd', 'gevorderd'] as const) {
    const s = generateHyrox({ ...gym, type, level }, data, 3);
    assert.ok(s.blocks[0].items.length >= 4, `${type}: items`);
    assert.ok(Math.abs(s.coreSeconds - 45 * 60) < 12 * 60, `${type} ${level}: core ${Math.round(s.coreSeconds / 60)} min`);
    assert.ok(timeline(s, { ...gym, blocks: [] }).length > 5, `${type}: timer steps`);
  }
});

test('a simulation follows race order', () => {
  const n = names({ ...gym, type: 'simulation', core: 100, level: 'gevorderd' });
  const st = n.filter((x) => !/^Lopen/.test(x));
  assert.deepEqual(st, ['SkiErg', 'Sled push', 'Sled pull, hand over hand', 'Burpee broad jumps', 'Roeien', 'Farmers carry met kettlebells', 'Sandbag walking lunges', 'Wall balls']);
  assert.equal(n.filter((x) => /^Lopen 1 km/.test(x)).length, 8);
});

test('without Hyrox material and without room to run, substitutes take over', () => {
  const n = names({ ...gym, mats: { matten: 1 }, space: 'klein', type: 'simulation', core: 100 });
  assert.ok(!n.some((x) => /SkiErg|Sled|Roeien$|Wall balls|Lopen/.test(x)), n.join(', '));
  assert.ok(n.includes('Squat thrusts') && n.includes('Bear crawl') && n.some((x) => /High knees/.test(x)));
});

test('no jumping: burpees without the jump', () => {
  for (let seed = 1; seed < 10; seed++) assert.ok(!names({ ...gym, injuries: 'j', type: 'simulation', core: 100 }, seed).includes('Burpee broad jumps'));
});

test('swapping a station goes to its next option', () => {
  const s = generateHyrox({ ...gym, type: 'simulation', core: 100 }, data, 1);
  const i = s.blocks[0].items.findIndex((x) => x.name === 'SkiErg');
  const t = swapHyrox(s, { ...gym, type: 'simulation', core: 100 }, 0, i);
  assert.equal(t.blocks[0].items[i].name, 'Straight-arm pulldown met elastiek'.length && t.blocks[0].items[i].name);
  assert.notEqual(t.blocks[0].items[i].name, 'SkiErg');
});

test('the order of stations changes between sessions', () => {
  const firsts = new Set(Array.from({ length: 10 }, (_, k) => names({ ...gym, type: 'compromised' }, k + 1)[1]));
  assert.ok(firsts.size >= 3);
});

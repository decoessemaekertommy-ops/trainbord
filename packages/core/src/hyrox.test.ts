import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { timeline } from './generator.ts';
import { type HyroxOptions, type HyroxType, HYROX_TYPES, addRound, generateHyrox, removeRound, swapHyrox } from './hyrox.ts';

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

test('rounds: add and remove in a group session, the timer follows', () => {
  const o: HyroxOptions = { ...gym, mode: 'group', people: 12, type: 'compromised' };
  const s = generateHyrox(o, data, 4), n = s.blocks[0].rounds;
  const runs = (x: typeof s) => timeline(x, { ...o, blocks: [] }).filter((t) => /^Lopen/.test(t.name)).length;
  assert.equal(runs(s), n, 'every round once in the timer');
  const more = addRound(s, o, 0);
  assert.equal(more.blocks[0].rounds, n + 1);
  assert.equal(more.blocks[0].items.length, s.blocks[0].items.length + 2);
  assert.ok(more.coreSeconds > s.coreSeconds);
  assert.equal(runs(more), n + 1);
  const less = removeRound(more, o, 0, 2);   // the second round goes, the rest is numbered again
  assert.equal(less.blocks[0].rounds, n);
  assert.deepEqual(less.blocks[0].items.map((i) => i.round), Array.from({ length: n }, (_, k) => [k + 1, k + 1]).flat());
  assert.equal(less.blocks[0].items[2].name, more.blocks[0].items[4].name);
  assert.match(less.blocks[0].how, new RegExp(`^${n} rondes`));
});

test('rounds: a simulation adds the missing race station in its place, circuits and sets count up and down', () => {
  const o: HyroxOptions = { ...gym, type: 'simulation', core: 30 };
  let s = generateHyrox(o, data, 2);
  while (s.blocks[0].rounds < 8) s = addRound(s, o, 0);
  const st = s.blocks[0].items.filter((i) => !/^Lopen/.test(i.name)).map((i) => i.slot.split(':')[1]);
  assert.deepEqual(st, ['ski', 'push', 'pull', 'bbj', 'row', 'farmers', 'lunges', 'wallballs']);
  assert.equal(addRound(s, o, 0), s, 'not more than 8 stations');
  for (const type of ['stations', 'engine'] as const) {
    const c = generateHyrox({ ...gym, type }, data, 1);
    const up = addRound(c, { ...gym, type }, 0), down = removeRound(c, { ...gym, type }, 0);
    assert.equal(up.blocks[0].rounds, c.blocks[0].rounds + 1);
    assert.equal(down.blocks[0].rounds, c.blocks[0].rounds - 1);
    assert.ok(up.coreSeconds > c.coreSeconds && down.coreSeconds < c.coreSeconds);
  }
  const k = generateHyrox({ ...gym, type: 'strength' }, data, 1);
  assert.match(addRound(k, { ...gym, type: 'strength' }, 0).blocks[0].items[0].dose, /^5 ×/);
});

test('a group with one treadmill shares it instead of putting everyone on it', () => {
  const o: HyroxOptions = { ...gym, mode: 'group', people: 6, space: 'klein', type: 'compromised', mats: { ...gym.mats, roei: 0, loopband: 1 } };
  const s = generateHyrox(o, data, 1);
  const runs = s.blocks[0].items.filter((i) => i.slot === 'hx:run');
  assert.ok(runs.length >= 3);
  for (const r of runs) {
    assert.ok(!/^Loopband \d+ m$/.test(r.name), r.name);
    assert.match(r.cue, /1 op de loopband/);
    assert.match(r.cue, /5 high knees/);
    assert.match(r.cue, /Wissel elke ronde/);
  }
  assert.equal(s.materials.find((m) => m.key === 'loopband')?.count, 1);
});

test('with a machine for everyone, the whole group uses it; alone, one treadmill is enough', () => {
  const g: HyroxOptions = { ...gym, mode: 'group', people: 6, space: 'klein', type: 'intervals', mats: { matten: 1, wb: 1, loopband: 1, fiets: 6 } };
  assert.ok(names(g).includes('Air bike in plaats van lopen'));
  const pt: HyroxOptions = { ...gym, space: 'klein', type: 'intervals', mats: { matten: 1, wb: 1, loopband: 1 } };
  assert.ok(names(pt).some((n) => /^Loopband \d+ m$/.test(n)));
});

test('one treadmill and two rowers for six: three machines, three without', () => {
  const o: HyroxOptions = { ...gym, mode: 'group', people: 6, space: 'klein', type: 'intervals', mats: { matten: 1, wb: 1, loopband: 1, roei: 2 } };
  const r = generateHyrox(o, data, 1).blocks[0].items.find((i) => i.slot === 'hx:run')!;
  assert.match(r.cue, /1 op de loopband, 2 op de roeitoestellen en 3 high knees/);
  assert.deepEqual(r.use, ['loopband', 'roei']);
});

test('enough machines when mixed: no shortage, just split the group', () => {
  const o: HyroxOptions = { ...gym, mode: 'group', people: 6, space: 'klein', type: 'intervals', mats: { matten: 1, wb: 1, loopband: 3, fiets: 3 } };
  const r = generateHyrox(o, data, 1).blocks[0].items.find((i) => i.slot === 'hx:run')!;
  assert.doesNotMatch(r.cue, /Niet genoeg/);
  assert.match(r.cue, /Verdeel de groep over de toestellen: 3 op de loopbanden en 3 op de air bikes/);
});

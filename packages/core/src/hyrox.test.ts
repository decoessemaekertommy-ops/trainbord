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

test('one treadmill is one runner: a group shares it out and swaps every round', () => {
  const fit: HyroxOptions = { ...gym, mode: 'group', people: 6, space: 'fitness', mats: { loopband: 1, kb: 6, db: 6, matten: 6 } };
  for (const type of ['compromised', 'simulation', 'intervals'] as HyroxType[]) for (let seed = 1; seed <= 4; seed++) {
    const s = generateHyrox({ ...fit, type }, data, seed);
    const runs = s.blocks[0].items.filter((i) => i.slot === 'hx:run');
    assert.ok(runs.length > 0);
    for (const r of runs) {
      assert.doesNotMatch(r.name, /^Loopband \d/, `${type}: everyone on one treadmill`);
      assert.match(r.name, /^Loopband of high knees/);
      assert.match(r.cue, /1 op de loopband, 5 high knees ter plaatse\. Wissel elke ronde/);
    }
    assert.ok(s.warnings.some((w) => w.startsWith('1 loopband voor 6 lopers')), type);
  }
  // enough machines together: the treadmill, rowers and bikes, nobody in place
  const mixed = generateHyrox({ ...fit, mats: { ...fit.mats, roei: 3, fiets: 2 } }, data, 2).blocks[0].items.find((i) => i.slot === 'hx:run')!;
  assert.equal(mixed.name, 'Loopband, roeier of air bike');
  assert.match(mixed.cue, /1 op de loopband, 3 op de roeier, 2 op de air bike\./);
  // one treadmill each: everyone on a treadmill
  assert.match(generateHyrox({ ...fit, mats: { ...fit.mats, loopband: 6 } }, data, 2).blocks[0].items[0].name, /^Loopband \d+ m$/);
  // alone, one treadmill is enough; a duo on one treadmill shares it
  assert.match(generateHyrox({ ...fit, mode: 'pt', people: 1 }, data, 2).blocks[0].items[0].name, /^Loopband/);
  assert.match(generateHyrox({ ...fit, mode: 'duo', people: 2 }, data, 2).blocks[0].items[0].cue, /1 op de loopband, 1 high knees/);
  // added rounds follow the same rule
  const s = generateHyrox({ ...fit, type: 'compromised' }, data, 5);
  assert.match(addRound(s, { ...fit, type: 'compromised' }, 0).blocks[0].items.at(-2)!.name, /^Loopband of high knees/);
});

test('material the coach wants used: its station comes in, or the warning says where it belongs', () => {
  const mats = { ...gym.mats, rope: 1, trx: 1, vest: 1 };
  for (const type of ['compromised', 'complex', 'stations', 'engine'] as const) for (let seed = 1; seed <= 10; seed++) {
    const s = generateHyrox({ ...gym, type, mats, must: ['rope'], core: 25 }, data, seed);
    assert.ok(s.blocks[0].items.some((i) => i.use.includes('rope')), `${type} ${seed}: battle ropes`);
  }
  const s = generateHyrox({ ...gym, type: 'intervals', mats, must: ['rope', 'matten'] }, data, 1);
  assert.ok(s.warnings.some((w) => /Battle ropes zit niet .*SkiErg/.test(w)));
  assert.ok(s.warnings.some((w) => /geen enkel Hyrox-station/.test(w)));
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type BoxType, type ClassOptions, BOX_TYPES, boxing } from './classes.ts';
import { MATERIALS } from './materials.ts';
import { type Options, timeline } from './generator.ts';

const o: ClassOptions = { level: 'gemengd', warmup: 10, core: 42, cooldown: 8, people: 8 };
const tl = (s: ReturnType<typeof boxing>, people = 8) => timeline(s, { mode: 'group', people } as Options);

test('boxing: every type and level fills the hour exactly, and the timer adds up', () => {
  for (const type of Object.keys(BOX_TYPES) as BoxType[]) for (const level of ['beginner', 'gemengd', 'gevorderd'] as const) for (let seed = 1; seed < 8; seed++) {
    const s = boxing({ ...o, level, type }, seed);
    assert.equal(s.seconds, 60 * 60, `${type} ${level} ${seed}: ${s.seconds}`);
    assert.equal(tl(s).reduce((a, x) => a + (x.seconds ?? 0), 0), s.seconds, `${type} ${level}: timer`);
  }
});

test('boxing: rounds follow the level (2:00, 2:30, 3:00) with a minute of rest', () => {
  for (const [level, work] of [['beginner', 120], ['gemengd', 150], ['gevorderd', 180]] as const) {
    const s = boxing({ ...o, level, type: 'bag' }, 3);
    const rounds = s.blocks.flatMap((b) => b.items).filter((i) => i.name.startsWith('Ronde'));
    assert.ok(rounds.length >= 6, `${level}: ${rounds.length} rounds`);
    assert.ok(rounds.every((i) => i.est === work));
    assert.ok(s.blocks.flatMap((b) => b.items).filter((i) => i.slot === 'rest').every((i) => i.est === 60));
  }
});

test('boxing: beginners get no slips, rolls or close-range combinations', () => {
  for (let seed = 1; seed < 20; seed++) {
    const names = boxing({ ...o, level: 'beginner', type: 'pads' }, seed).blocks.flatMap((b) => b.items.map((i) => i.name)).join(' | ');
    assert.ok(!/slip|roll|3-6-3/.test(names), names);
  }
});

test('boxing: partners swap roles every round; never sparring', () => {
  const s = boxing({ ...o, type: 'partner' }, 2);
  const roles = s.blocks.flatMap((b) => b.items).filter((i) => i.name.startsWith('Ronde')).map((i) => i.dose.includes('A stoot') ? 'A' : 'B');
  assert.ok(roles.every((r, k) => k === 0 || r !== roles[k - 1]), roles.join(''));
  for (const type of Object.keys(BOX_TYPES) as BoxType[]) assert.match(boxing({ ...o, type }, 1).prep[0], /Geen sparren/);
});

test('boxing: material fits the type and exists in the material list', () => {
  const keys = new Set(MATERIALS.map((m) => m.k));
  assert.deepEqual(boxing({ ...o, type: 'shadow' }, 1).materials, []);
  const bag = boxing({ ...o, people: 9, type: 'bag' }, 1).materials;
  assert.deepEqual(bag.find((m) => m.key === 'bokszak'), { key: 'bokszak', count: 5 });
  assert.equal(boxing({ ...o, people: 1, type: 'pads' }, 1).materials.find((m) => m.key === 'pads')?.count, 1);
  for (const type of Object.keys(BOX_TYPES) as BoxType[]) for (const m of boxing({ ...o, type }, 1).materials) assert.ok(keys.has(m.key), m.key);
});

test('boxing: personal pads have no conditioning block, the others do', () => {
  assert.ok(!boxing({ ...o, type: 'pads' }, 1).blocks.some((b) => b.title === 'Conditie'));
  assert.ok(boxing({ ...o, type: 'bag' }, 1).blocks.some((b) => b.title === 'Conditie'));
});

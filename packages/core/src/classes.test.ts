import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type ClassOptions, type JumpType, type SpinType, JUMP_TYPES, SPIN_TYPES, spinning, swissjump } from './classes.ts';
import { type Options, timeline } from './generator.ts';

const o: ClassOptions = { level: 'gemengd', warmup: 8, core: 35, cooldown: 7, people: 12 };
const tl = (s: ReturnType<typeof spinning>) => timeline(s, { mode: 'group', people: 12 } as Options);

test('spinning: every type fills the time exactly, and the timer adds up', () => {
  for (const type of Object.keys(SPIN_TYPES) as SpinType[]) for (const level of ['beginner', 'gemengd', 'gevorderd'] as const) for (let seed = 1; seed < 6; seed++) {
    const s = spinning({ ...o, level, type }, seed);
    assert.equal(s.seconds, 50 * 60, `${type} ${level}`);
    assert.equal(tl(s).reduce((a, x) => a + (x.seconds ?? 0), 0), s.seconds, `${type}: timer`);
    assert.ok(s.blocks.every((b) => b.items.every((i) => i.rpe && i.rpe >= 3 && i.rpe <= 9)));
  }
});

test('spinning: the level changes the resistance', () => {
  const res = (l: 'beginner' | 'gevorderd') => spinning({ ...o, level: l, type: 'klim' }, 1).blocks[0].items.map((i) => Number(i.dose.match(/weerstand (\d+)/)![1]));
  assert.ok(res('gevorderd').every((r, k) => r >= res('beginner')[k]) && res('gevorderd').some((r, k) => r > res('beginner')[k]));
});

test('Swiss Jump: fills the time, low impact has no jumps, mix alternates with strength', () => {
  for (const type of Object.keys(JUMP_TYPES) as JumpType[]) for (let seed = 1; seed < 6; seed++) {
    const s = swissjump({ ...o, type }, seed);
    assert.equal(s.seconds, 50 * 60, `${type} ${seed}: ${s.seconds}`);
    assert.equal(tl(s).reduce((a, x) => a + (x.seconds ?? 0), 0), s.seconds, `${type}: timer`);
    const names = s.blocks.flatMap((b) => b.items.map((i) => i.name));
    if (type === 'low') assert.ok(!names.some((n) => /Tuck jump|Wisselsprong|Jumping jacks|Joggen op de tramp|Sprint op de tramp/.test(n)), names.join(', '));
    if (type === 'mix') for (const b of s.blocks.filter((x) => x.form === 'circuit')) assert.deepEqual(b.items.map((i) => i.slot), ['jump', 'strength', 'jump', 'strength']);
  }
});

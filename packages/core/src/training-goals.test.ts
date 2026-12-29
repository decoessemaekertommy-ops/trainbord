import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { type GenData, type Level, type Mode, type Options, WANT_NL, generate, lessonSplit, swap, timeline } from './generator.ts';
import { solo } from './single.ts';
import { SHAPES, type Shape, WANTS, type Want, wantsFor, withGoal } from './training-goals.ts';

const data = JSON.parse(readFileSync(new URL('../../../apps/web/public/generator.json', import.meta.url), 'utf8')) as GenData;
const LEVELS: Level[] = ['beginner', 'gemengd', 'gevorderd'], GEAR = [{}, { db: 12, kb: 6, mat: 16, el: 8 }];
const make = (mode: Mode, goal: Want, shape: Shape, x: Partial<Options> = {}) => withGoal({ mode, people: mode === 'pt' ? 1 : mode === 'duo' ? 2 : 14, ...(mode === 'group' ? { warmup: 10, core: 42, cooldown: 8 } : lessonSplit(60)), space: 'turnzaal', level: 'gemengd', mats: GEAR[1], injuries: '', blocks: [], want: { goal, shape }, ...x });
const each = (f: (o: Options, at: string) => void) => { for (const mode of ['pt', 'duo', 'group'] as Mode[]) for (const goal of wantsFor(mode)) for (const shape of (mode === 'group' ? Object.keys(SHAPES) : ['mix']) as Shape[]) for (const level of LEVELS) for (const mats of GEAR) f(make(mode, goal, shape, { level, mats }), `${mode} ${goal} ${shape} ${level}`); };

test('every goal fills an hour, without exercises of more than 50 seconds', () => {
  each((o, at) => {
    const s = generate(o, data, 5);
    assert.ok(Math.abs(s.seconds / 60 - 60) <= 1.6, `${at}: ${s.seconds / 60}`);
    for (const b of s.blocks) { assert.ok(b.work <= 50, `${at}: ${b.work} s`); assert.ok(b.items.length >= 2, at); }
    assert.ok(s.title.endsWith(WANT_NL[o.want!.goal]), s.title);
  });
});
test('short, long and small or large groups fit too', () => {
  for (const goal of ['afvallen', 'sterker', 'senior'] as Want[]) for (const shape of Object.keys(SHAPES) as Shape[]) for (const [warmup, core, cooldown] of [[5, 21, 4], [8, 31, 6], [13, 52, 10]]) for (const people of [4, 9, 25]) {
    const o = make('group', goal, shape, { warmup, core, cooldown, people }), s = generate(o, data, 2);
    assert.ok(Math.abs(s.seconds / 60 - warmup - core - cooldown) <= 2, `${goal} ${shape} ${core} ${people}: ${s.seconds / 60}`);
  }
});
test('a varied group training has stations, pairs and teams, and starts with an explanation', () => {
  const s = generate(make('group', 'afvallen', 'mix'), data, 3);
  assert.deepEqual(s.blocks.map((b) => b.form), ['circuit', 'partner', 'amrap']);
  assert.match(s.blocks[2].how, /^Teams van /); assert.equal(s.warmup.at(-1)!.name, 'Uitleg van de oefeningen');
});
test('fit and in balance: no jumping or fast work, also after a swap', () => {
  for (const mode of ['pt', 'duo', 'group'] as Mode[]) for (let seed = 0; seed < 12; seed++) {
    const o = make(mode, 'senior', 'mix'); let s = generate(o, data, seed); s = swap(s, o, data, 0, 0, seed + 1);
    for (const b of s.blocks) for (const i of b.items) assert.ok(!/jump|sprong|burpee|devil|sprint|swing|jack\b/i.test(i.name), i.name);
  }
});
test('without a goal the blocks of the coach stay', () => {
  const blocks = [{ form: 'circuit' as const, goal: 'power' as const, focus: 'full' as const, rounds: 3, count: 5 }];
  assert.deepEqual(withGoal({ ...make('pt', 'sterker', 'mix'), want: undefined, blocks }).blocks, blocks);
  assert.ok(Object.keys(WANTS).every((k) => WANT_NL[k]));
});
test('two halves: one runs, one lifts; the list of exercises takes no time', () => {
  const o = { kind: 'combo1', type: 'swap', minutes: 60, level: 'gemengd', mode: 'group', people: 12 } as const, s = solo({ ...o }, data, 1), steps = timeline(s, o as unknown as Options);
  assert.ok(steps.some((x) => /A loopt, B doet kracht/.test(x.name)) && steps.some((x) => /B loopt, A doet kracht/.test(x.name)));
  assert.ok(Math.abs(steps.reduce((a, x) => a + (x.seconds ?? 0), 0) - s.seconds) < 30);
  assert.ok(steps.every((x) => x.seconds));
});

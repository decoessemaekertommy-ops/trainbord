import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { boxing, spinning, SPIN_TYPES, type SpinType } from './classes.ts';
import { comboPlan } from './combo-plan.ts';
import { type GenData, type Options, cooldown, rng, timeline } from './generator.ts';
import { mobilityPlan } from './mobility-plan.ts';
import { SOLO_MINUTES, SOLO_TYPES, type SoloKind, type SoloOptions, solo, soloFits } from './single.ts';

const data = JSON.parse(readFileSync(new URL('../../../apps/web/public/generator.json', import.meta.url), 'utf8')) as GenData;
const LEVELS = ['beginner', 'gemengd', 'gevorderd'] as const;

test('one workout per sport fills the chosen time, and the timer agrees', () => {
  for (const kind of Object.keys(SOLO_TYPES) as SoloKind[]) for (const type of Object.keys(SOLO_TYPES[kind])) for (const minutes of SOLO_MINUTES[kind]) for (const level of LEVELS) for (const seed of [1, 8]) {
    if (!soloFits(kind, type, minutes)) continue;
    const o: SoloOptions = { kind, type, minutes, level, mode: 'pt', people: 1, tenK: seed > 1 ? 3000 : null, ftp: seed > 1 ? 220 : null, longest: 400, mats: { db: 4 } }, s = solo(o, data, seed), at = `${kind} ${type} ${minutes} ${level}`;
    assert.ok(Math.abs(s.seconds / 60 - minutes) <= (kind === 'swim1' ? 5 : 1.6), `${at}: ${s.seconds / 60}`);
    assert.ok(s.blocks.length && s.blocks.every((b) => b.items.length), at);
    if (kind === 'combo1') { assert.ok(s.blocks.some((b) => b.items.some((i) => /lopen|joggen/i.test(i.name))) && s.blocks.some((b) => b.items.some((i) => i.reps)), at); continue; }
    const t = timeline(s, o as unknown as Options).reduce((a, x) => a + (x.seconds ?? x.est ?? 0), 0);
    assert.ok(Math.abs(t - s.seconds) <= 30, `${at}: timer ${t}, session ${s.seconds}`);
  }
});
test('running and strength take turns: four days, two and two', () => {
  const p = comboPlan({ run: '10k', gym: 'runner', focus: 'even', level: 1, weeks: 12, days: [1, 3, 5, 7], raceDay: null, km: 15, longest: null, easy: 390, race: null, ground: 'flat', minutes: 45, gear: ['gym'], injuries: '' });
  assert.deepEqual([p.gymDays, p.runDays], [[1, 5], [3, 7]]);
});
test('a program for the ankles works on the ankles every day', () => {
  for (const w of mobilityPlan({ goal: 'ankles', level: 2, weeks: 8, days: [1, 3, 5], minutes: 15 }).weeks) for (const s of w.sessions) assert.ok(s.items.some((x) => /nkel|uit|muur|soleus|scheen/.test(x.exercise_name)), s.items.map((x) => x.exercise_name).join());
});
test('spinning: never above 110 rpm, standing never above 90, a calm start, no two tracks to the limit in a row', () => {
  for (const type of Object.keys(SPIN_TYPES) as SpinType[]) for (const level of LEVELS) for (let seed = 0; seed < 25; seed++) {
    const s = spinning({ type, level, warmup: 8, core: 45, cooldown: 7, people: 10 }, seed), top = s.blocks.map((b) => Math.max(...b.items.map((i) => i.rpe ?? 0)));
    for (const b of s.blocks) for (const i of b.items) { const r = Number(/(\d+) rpm/.exec(i.dose)![1]); assert.ok(r <= (i.dose.startsWith('staand') ? 90 : 110), `${i.name} ${i.dose}`); if (level === 'beginner') assert.ok(i.rpe! <= 8); }
    assert.ok(top[0] <= 8, `${type}: starts at ${top[0]}`);
    const limit = s.blocks.map((b) => /Tabata|Piramide|Intervallen/.test(b.title!)); limit.forEach((x, i) => assert.ok(!(x && limit[i + 1]), `${type} ${seed}`));
  }
});
test('boxing starts with the basics', () => {
  for (let seed = 0; seed < 20; seed++) assert.ok(!/Power|lichaam|ontwijk/.test(boxing({ type: 'pads', level: 'gevorderd', warmup: 10, core: 42, cooldown: 8, people: 1 }, seed).blocks[0].items[0].name));
});
test('no stretch that needs a partner, a ball or a strap that is not there', () => {
  for (let seed = 0; seed < 150; seed++) {
    const o = { mode: 'group', people: 10, space: 'turnzaal', level: 'gemengd', mats: {}, injuries: '', warmup: 10, core: 40, cooldown: 10, blocks: [{ form: 'circuit', goal: 'kracht', focus: 'full', rounds: 3, count: 6 }] } as Options;
    for (const x of cooldown(600, o, data, rng(seed))) assert.ok(!/met hulp|fitbal|met touw|met riem/.test(x.name), x.name);
  }
});

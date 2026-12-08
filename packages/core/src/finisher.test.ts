import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { type FinFocus, type GenData, type Options, generate, swap, timeline } from './generator.ts';
import { generateHyrox, swapHyrox } from './hyrox.ts';

const data: GenData = JSON.parse(readFileSync(new URL('../../../apps/web/public/generator.json', import.meta.url), 'utf8'));
const byName = new Map(data.ex.concat(data.stretch).map((e) => [e.n, e]));
const gym = { matten: 1, db: 6, kb: 4, lh: 1, el: 4, bank: 2, plates: 4, kabel: 1, rekstok: 1, roei: 2, box: 2, mb: 4 };
const base: Options = {
  mode: 'pt', people: 1, warmup: 10, core: 40, cooldown: 8, space: 'fitness', level: 'gemengd', injuries: '', mats: gym,
  blocks: [{ form: 'klassikaal', goal: 'kracht', focus: 'upper', rounds: 3, count: 4 }, { form: 'emom', goal: 'uithouding', focus: 'full', rounds: 2, count: 4 }],
};
const FOCI: FinFocus[] = ['core', 'armen', 'benen', 'conditie', 'explosief', 'grip'];
const last = (s: ReturnType<typeof generate>) => s.blocks[s.blocks.length - 1];

test('every focus gives a finisher at the end, with new exercises, in every mode', () => {
  for (const focus of FOCI) for (const mode of ['pt', 'duo', 'group'] as const) for (let seed = 1; seed <= 8; seed++) {
    const o: Options = { ...base, mode, people: mode === 'pt' ? 1 : mode === 'duo' ? 2 : 10, finisher: { focus, minutes: 8 } };
    const s = generate(o, data, seed), f = last(s);
    assert.equal(f.finisher, focus, `${focus} ${mode} ${seed}: ${s.warnings}`);
    assert.equal(f.title, 'Finisher');
    assert.ok(f.items.length >= 1);
    const before = new Set(s.blocks.slice(0, -1).flatMap((b) => b.items.map((i) => i.name)));
    for (const it of f.items) assert.ok(!before.has(it.name), `${it.name} is already in the session`);
    if (mode === 'pt') assert.notEqual(f.form, 'partner');
  }
});

test('the finisher comes out of the core: the total time stays what was chosen', () => {
  for (const focus of FOCI) for (const minutes of [4, 6, 8, 10]) for (let seed = 1; seed <= 6; seed++) {
    const o: Options = { ...base, blocks: [{ form: 'circuit', goal: 'uithouding', focus: 'full', rounds: 3, count: 5 }], finisher: { focus, minutes } };
    const s = generate(o, data, seed);
    assert.ok(Math.abs(s.coreSeconds - o.core * 60) <= 150, `${focus} ${minutes}: core ${s.coreSeconds} s`);
    assert.ok(Math.abs(last(s).seconds - minutes * 60) <= 90, `${focus} ${minutes}: finisher ${last(s).seconds} s (${last(s).form})`);
    // the timer has the same length as the session (for time counts up, so its expected time counts)
    const t = timeline(s, o).reduce((a, x) => a + (x.seconds ?? x.est ?? 0), 0);
    const wc = s.warmup.concat(s.cooldown).reduce((a, x) => a + x.seconds, 0);
    assert.ok(Math.abs(t - wc - s.coreSeconds) <= 5, `${focus} ${minutes}: timer ${t - wc} vs ${s.coreSeconds}`);
  }
});

test('the focus decides the exercises', () => {
  const mu = (n: string) => byName.get(n)!.mu[0];
  for (let seed = 1; seed <= 10; seed++) {
    const core = last(generate({ ...base, finisher: { focus: 'core', minutes: 6 } }, data, seed));
    for (const it of core.items) assert.ok(['abs', 'obliques', 'lowerback'].includes(mu(it.name)) || byName.get(it.name)!.c === 'romp', it.name);
    const arms = last(generate({ ...base, finisher: { focus: 'armen', minutes: 6 } }, data, seed));
    for (const it of arms.items) assert.ok(['biceps', 'triceps', 'forearms'].includes(mu(it.name)), it.name);
    const power = last(generate({ ...base, finisher: { focus: 'explosief', minutes: 6 } }, data, seed));
    assert.equal(power.form, 'emom', 'explosive work is short sets with full rest');
    for (const it of power.items) assert.match(byName.get(it.name)!.g ?? '', /p/, it.name);
  }
});

test('after a heavy leg session, a conditioning finisher has no jumps', () => {
  const legs: Options = { ...base, mats: { matten: 1, db: 2, kb: 1 }, blocks: [{ form: 'klassikaal', goal: 'kracht', focus: 'lower', rounds: 3, count: 4 }], finisher: { focus: 'conditie', minutes: 8 } };
  for (let seed = 1; seed <= 20; seed++) {
    const s = generate(legs, data, seed), f = last(s);
    for (const it of f.items) assert.ok(!(byName.get(it.name)?.x ?? '').includes('j'), `${it.name} is a jump`);
    const t = swap(s, legs, data, s.blocks.length - 1, 0, seed + 100);
    assert.ok(!(byName.get(last(t).items[0].name)?.x ?? '').includes('j'), 'a swap keeps it jump-free');
  }
});

test('swapping a finisher exercise keeps the finisher', () => {
  for (let seed = 1; seed <= 10; seed++) {
    const o: Options = { ...base, finisher: { focus: 'benen', minutes: 8 } };
    const s = generate(o, data, seed), bi = s.blocks.length - 1;
    const t = swap(s, o, data, bi, 0, seed + 50);
    assert.equal(last(t).finisher, 'benen');
    assert.notEqual(last(t).items[0].name, last(s).items[0].name);
    if (last(s).form === 'fortime') assert.match(last(t).items[0].dose, /^\d+/);
  }
});

test('a group can get a team target on the cardio machines', () => {
  const o: Options = { ...base, mode: 'group', people: 12, space: 'turnzaal', mats: { matten: 12, roei: 3 }, blocks: [{ form: 'circuit', goal: 'uithouding', focus: 'upper', rounds: 3, count: 0 }], finisher: { focus: 'conditie', minutes: 8 } };
  const teams = Array.from({ length: 30 }, (_, k) => last(generate(o, data, k + 1))).filter((f) => f.items[0]?.slot === 'fin:team');
  assert.ok(teams.length > 0, 'sometimes a team target');
  for (const f of teams) { assert.match(f.items[0].dose, /^\d+ cal samen$/); assert.match(f.how, /3 toestellen/); }
});

test('no finisher, no change; without fitting material, a warning instead of a block', () => {
  const s = generate(base, data, 3);
  assert.ok(!s.blocks.some((b) => b.finisher));
  const bare = generate({ ...base, mats: {}, finisher: { focus: 'grip', minutes: 6 } }, data, 3);
  if (!last(bare).finisher) assert.ok(bare.warnings.some((w) => w.startsWith('Geen finisher')));
});

test('Hyrox gets a finisher too, inside the chosen time, and it can be swapped', () => {
  const o = { ...base, mode: 'pt' as const, type: 'compromised' as const, core: 50, finisher: { focus: 'core' as const, minutes: 6 } };
  const s = generateHyrox(o, data, 4), f = last(s);
  assert.equal(f.finisher, 'core');
  const plain = generateHyrox({ ...o, finisher: undefined }, data, 4);
  assert.ok(s.blocks[0].items.length <= plain.blocks[0].items.length, 'the main part gets shorter');
  const t = swapHyrox(s, o, s.blocks.length - 1, 0, data, 9);
  assert.notEqual(last(t).items[0].name, f.items[0].name);
});

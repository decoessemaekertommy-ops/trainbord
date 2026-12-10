import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { type GenData, generate } from './generator.ts';
import { type Place, type Quick, quickOptions, quickRows } from './quick.ts';

const data: GenData = JSON.parse(readFileSync(new URL('../../../apps/web/public/generator.json', import.meta.url), 'utf8'));
const byName = new Map(data.ex.map((e) => [e.n, e]));

test('every quick workout fits its time and only uses the material of its place', () => {
  for (const place of ['home', 'home_db', 'gym', 'outside'] as Place[])
    for (const focus of ['full', 'upper', 'lower', 'core'] as Quick['focus'][])
      for (const goal of ['kracht', 'conditie'] as const)
        for (const minutes of [20, 30, 45, 60] as const) for (let seed = 1; seed <= 3; seed++) {
          const o = quickOptions({ minutes, place, focus, goal });
          const s = generate(o, data, seed);
          const label = `${place} ${focus} ${goal} ${minutes} ${seed}`;
          assert.ok(s.blocks.length >= 1 && s.blocks.every((b) => b.items.length > 0), `${label}: ${s.warnings}`);
          assert.ok(s.seconds <= (minutes + 5) * 60, `${label}: ${Math.round(s.seconds / 60)} min`);
          for (const b of s.blocks) for (const it of b.items) for (const m of it.use) assert.ok((o.mats[m] ?? 0) > 0, `${label}: ${it.name} needs ${m}`);
          const rows = quickRows(s);
          assert.ok(rows.length >= 3);
          assert.ok(rows.every((r) => r.name && Object.keys(r.target).length > 0), label);
        }
});

test('home without equipment never asks for weights', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const s = generate(quickOptions({ minutes: 30, place: 'home', focus: 'full', goal: 'kracht' }), data, seed);
    for (const b of s.blocks) for (const it of b.items) assert.ok(!(byName.get(it.name)?.m ?? []).some((m) => /db|kb|lh/.test(m)), it.name);
  }
});

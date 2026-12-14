import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { type GenData, type Options, generate } from './generator.ts';
import { generateHyrox } from './hyrox.ts';
import { holdDose, moveDose, programStretch, stretchMuscle } from './stretching.ts';

const data: GenData = JSON.parse(readFileSync(new URL('../../../apps/web/public/generator.json', import.meta.url), 'utf8'));
const base: Options = {
  mode: 'pt', people: 1, warmup: 10, core: 40, cooldown: 8, space: 'fitness', level: 'gemengd', injuries: '',
  mats: { matten: 1, db: 2, kb: 1 }, blocks: [{ form: 'klassikaal', goal: 'kracht', focus: 'lower', rounds: 3, count: 4 }],
};

test('every warm-up and cool-down step says when, for what and how much', () => {
  for (let seed = 1; seed <= 15; seed++) {
    const s = generate(base, data, seed);
    for (const st of [...s.warmup, ...s.cooldown]) {
      assert.ok(st.phase, `phase for ${st.name}`);
      if (!st.game) assert.ok(st.dose, `dose for ${st.name}`);
    }
    const holds = s.cooldown.filter((c) => c.phase === 'Static stretch');
    assert.ok(holds.length >= 4, 'an 8-minute cool-down has at least four stretches');
    assert.ok(holds.every((h) => h.muscle), `a muscle for every stretch: ${holds.filter((h) => !h.muscle).map((h) => h.name)}`);
    assert.ok(s.warmup.some((w) => w.phase === 'Dynamic mobility'), 'dynamic mobility in the warm-up');
  }
});

test('after a leg session the stretches are mostly for the legs', () => {
  let legs = 0, total = 0;
  for (let seed = 1; seed <= 20; seed++) {
    for (const h of generate(base, data, seed).cooldown.filter((c) => c.phase === 'Static stretch')) {
      total++;
      if (['Hamstrings', 'Quadriceps', 'Glutes', 'Calves', 'Inner thigh', 'Outer hip', 'Hip flexors'].includes(h.muscle ?? '')) legs++;
    }
  }
  assert.ok(legs / total >= 0.6, `${legs} of ${total} leg stretches`);
});

test('a HYROX cool-down looks after calves, legs and hips', () => {
  const o = { ...base, mats: {}, type: 'compromised' as const };
  const seen = new Set<string>();
  for (let seed = 1; seed <= 10; seed++) for (const h of generateHyrox(o, data, seed).cooldown) if (h.muscle) seen.add(h.muscle);
  for (const m of ['Calves', 'Quadriceps', 'Hamstrings']) assert.ok(seen.has(m), `${m} in ${[...seen]}`);
});

test('muscles come from the data or the name; doses read naturally', () => {
  assert.equal(stretchMuscle('Kuitstretch'), 'Calves');
  assert.equal(stretchMuscle('Heupbuigerstretch'), 'Hip flexors');
  assert.equal(stretchMuscle('Iets', ['hamstrings']), 'Hamstrings');
  assert.equal(stretchMuscle('Ademen'), null);
  assert.equal(holdDose('Quadricepsstretch per been', 45), 'Hold 20 s per side, breathe out into it');
  assert.equal(holdDose('Child pose', 45), 'Hold 30 s, then ease out');
  assert.equal(moveDose('10× voorwaarts, 10× achterwaarts', 60), '10 reps, controlled');
  assert.equal(moveDose('Rustig opbouwen', 60), '60 s, controlled and growing in range');
});

test('program workouts get stretches for the muscles their exercises load', () => {
  const legs = programStretch(['Back squat', 'Roemeense deadlift', 'Bulgarian split squat', 'Calf raise'], 'Lower body');
  assert.deepEqual(legs.after.slice(0, 3).map((s) => s.muscle), ['Quadriceps', 'Glutes', 'Hamstrings']);
  assert.ok(legs.after.length <= 6 && legs.after.every((s) => s.dose && s.phase === 'After the training'));
  assert.equal(legs.before[0].muscle, 'Hips and legs');
  const upper = programStretch(['Bench press', 'Pull-ups', 'Overhead press']);
  assert.ok(upper.after.some((s) => s.muscle === 'Chest') && upper.after.some((s) => s.muscle === 'Back and lats'));
  const run = programStretch(['Duurloop 8 km']);
  assert.ok(['Calves', 'Hip flexors'].every((m) => run.after.some((s) => s.muscle === m)));
  assert.equal(programStretch(['Iets onbekends']).after.length, 6);   // unknown: a whole-body set
});

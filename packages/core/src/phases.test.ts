import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PHASES, phaseBlocks, phaseLine } from './phases.ts';

test('the course parameters per phase', () => {
  assert.deepEqual(PHASES[1].reps, [12, 20]);
  assert.equal(PHASES[1].tempo, '4/2/1');
  assert.deepEqual(PHASES[3].reps, [6, 12]);
  assert.deepEqual(PHASES[4].rest, [180, 300]);
});

test('weeks with the same phase become one block', () => {
  const w = [1, 2, 3, 4].map((week) => ({ week, phase: 1 })).concat([5, 6, 7, 8].map((week) => ({ week, phase: 2 })), [{ week: 9, phase: 3 }]);
  assert.deepEqual(phaseBlocks(w), [{ phase: 1, from: 1, to: 4 }, { phase: 2, from: 5, to: 8 }, { phase: 3, from: 9, to: 9 }]);
  assert.deepEqual(phaseBlocks([{ week: 1, phase: null }]), []);
});

test('a phase as one line', () => {
  assert.equal(phaseLine(1), '12–20 reps · 1–3 sets · tempo 4/2/1 · 50–70% · rest up to 90 s');
  assert.equal(phaseLine(4), '1–5 reps · 4–6 sets · tempo X/X/X · 85–100% · rest 3–5 min');
});

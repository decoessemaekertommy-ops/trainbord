import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Options, timeline } from './generator.ts';
import { type Own, newBlock, ownSession, ownTotal } from './own.ts';

const own: Own = { type: 'pt', title: 'Test', wu: 5, cd: 5, blocks: [
  { ...newBlock('sets'), items: [{ n: 'Goblet squat', reps: '10' }, { n: 'Push-ups', reps: 'max' }] },
  { ...newBlock('circuit'), items: [{ n: 'Burpees' }, { n: 'Plank' }, { n: 'Kettlebell swings', reps: '15' }] },
  { ...newBlock('stations'), r: 4, items: [{ n: 'Wall balls' }, { n: 'Roeien' }] },
  { ...newBlock('duo'), r: 2, items: [{ n: 'Squats' }, { n: 'Wall sit' }] },
  { ...newBlock('circuit'), items: [] },   // empty blocks do not count
] };

test('the timer runs exactly the time the builder shows', () => {
  const s = ownSession(own, 1);
  assert.equal(s.blocks.length, 4);
  assert.equal(s.seconds, ownTotal(own));
  assert.equal(timeline(s, { people: 1 } as Options).reduce((a, x) => a + (x.seconds ?? 0), 0), s.seconds);
});

test('sets: every set of one exercise before the next; stations: everyone together', () => {
  const t = timeline(ownSession(own, 1), { people: 1 } as Options).filter((x) => !x.rest);
  const sets = t.filter((x) => /^Set /.test(x.detail));
  assert.deepEqual(sets.map((x) => x.name), ['Goblet squat', 'Goblet squat', 'Goblet squat', 'Push-ups', 'Push-ups', 'Push-ups']);
  assert.equal(t.filter((x) => x.name === 'Werken aan je station').length, 4);
  assert.match(ownSession(own, 1).blocks[0].items[0].dose, /^3 × 10$/);
});

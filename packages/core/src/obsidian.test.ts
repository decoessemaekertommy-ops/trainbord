import assert from 'node:assert/strict';
import { test } from 'node:test';
import { athleteMd, frontmatter, noteName, obsidianUrl, programMd, targetText, workoutMd } from './obsidian.ts';

test('front matter skips empty values and quotes when needed', () => {
  assert.equal(frontmatter({ title: 'Kracht A', date: '2026-12-01', empty: '', tags: ['a', 'b'] }), '---\ntitle: Kracht A\ndate: "2026-12-01"\ntags:\n  - a\n  - b\n---\n');
  assert.match(frontmatter({ title: 'Week 1: rustig' }), /title: "Week 1: rustig"/);
});

test('target text', () => {
  assert.equal(targetText({ sets: 3, reps_min: 8, reps_max: 10, load_kg: 60, rpe: 7, rest_s: 90 }), '3 × 8–10 · 60 kg · RPE 7 · rest 1:30');
});

test('workout note shows logged sets', () => {
  const md = workoutMd({ title: 'Kracht A', kind: 'strength', date: '2026-12-01T18:00:00Z', status: 'Done', athlete: 'Sara P',
    exercises: [{ name: 'Back squat', target: { sets: 3, reps_min: 5 }, sets: [{ reps: 5, load_kg: 60, duration_s: null, distance_m: null, completed: true }, { reps: 5, load_kg: 62.5, duration_s: null, distance_m: null, completed: true }] },
      { name: 'Plank', target: { duration_s: 45 }, skipped: true }] });
  assert.match(md, /# Kracht A/);
  assert.match(md, /1\. \*\*Back squat\*\* — 3 × 5\n   - Logged: 60 kg × 5 reps, 62,5 kg × 5 reps/);
  assert.match(md, /2\. \*\*Plank\*\* — 45 s \*\(skipped\)\*/);
});

test('program note groups per week', () => {
  const md = programMd({ title: 'Full body 2×', weeks: 2, perWeek: 2, workouts: [
    { week: 2, day: 1, title: 'A', kind: 'strength', items: [] }, { week: 1, day: 4, title: 'B', kind: 'strength', minutes: 50, items: [{ name: 'Row', target: { sets: 3, reps_min: 10 } }] }] });
  assert.ok(md.indexOf('## Week 1') < md.indexOf('## Week 2'));
  assert.match(md, /### Donderdag · B \(50 min\)\n\n1\. \*\*Row\*\* — 3 × 10/);
});

test('athlete note has every section', () => {
  const md = athleteMd({ name: 'Sara P', programs: [], upcoming: [], recent: [], records: [{ exercise: 'Back squat', value: '80 kg e1RM', date: '2026-11-30' }] });
  for (const h of ['## Programs', '## Coming up', '## Recent sessions', '## Strength records']) assert.ok(md.includes(h), h);
});

test('note names and links', () => {
  assert.equal(noteName('Push / pull: legs?'), 'Push - pull- legs-');
  const u = obsidianUrl('Trainbord/Workouts/Kracht A', '# Hi', { vault: 'Mijn vault' });
  assert.equal(u, 'obsidian://new?vault=Mijn%20vault&file=Trainbord%2FWorkouts%2FKracht%20A&content=%23%20Hi&overwrite=true');
  assert.match(obsidianUrl('x', 'y', { viaClipboard: true }), /clipboard=true/);
});

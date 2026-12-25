import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clock, prescription, sections } from './workout.ts';

const txt = (t: Parameters<typeof prescription>[0]) => prescription(t).map((p) => `${p.value} ${p.label}`);

test('strength targets read as sets × reps with load, %1RM, RPE and rest', () => {
  assert.deepEqual(txt({ sets: 4, reps_min: 8, reps_max: 8, load_pct_1rm: 65, rpe: 7, rest_s: 120 }),
    ['4 × 8 sets × reps', '65% of 1RM', 'RPE 7 effort', '2:00 rest']);
  assert.deepEqual(txt({ sets: 3, reps_min: 8, reps_max: 12, load_kg: 22.5, rest_s: 90 }), ['3 × 8–12 sets × reps', '22.5 kg load', '1:30 rest']);
  assert.deepEqual(txt({ reps_min: 100, reps_max: 100 }), ['100 reps']);
  assert.deepEqual(txt({ sets: 4 }), ['4 sets']);
});

test('time and distance targets', () => {
  assert.deepEqual(txt({ sets: 3, duration_s: 40, rest_s: 45 }), ['3 × 40 s sets × time', '0:45 rest']);
  assert.deepEqual(txt({ duration_s: 600 }), ['10 min time']);
  assert.deepEqual(txt({ duration_s: 1345 }), ['22:25 time']);
  assert.deepEqual(txt({ distance_m: 8000 }), ['8 km distance']);
  assert.deepEqual(txt({ sets: 6, distance_m: 2400, rest_s: 90 }), ['6 × 400 m reps × distance', '1:30 rest']);
  assert.deepEqual(txt({ distance_m: 21100, pace_s_per_km: 330 }), ['21.1 km distance', '5:30 /km pace']);
  assert.deepEqual(txt({}), []);
});

test('clock formats seconds', () => {
  assert.equal(clock(45), '0:45');
  assert.equal(clock(150), '2:30');
  assert.equal(clock(3725), '1:02:05');
});

test('exercises are split into warm-up, main part and cool-down by name', () => {
  const ex = ['Opwarming 10 min', 'Back squat', 'Inlopen 10 min', 'Wall balls', 'Uitlopen 10 min', 'Lichte cooldown 10 min'].map((n, i) => ({ exercise_name: n, position: i }));
  const s = sections(ex);
  assert.deepEqual(s.map((x) => [x.key, x.items.map((i) => i.exercise_name)]), [
    ['warmup', ['Opwarming 10 min', 'Inlopen 10 min']], ['main', ['Back squat', 'Wall balls']], ['cooldown', ['Uitlopen 10 min', 'Lichte cooldown 10 min']],
  ]);
  assert.deepEqual(sections([{ exercise_name: 'Plank', position: 0 }]).map((x) => x.key), ['main']);
});

test('a tempo is shown with the target', () => {
  assert.deepEqual(txt({ sets: 2, reps_min: 12, reps_max: 20, tempo: '4/2/1', rest_s: 60 }), ['2 × 12–20 sets × reps', '4/2/1 tempo', '1:00 rest']);
});

test('bodyweight, cardio and typed times', async () => {
  const { isBodyweight, isCardio, parseClock } = await import('./workout.ts');
  for (const n of ['Push-ups', 'Pull-ups', 'Dead bug', 'Box jumps', 'Bird dog', 'Nordic hamstring curls', 'Glute bridge op één been', 'Triceps dips']) assert.ok(isBodyweight(n), n);
  for (const n of ['Back squat', 'Pull-ups met gewicht', 'Dead bug met gewicht', 'Pull-ups of lat pulldown', 'Cable crunch', 'Glute bridge met dumbbell', 'Walking lunges', 'Hip thrust', 'Step-ups', 'Jump squats met lichte dumbbells', 'Superset: push-ups + inverted rows']) assert.ok(!isBodyweight(n), n);
  assert.ok(isCardio('1 km lopen', { distance_m: 1000 })); assert.ok(isCardio('29 min tempo', { duration_s: 1740 })); assert.ok(isCardio('4× 100 m borstcrawl', { distance_m: 400 }));
  for (const [n, t] of [['Opwarming 10 min', { duration_s: 600 }], ['EMOM 20 min: roeien', { duration_s: 1200 }], ['Sprint 40 m', { distance_m: 40 }], ['Savasana 3 min', { duration_s: 180 }]] as const) assert.ok(!isCardio(n, t), n);
  assert.equal(parseClock('27:30'), 1650); assert.equal(parseClock('1:05:10'), 3910); assert.equal(parseClock('27'), 1620);
  for (const x of ['', 'abc', '27:75', '0', '1:2:3:4']) assert.equal(parseClock(x), null);
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HOME_WORKOUTS } from './home-workouts.ts';
import { prescription } from './workout.ts';

test('every home workout is complete and readable', () => {
  const ids = new Set<string>();
  for (const w of HOME_WORKOUTS) {
    assert.ok(!ids.has(w.id), `duplicate id ${w.id}`); ids.add(w.id);
    assert.ok(w.exercises.length >= 4, `${w.id} has too few exercises`);
    assert.ok(w.minutes >= 10 && w.minutes <= 45, `${w.id} minutes`);
    for (const e of w.exercises) {
      assert.ok(prescription(e.target).length > 0, `${w.id}: "${e.name}" has no readable target`);
      const t = e.target;
      if (t.reps_min != null) assert.ok(t.reps_max == null || t.reps_max >= t.reps_min, `${e.name} reps range`);
    }
  }
});

test('the time the exercises take fits the minutes on the card', () => {
  for (const w of HOME_WORKOUTS) {
    let s = 0;
    for (const e of w.exercises) {
      const t = e.target, sets = t.sets ?? 1;
      s += t.duration_s ? sets * t.duration_s : sets * ((t.reps_max ?? t.reps_min ?? 10) * 3);
      s += (sets - 1) * (t.rest_s ?? 0);
    }
    const min = s / 60;
    assert.ok(min <= w.minutes * 1.25 && min >= w.minutes * 0.4, `${w.id}: about ${Math.round(min)} min of work for a ${w.minutes} min card`);
  }
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { exerciseKey, sameExercise } from './exercise-key.ts';

test('names of the same lift share a key', () => {
  for (const g of [
    ['Back squat', 'Squat', 'Barbell back squat', 'Squats', 'Back Squat (barbell)', 'Squat met de stang'],
    ['Bench press', 'Bankdrukken', 'Barbell bench press', 'Bench Press 4× 5'],
    ['Romanian deadlift', 'Roemeense deadlift', 'RDL', 'Barbell RDL'],
    ['Overhead press', 'Military press', 'OHP'],
    ['Pull-ups', 'Pull-up', 'Optrekken', 'Pullups'],
    ['Hip thrust', 'Barbell hip thrust', 'Hip thrusts'],
    ['Push-ups', 'Opdrukken', 'Push-up'],
  ]) for (const n of g) assert.equal(exerciseKey(n), exerciseKey(g[0]), `${n} = ${g[0]}`);
});

test('different lifts stay apart', () => {
  const pairs = [['Back squat', 'Front squat'], ['Back squat', 'Goblet squat'], ['Bench press', 'Dumbbell bench press'], ['Bench press', 'Incline bench press'],
    ['Deadlift', 'Romanian deadlift'], ['Pull-ups', 'Chin-ups'], ['Lunges', 'Walking lunges'], ['Biceps curl', 'Hammer curl'], ['Triceps dips', 'Dips']];
  for (const [a, b] of pairs) assert.notEqual(exerciseKey(a), exerciseKey(b), `${a} ≠ ${b}`);
});

test('linked to the same library exercise counts as the same', () => {
  assert.ok(sameExercise({ name: 'Squat met langhalter', id: 'x' }, { name: 'Kniebuiging zwaar', id: 'x' }));
  assert.ok(!sameExercise({ name: 'Front squat', id: 'x' }, { name: 'Back squat', id: 'y' }));
});

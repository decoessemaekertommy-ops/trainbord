import test from 'node:test';
import assert from 'node:assert/strict';
import { bodySum, foodFact, ownNumbers } from './bella-facts.ts';
import { bella } from './bella-coach.ts';

test('what is in a food, in three languages', () => {
  assert.match(foodFact('hoeveel calorieën zitten er in een banaan', 'nl')![0], /^Banaan, een banaan \(120 g\): ongeveer 110 kcal/);
  assert.match(foodFact('how much protein is in chicken', 'en')![0], /46 g protein/);
  assert.match(foodFact('combien de calories dans le pain', 'fr')![0], /^Pain.*84 kcal/);
  assert.match(foodFact('hoeveel eiwit zit er in 200 gram kwark', 'nl')![0], /200 gram kwark: ongeveer 17 g eiwit/);
  assert.match(foodFact('hoeveel calorieën in 3 eieren', 'nl')![0], /3 × een gekookt ei \(165 g\): ongeveer 211 kcal/);
  for (const q of ['hoeveel eiwit per dag', 'banaan', 'hoeveel calorieën heb ik nodig', 'pain in my shoulder after eating fat', 'hoeveel calorieën heb ik vandaag gegeten']) assert.equal(foodFact(q, 'nl'), null, q);
});

test('BMI, burning and losing weight, with care', () => {
  assert.match(bodySum('bmi 75 kg 178 cm', 'nl')![0], /23,7/);
  assert.match(bodySum('bmi 50 kg 1,80 m', 'nl')![1], /huisarts/);
  assert.match(bodySum('bmi 50 kg 170 cm', 'nl', { sex: null, kg: null, age: 15 })![0], /groeit/);
  assert.match(bodySum('hoeveel calorieën verbrand ik met 10 km lopen 70 kg', 'nl')![0], /700 kcal/);
  assert.match(bodySum('burn per day man 80 kg 180 cm 30 years', 'en')![0], /1,?780/);
  assert.match(bodySum('ik wil 5 kg afvallen hoe lang duurt dat', 'nl', { sex: null, kg: 80, age: 30 })![0], /6 tot 13 weken/);
  // no weeks for a minor, for a light person or for a quarter of somebody's weight
  for (const me of [{ sex: null, kg: 70, age: 15 }, { sex: null, kg: 55, age: 25 }]) assert.equal(bodySum('ik wil 5 kg afvallen', 'nl', me), null);
  assert.equal(bodySum('ik wil 30 kg afvallen', 'nl', { sex: null, kg: 100, age: 30 }), null);
});

test('questions about somebody\'s own trainings', () => {
  for (const [q, what, period] of [['hoe vaak heb ik deze maand getraind', 'count', 'month'], ['how often did i train this month', 'count', 'month'], ['combien de fois je me suis entraîné ce mois', 'count', 'month'],
    ['hoeveel kilometer heb ik deze week gelopen', 'km', 'week'], ['wat was mijn laatste training', 'last', 'week'], ['hoeveel weken op rij', 'streak', 'week'], ['wat weeg ik', 'weight', 'week'], ['mijn records', 'records', 'week'],
    ['hoeveel calorieën mag ik vandaag nog eten', 'food', 'week']] as const) assert.deepEqual(ownNumbers(q), { what, period }, q);
  for (const q of ['hoe vaak moet ik trainen per week', 'hoeveel kilometer moet ik lopen', 'wat is een goed gewicht', 'wat moet ik vandaag doen', 'hoeveel eiwit per dag', 'mijn training staat nog open', 'wat is mijn record bij squat', 'ik heb een week niet getraind'])
    assert.equal(ownNumbers(q), null, q);
});

test('a coach gets no own numbers, danger still goes first and a complaint gets no exercise', () => {
  assert.notEqual((bella('wat was mijn laatste training', 'nl', 'c', null) as { id?: string }).id, 'mine');
  assert.equal(bella('ik heb pijn op de borst, hoeveel calorieën verbrand ik met lopen', 'nl', 's', null).kind, 'urgent');
  const r = bella('ik heb rugpijn bij deadlift', 'nl', 's', null); assert.ok(r.kind === 'answer' && r.answer.id === 'painalone');
  for (const q of ['pijn in mijn schouder bij bench press', 'mijn enkel is geblesseerd', 'ik heb pijn in mijn elleboog bij curls', 'pain in my shoulder in push-ups']) { const x = bella(q, 'nl', 's', null); assert.ok(x.kind === 'answer' && x.answer.id === 'painalone', q); }
  const w = bella('polsen doen pijn bij push-ups', 'nl', 's', null); assert.ok(w.kind === 'answer' && w.answer.id === 'wrists');
});

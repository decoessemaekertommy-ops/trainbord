import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ageOn, bloodPressure, bmi, restingAverage, restingRead, skinfoldFat, waistRisk, whr } from './body-health.ts';

test('BMI and its band', () => {
  assert.deepEqual([bmi(80, 180)!.value, bmi(80, 180)!.label], [24.7, 'Normal weight']);
  assert.equal(bmi(95, 180)!.label, 'Overweight');
  assert.equal(bmi(80, null), null);
});

test('waist risk per sex, and a doctor only above the much-higher limit', () => {
  assert.equal(waistRisk(90, 'male')!.flag, 'ok');
  assert.equal(waistRisk(96, 'male')!.flag, 'watch');
  assert.equal(waistRisk(90, 'female')!.flag, 'doctor');
  assert.equal(waistRisk(90, null), null);
});

test('waist-to-hip ratio', () => {
  assert.equal(whr(90, 100, 'male')!.value, 0.9);
  assert.equal(whr(90, 100, 'male')!.flag, 'watch');
  assert.equal(whr(70, 100, 'female')!.flag, 'ok');
});

test('blood pressure bands follow the Belgian reference values', () => {
  assert.equal(bloodPressure(115, 75)!.label, 'Optimal');
  assert.equal(bloodPressure(125, 82)!.label, 'Normal');
  assert.equal(bloodPressure(135, 80)!.label, 'High normal');
  assert.equal(bloodPressure(145, 85)!.label, 'Mild hypertension');
  assert.equal(bloodPressure(145, 85)!.flag, 'doctor');
  assert.equal(bloodPressure(120, 105)!.label, 'Moderate hypertension');
  assert.equal(bloodPressure(190, 80)!.label, 'Severe hypertension');
});

test('resting heart rate: a week average needs three mornings', () => {
  const r = [{ on: '2026-12-10', bpm: 60 }, { on: '2026-12-12', bpm: 64 }];
  assert.equal(restingAverage(r, '2026-12-14'), null);
  assert.deepEqual(restingAverage([...r, { on: '2026-12-14', bpm: 62 }, { on: '2026-12-01', bpm: 90 }], '2026-12-14'), { avg: 62, n: 3 });
  assert.equal(restingRead(105)!.flag, 'doctor');
});

test('skinfold fat with Durnin & Womersley and Siri', () => {
  const f = { sf_biceps_mm: 5, sf_triceps_mm: 10, sf_subscap_mm: 12, sf_suprailiac_mm: 13 };
  const m = skinfoldFat(f, 25, 'male')!;
  assert.equal(m.sum, 40);
  // density 1.1631 − 0.0632·log10(40) = 1.06185 → 495/1.06185 − 450 = 16.2
  assert.equal(m.pct, 16.2);
  assert.equal(skinfoldFat(f, 25, null)!.pct, null);
  assert.equal(skinfoldFat({ sf_biceps_mm: 5 }, 25, 'male'), null);
});

test('age on a day', () => {
  assert.equal(ageOn('2000-12-20', '2026-12-16'), 25);
  assert.equal(ageOn('2000-12-16', '2026-12-16'), 26);
  assert.equal(ageOn(null, '2026-12-16'), null);
});

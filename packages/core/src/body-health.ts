// General health parameters and body composition from the screening: resting heart rate, blood pressure, BMI, waist,
// waist-to-hip ratio and the 4-site skinfold. Each comes with the reference values of the course text, worded as a
// reference and a reason to check, never as a diagnosis. A coach does not diagnose: a high blood pressure or a waist
// with a much higher risk is a reason to send the client to their doctor, nothing more.

export type Sex = 'male' | 'female' | string | null | undefined;
export type Read = { value: number; label: string; note?: string; flag?: 'ok' | 'watch' | 'doctor' };
const nl = (n: number, d = 1) => String(Math.round(n * 10 ** d) / 10 ** d).replace('.', ',');

/** The four skinfolds of Durnin & Womersley, on the same side of the upper body, in mm. */
export const SKINFOLDS = [
  { key: 'sf_biceps_mm', label: 'Biceps', hint: 'Front of the upper arm, arm hanging, palm forward. Calliper across the fold.' },
  { key: 'sf_triceps_mm', label: 'Triceps', hint: 'Back of the upper arm, arm hanging, forearm neutral. Calliper across the fold.' },
  { key: 'sf_subscap_mm', label: 'Subscapular', hint: '2 cm below the lower tip of the shoulder blade, at 45°, arms relaxed.' },
  { key: 'sf_suprailiac_mm', label: 'Suprailiac', hint: 'About 2 cm above the hip bone crest, arm slightly back.' },
] as const;
export type SkinfoldKey = (typeof SKINFOLDS)[number]['key'];
export const SKINFOLD_RANGE: [number, number] = [2, 80];
export const RHR_RANGE: [number, number] = [30, 130];
export const SYS_RANGE: [number, number] = [70, 250];
export const DIA_RANGE: [number, number] = [40, 150];

/** Age in whole years on a day. */
export function ageOn(birth: string | null | undefined, day: string): number | null {
  if (!birth) return null;
  const b = new Date(`${birth}T12:00`), d = new Date(`${day}T12:00`);
  let a = d.getFullYear() - b.getFullYear();
  if (d.getMonth() < b.getMonth() || (d.getMonth() === b.getMonth() && d.getDate() < b.getDate())) a--;
  return a >= 0 && a < 130 ? a : null;
}

/** BMI = kg / m². The same formula for everyone; it says nothing about muscle or where fat sits. */
export function bmi(weightKg: number | null, heightCm: number | null): Read | null {
  if (!weightKg || !heightCm || heightCm < 100) return null;
  const v = weightKg / (heightCm / 100) ** 2;
  const label = v < 18.5 ? 'Underweight' : v < 25 ? 'Normal weight' : v < 30 ? 'Overweight' : 'Obesity';
  return { value: Math.round(v * 10) / 10, label, note: 'BMI does not see muscle mass or body type: read it with the waist and the skinfolds.', flag: v >= 18.5 && v < 25 ? 'ok' : 'watch' };
}

/** Waist (WHO): above 94 cm (men) / 80 cm (women) a higher risk, above 102 / 88 cm a much higher risk. */
export function waistRisk(cm: number | null, sex: Sex): Read | null {
  if (!cm || (sex !== 'male' && sex !== 'female')) return null;
  const [hi, vhi] = sex === 'male' ? [94, 102] : [80, 88];
  if (cm > vhi) return { value: cm, label: 'Much higher risk', note: 'A waist this size goes with a much higher risk of metabolic problems. Advise them to talk to their doctor.', flag: 'doctor' };
  if (cm > hi) return { value: cm, label: 'Higher risk', flag: 'watch' };
  return { value: cm, label: 'No raised risk', flag: 'ok' };
}

/** Waist-to-hip ratio; from 0,90 (men) or 0,85 (women) the fat sits more on the belly (WHO). */
export function whr(waist: number | null, hips: number | null, sex: Sex): Read | null {
  if (!waist || !hips) return null;
  const v = Math.round((waist / hips) * 100) / 100;
  if (sex !== 'male' && sex !== 'female') return { value: v, label: 'Ratio' };
  const limit = sex === 'male' ? 0.9 : 0.85;
  return v >= limit
    ? { value: v, label: 'Fat more on the belly (apple shape)', note: `From ${nl(limit, 2)} the health risk goes up.`, flag: 'watch' }
    : { value: v, label: 'Below the risk limit', flag: 'ok' };
}

/** Blood pressure at rest, with the Belgian reference values. One reading is a moment; measure several times. */
export function bloodPressure(sys: number | null, dia: number | null): Read | null {
  if (!sys || !dia) return null;
  const at = (s: number, d: number) => sys >= s || dia >= d;
  const label = at(180, 110) ? 'Severe hypertension' : at(160, 100) ? 'Moderate hypertension' : at(140, 90) ? 'Mild hypertension'
    : at(130, 85) ? 'High normal' : at(120, 80) ? 'Normal' : 'Optimal';
  const doctor = at(140, 90);
  return {
    value: sys, label,
    note: doctor ? 'A reading this high is a reason to see their doctor before training harder. One reading is only a moment: measure again on other days.' : 'One reading is only a moment: measure on several days for a real average.',
    flag: doctor ? 'doctor' : at(130, 85) ? 'watch' : 'ok',
  };
}

/** Resting heart rate: the average of the morning readings of the last 7 days (at least 3), to rule out one bad night. */
export function restingAverage(readings: { on: string; bpm: number }[], today: string): { avg: number; n: number } | null {
  const from = new Date(`${today}T12:00`); from.setDate(from.getDate() - 6);
  const lo = from.toISOString().slice(0, 10);
  const week = readings.filter((r) => r.on >= lo && r.on <= today && r.bpm > 0);
  if (week.length < 3) return null;
  return { avg: Math.round(week.reduce((a, r) => a + r.bpm, 0) / week.length), n: week.length };
}

export function restingRead(bpm: number | null): Read | null {
  if (!bpm) return null;
  if (bpm > 100) return { value: bpm, label: 'Above the normal range (60–100)', note: 'A resting heart rate above 100 is a reason to check with their doctor.', flag: 'doctor' };
  if (bpm < 60) return { value: bpm, label: 'Below 60', note: 'Common in people who train a lot.', flag: 'ok' };
  return { value: bpm, label: 'Normal range (60–100)', flag: 'ok' };
}

// Durnin & Womersley (1974): body density = c − m · log10(sum of 4 skinfolds), by sex and age; fat % with Siri.
const DW: Record<'male' | 'female', [number, number, number][]> = {
  // [from age, c, m]
  male: [[17, 1.162, 0.063], [20, 1.1631, 0.0632], [30, 1.1422, 0.0544], [40, 1.162, 0.07], [50, 1.1715, 0.0779]],
  female: [[17, 1.1549, 0.0678], [20, 1.1599, 0.0717], [30, 1.1423, 0.0632], [40, 1.1333, 0.0612], [50, 1.1339, 0.0645]],
};
export function skinfoldFat(folds: Partial<Record<SkinfoldKey, number>>, age: number | null, sex: Sex): { sum: number; pct: number | null } | null {
  const vals = SKINFOLDS.map((s) => folds[s.key]);
  if (vals.some((v) => v == null || !(v > 0))) return null;
  const sum = Math.round((vals as number[]).reduce((a, b) => a + b, 0) * 10) / 10;
  if ((sex !== 'male' && sex !== 'female') || age == null || age < 17) return { sum, pct: null };
  const row = [...DW[sex]].reverse().find(([from]) => age >= from)!;
  const density = row[1] - row[2] * Math.log10(sum);
  const pct = 495 / density - 450;
  return { sum, pct: Math.round(pct * 10) / 10 };
}

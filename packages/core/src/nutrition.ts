// Nutrition maths. Missing values stay null: nothing is ever invented.

export type Basis = 'g' | 'ml';
export type InputUnit = 'g' | 'kg' | 'ml' | 'l';
export const NUTRIENTS = ['kcal', 'protein_g', 'carbs_g', 'fat_g', 'sat_fat_g', 'sugars_g', 'fiber_g', 'salt_g'] as const;
export type Nutrient = (typeof NUTRIENTS)[number];
export type Values = Record<Nutrient, number | null>;

/** Units a person may enter for a food: mass for solids, volume for liquids (no density guessing). */
export const unitsFor = (basis: Basis): InputUnit[] => (basis === 'g' ? ['g', 'kg'] : ['ml', 'l']);

/** Converts an entered amount to the food's basis (g or ml); null when the unit does not fit the food. */
export function toBasis(amount: number, unit: InputUnit, basis: Basis): number | null {
  if (!(amount > 0) || !unitsFor(basis).includes(unit)) return null;
  return unit === 'kg' || unit === 'l' ? amount * 1000 : amount;
}

/** (value per 100 / 100) × amount, rounded like the database (2 decimals, salt 3). */
export function scale(per100: number | null | undefined, amount: number, decimals = 2): number | null {
  if (per100 == null) return null;
  const f = 10 ** decimals;
  return Math.round((per100 / 100) * amount * f) / f;
}

export function scaleAll(per100: Partial<Values>, amount: number): Values {
  return Object.fromEntries(NUTRIENTS.map((n) => [n, scale(per100[n], amount, n === 'salt_g' ? 3 : 2)])) as Values;
}

/** Sum of known values; `missing` counts the rows that had no value, so totals can say they are incomplete. */
export function total(rows: Partial<Values>[], n: Nutrient): { value: number; missing: number } {
  let value = 0, missing = 0;
  for (const r of rows) { const v = r[n]; if (v == null) missing++; else value += Number(v); }
  return { value: Math.round(value * 100) / 100, missing };
}

export type Sex = 'male' | 'female';
export type Activity = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
export type Aim = 'lose' | 'maintain' | 'gain';
export const ACTIVITY: Record<Activity, number> = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725, very_active: 1.9 };

/** Resting energy (Mifflin-St Jeor), kcal per day. */
export function bmr(sex: Sex, kg: number, cm: number, age: number): number {
  return Math.round(10 * kg + 6.25 * cm - 5 * age + (sex === 'male' ? 5 : -161));
}

/**
 * An estimate of daily needs, not medical advice: Mifflin-St Jeor × activity factor, −500 kcal to lose,
 * +300 to gain; protein 1.8 g/kg, fat 25 % of energy, carbohydrates the rest; water 35 ml/kg.
 */
export function recommend(p: { sex: Sex; kg: number; cm: number; age: number; activity: Activity; aim: Aim }) {
  const maintain = Math.round(bmr(p.sex, p.kg, p.cm, p.age) * ACTIVITY[p.activity]);
  const kcal = Math.max(1200, maintain + (p.aim === 'lose' ? -500 : p.aim === 'gain' ? 300 : 0));
  const protein_g = Math.round(1.8 * p.kg);
  const fat_g = Math.round((kcal * 0.25) / 9);
  const carbs_g = Math.max(0, Math.round((kcal - protein_g * 4 - fat_g * 9) / 4));
  return { maintain, kcal, protein_g, carbs_g, fat_g, water_ml: Math.round((35 * p.kg) / 50) * 50 };
}

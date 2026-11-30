// Training maths shared by web and mobile. Same formulas as the database (workout_sets.e1rm_kg, run_metrics pace).

/** Estimated 1RM (Epley), only for 1–15 reps, like the database column. */
export function e1rm(kg: number, reps: number): number | null {
  if (!(kg > 0) || reps < 1 || reps > 15) return null;
  return reps === 1 ? kg : Math.round(kg * (1 + reps / 30) * 100) / 100;
}

/** 1499.4 → "24:59", 3725 → "1:02:05" */
export function duration(seconds: number): string {
  const s = Math.round(seconds);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  const mm = h ? String(m).padStart(2, '0') : String(m);
  return (h ? h + ':' : '') + mm + ':' + String(r).padStart(2, '0');
}

/** Pace in seconds per km → "4:59 /km"; null for missing or very short runs. */
export function pace(distanceM: number, movingS: number): string | null {
  if (!(distanceM >= 10) || !(movingS > 0)) return null;
  return duration(movingS / (distanceM / 1000)) + ' /km';
}

/** Weight with up to two decimals, comma or point by locale: 93.5 → "93.5" / "93,5" */
export function kg(n: number | null | undefined, locale = 'en'): string {
  return n == null ? '–' : new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(n);
}

/** Monday of the week that contains d, as local YYYY-MM-DD (check-ins are per ISO week). */
export function weekStart(d: Date): string {
  const m = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
  return `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}-${String(m.getDate()).padStart(2, '0')}`;
}

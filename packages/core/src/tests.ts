// Fitness tests: what they measure, in which unit, and whether lower or higher is better.
// A test exercise in a program ("Test: sprint 10 m") is recognised by its name, so the athlete fills in the result right there.

export type Unit = 'time' | 's' | 'cm' | 'm' | 'reps';
export type TestDef = { k: string; label: string; unit: Unit; lower: boolean; match?: RegExp; hint: string };

export const TESTS: TestDef[] = [
  { k: 'sprint_10m', label: 'Sprint 10 m', unit: 's', lower: true, match: /^test: sprint 10 m/i, hint: 'Best time in seconds, e.g. 2,05' },
  { k: 'sprint_30m', label: 'Sprint 30 m', unit: 's', lower: true, match: /^test: sprint 30 m/i, hint: 'Best time in seconds, e.g. 4,6' },
  { k: 'long_jump', label: 'Standing long jump', unit: 'cm', lower: false, match: /verspringen uit stand/i, hint: 'Best jump in cm' },
  { k: 'vertical_jump', label: 'Vertical jump', unit: 'cm', lower: false, match: /verticale sprong/i, hint: 'Height above your reach, in cm' },
  { k: 'approach_jump', label: 'Approach jump', unit: 'cm', lower: false, match: /aanloopsprong/i, hint: 'Height above your reach, in cm' },
  { k: 'shuttle_5105', label: '5-10-5 shuttle', unit: 's', lower: true, match: /5-10-5/i, hint: 'Best time in seconds' },
  { k: 't_test', label: 'T-test', unit: 's', lower: true, match: /^test: t-test/i, hint: 'Best time in seconds' },
  { k: 'hyrox_half_1', label: 'Half Hyrox, stations 1-4', unit: 'time', lower: true, match: /4× 1 km lopen \+ station 1 tot 4/i, hint: 'Total time, e.g. 32:15' },
  { k: 'hyrox_half_2', label: 'Half Hyrox, stations 5-8', unit: 'time', lower: true, match: /4× 1 km lopen \+ station 5 tot 8/i, hint: 'Total time, e.g. 35:40' },
  { k: 'hyrox_full', label: 'Hyrox simulation', unit: 'time', lower: true, match: /8× 1 km lopen \+ alle 8 stations/i, hint: 'Total time, e.g. 1:12:30' },
  { k: 'run_5k', label: '5 km run', unit: 'time', lower: true, hint: 'Time, e.g. 27:30' },
  { k: 'run_10k', label: '10 km run', unit: 'time', lower: true, hint: 'Time, e.g. 55:10' },
  { k: 'cooper', label: 'Cooper test (12 min)', unit: 'm', lower: false, hint: 'Metres in 12 minutes' },
  { k: 'push_ups', label: 'Push-ups (max)', unit: 'reps', lower: false, hint: 'Good reps in one go' },
  { k: 'plank', label: 'Plank (max)', unit: 'time', lower: false, hint: 'Time held, e.g. 1:45' },
];
export const testByKey = (k: string) => TESTS.find((t) => t.k === k) ?? null;
/** The test a program exercise measures, if it is one. */
export const testFor = (exercise: string) => TESTS.find((t) => t.match?.test(exercise)) ?? null;

/** "1:12:30", "32:15", "45" (seconds) or "2,05" → a number in the test's unit; null when it is not a sensible value. */
export function parseResult(t: TestDef, text: string): number | null {
  const s = text.trim().replace(',', '.');
  if (!s) return null;
  let v: number;
  if (t.unit === 'time' && s.includes(':')) {
    const parts = s.split(':').map(Number);
    if (parts.some((x) => !Number.isFinite(x) || x < 0) || parts.length > 3 || parts.slice(1).some((x) => x >= 60)) return null;
    v = parts.reduce((a, x) => a * 60 + x, 0);
  } else v = Number(s);
  if (!Number.isFinite(v) || v <= 0 || v >= 100000) return null;
  return Math.round(v * 100) / 100;
}

const comma = (n: number, d = 2) => String(Math.round(n * 10 ** d) / 10 ** d).replace('.', ',');
export function formatResult(t: TestDef, v: number): string {
  if (t.unit === 'time') {
    const r = Math.round(v), h = Math.floor(r / 3600), m = Math.floor((r % 3600) / 60), s = r % 60;
    return h ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`;
  }
  return `${comma(v)} ${t.unit === 'reps' ? 'reps' : t.unit}`;
}

/** First against latest result: the change and whether it is better. */
export function compare(t: TestDef, results: { value: number; measured_on: string }[]) {
  if (results.length < 2) return null;
  const sorted = [...results].sort((a, b) => a.measured_on.localeCompare(b.measured_on));
  const first = sorted[0].value, last = sorted[sorted.length - 1].value;
  const pct = ((last - first) / first) * 100;
  const better = t.lower ? last < first : last > first;
  return { first, last, pct: Math.round(pct * 10) / 10, better, same: first === last };
}

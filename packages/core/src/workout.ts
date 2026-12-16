// How a planned exercise reads on screen: its target (copied from the program) as a few
// big figures with a short label, and the workout split into warm-up, main part and cool-down.

export type Target = {
  sets?: number | null; reps_min?: number | null; reps_max?: number | null; load_kg?: number | null; load_pct_1rm?: number | null;
  rpe?: number | null; rest_s?: number | null; duration_s?: number | null; distance_m?: number | null; pace_s_per_km?: number | null;
  tempo?: string | null;   // eccentric/pause/concentric in seconds, X = explosive (4/2/1)
};
export type Figure = { value: string; label: string };

const num = (n: number) => String(Math.round(n * 10) / 10);
export const clock = (s: number) => {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = Math.round(s % 60);
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}` : `${m}:${String(x).padStart(2, '0')}`;
};
const time = (s: number) => (s < 60 ? `${s} s` : s % 60 === 0 ? `${s / 60} min` : clock(s));
const dist = (m: number) => (m >= 1000 ? `${num(m / 1000)} km` : `${num(m)} m`);

export function prescription(t: Target): Figure[] {
  const out: Figure[] = [];
  const sets = t.sets ?? null, lo = t.reps_min ?? null, hi = t.reps_max ?? lo;
  const reps = lo == null ? null : hi != null && hi !== lo ? `${lo}–${hi}` : String(lo);
  if (reps) out.push(sets ? { value: `${sets} × ${reps}`, label: 'sets × reps' } : { value: reps, label: 'reps' });
  else if (t.duration_s) out.push(sets && sets > 1 ? { value: `${sets} × ${time(t.duration_s)}`, label: 'sets × time' } : { value: time(t.duration_s), label: 'time' });
  else if (t.distance_m) out.push(sets && sets > 1 ? { value: `${sets} × ${dist(t.distance_m / sets)}`, label: 'reps × distance' } : { value: dist(t.distance_m), label: 'distance' });
  else if (sets) out.push({ value: String(sets), label: 'sets' });
  if (reps && t.duration_s) out.push({ value: time(t.duration_s), label: 'time' });
  if (t.load_pct_1rm) out.push({ value: `${num(t.load_pct_1rm)}%`, label: 'of 1RM' });
  if (t.load_kg) out.push({ value: `${num(t.load_kg)} kg`, label: 'load' });
  if (t.rpe) out.push({ value: `RPE ${num(t.rpe)}`, label: 'effort' });
  if (t.tempo) out.push({ value: t.tempo, label: 'tempo' });
  if (t.pace_s_per_km) out.push({ value: `${clock(t.pace_s_per_km)} /km`, label: 'pace' });
  if (t.rest_s) out.push({ value: clock(t.rest_s), label: 'rest' });
  return out;
}

export type SectionKey = 'warmup' | 'main' | 'cooldown';
const WARM = /^(opwarming|dynamische opwarming|inlopen|warm[- ]?up)\b/i;
const COOL = /^(uitlopen|cooldown|cool[- ]?down|lichte cooldown|stretchen)\b/i;

export function sections<T extends { exercise_name: string; position: number }>(items: T[]) {
  const sorted = [...items].sort((a, b) => a.position - b.position);
  const key = (n: string): SectionKey => (WARM.test(n) ? 'warmup' : COOL.test(n) ? 'cooldown' : 'main');
  return (['warmup', 'main', 'cooldown'] as const)
    .map((k) => ({ key: k, items: sorted.filter((x) => key(x.exercise_name) === k) }))
    .filter((s) => s.items.length);
}

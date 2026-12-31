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

const WEIGHTED = /met gewicht|weighted|dumbbell|kettlebell|barbell|langhalter|\bstang\b|sandbag|kabel|cable|machine|vest\b|landmine|pallof|lat pulldown|toestel\b|superset|\btas\b/i;
const BODY = /^(vliegende |weerstands)?sprint \d|versnellings(loop|drill)|\b[ab]-skips?|push-?ups?\b|pull-?ups?\b|chin-?ups?\b|\bdips?\b|sit-?ups?\b|curl-up|crunch|burpee|plank|dead bug|bird dog|superman|mountain climber|jumping jack|nordic|inverted row|\btrx\b|glute bridge|knee raise|leg raise|jumps?\b|\bbounds?\b|sprongen|verspringen|cat-camel|\bcars\b|heel taps|hollow|wall slides|donkey kick|fire hydrant|clamshell|rotat|downward dog|open book|thread the needle|stretch|knee-to-wall|hip switch|rock-back|opstaan uit een stoel|lichaamsgewicht|bodyweight|sissy|pistol|rollout|tibialis|y-t-w|bandwalk|band pull|foamrol|kin intrekken|cobra|sfinx|kat-koe|open boek|psoas march|muurhouding|kindhouding|voetboog|knie naar de muur|balans op|step-down|heupscharnier|bekken kantelen|cirkels|monster walk|mini-?band|weerstandsband\b|met band\b|heupabductie|naar de borst|squat naar een bank|schaarbeweging|elleboog naar knie|hielen tikken|fallout|zijbrug|scapula|fitbal|op de grond$/i;
/** Done with your own body: no weight to fill in, unless the name says otherwise. */
export const isBodyweight = (name: string) => BODY.test(name) && !WEIGHTED.test(name);

const CARDIO = /lopen|loop|joggen|tempo|\brun|fiets|bike|roei|row(er|ing)?\b|ski ?erg|zwem|crawl|wandel|walk|aan één stuk|\bkm\b/i;
const NOT_CARDIO = /amrap|emom|tabata|for time|opwarm|opwarming|inlopen|inzwemmen|uitlopen|uitzwemmen|cooldown|cool-down|loopscholing|stretch|yoga|walking lunge|bandwalk|farmers/i;
/** A run, ride, row or swim: worth writing down the real distance and time. */
export const isCardio = (name: string, t: Target) => !NOT_CARDIO.test(name) && ((t.distance_m ?? 0) >= 200 || ((t.duration_s ?? 0) >= 300 && CARDIO.test(name)));

/** "27:30", "1:05:10" or "27" (minutes) in seconds; null when it is not a time. */
export function parseClock(v: string): number | null {
  const p = v.trim().split(/[:.]/);
  if (!v.trim() || p.length > 3 || p.some((x) => !/^\d{1,3}$/.test(x)) || p.slice(1).some((x) => Number(x) > 59)) return null;
  const n = p.map(Number);
  const s = p.length === 1 ? n[0] * 60 : p.length === 2 ? n[0] * 60 + n[1] : n[0] * 3600 + n[1] * 60 + n[2];
  return s > 0 && s < 86400 ? s : null;
}

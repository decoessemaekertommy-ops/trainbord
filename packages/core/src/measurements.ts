// Body weight and girths: what a coach measures at the intake and every follow-up, and how it compares.
// Stored in body_metrics: weight in weight_kg, the girths in `extra` (waist_cm was already there; the others
// are added next to it, so earlier measurements stay readable as they are).
// The comparison only says what changed. Whether that is good depends on the goal: losing waist is progress for
// one person, gaining arm girth for another. So no colours of "good" or "bad" on a number alone.

export const GIRTHS = [
  { key: 'waist_cm', label: 'Waist', hint: 'At the navel, relaxed, after breathing out.' },
  { key: 'hips_cm', label: 'Hips', hint: 'Widest point of the buttocks, feet together.' },
  { key: 'chest_cm', label: 'Chest', hint: 'At nipple height, arms relaxed.' },
  { key: 'arm_cm', label: 'Upper arm', hint: 'Halfway shoulder and elbow, arm relaxed. Same side every time.' },
  { key: 'thigh_cm', label: 'Thigh', hint: 'Halfway hip and knee, standing. Same side every time.' },
  { key: 'calf_cm', label: 'Calf', hint: 'Widest point, standing.' },
] as const;
export type GirthKey = (typeof GIRTHS)[number]['key'];
export const GIRTH_RANGE: [number, number] = [15, 250];
export const WEIGHT_RANGE: [number, number] = [20, 400];

export type Measurement = { on: string; weight_kg: number | null; girths: Partial<Record<GirthKey, number>> };

/** From a body_metrics row. Unknown or empty values in `extra` are left out. */
export function fromRow(r: { measured_on: string; weight_kg: number | string | null; extra?: Record<string, unknown> | null }): Measurement {
  const girths: Partial<Record<GirthKey, number>> = {};
  for (const g of GIRTHS) {
    const v = Number(r.extra?.[g.key]);
    if (Number.isFinite(v) && v > 0) girths[g.key] = v;
  }
  const w = r.weight_kg == null ? null : Number(r.weight_kg);
  return { on: r.measured_on, weight_kg: w != null && Number.isFinite(w) ? w : null, girths };
}

/** Parse what the coach typed ("82,5", " 80 "). Empty → null; out of range → an error message for that field. */
export function parseValue(text: string, [lo, hi]: [number, number]): { value: number | null; error?: string } {
  const t = text.trim().replace(',', '.');
  if (!t) return { value: null };
  const v = Number(t);
  if (!Number.isFinite(v) || v < lo || v > hi) return { value: null, error: `Between ${lo} and ${hi}.` };
  return { value: Math.round(v * 10) / 10 };
}

export type Change = { key: 'weight_kg' | GirthKey; label: string; unit: 'kg' | 'cm'; now: number; before: number | null; since: string | null; diff: number | null; first: number | null; fromFirst: number | null };

/**
 * Per measure: the latest value, the one before it and the very first, each from the newest measurement that
 * has that measure (a review where only the waist was measured does not erase the weight from two weeks ago).
 */
export function changes(history: Measurement[]): Change[] {
  const sorted = [...history].sort((a, b) => a.on.localeCompare(b.on));
  const keys: { key: Change['key']; label: string; unit: Change['unit'] }[] = [
    { key: 'weight_kg', label: 'Weight', unit: 'kg' },
    ...GIRTHS.map((g) => ({ key: g.key, label: g.label, unit: 'cm' as const })),
  ];
  const out: Change[] = [];
  for (const k of keys) {
    const pts = sorted.map((m) => ({ on: m.on, v: k.key === 'weight_kg' ? m.weight_kg : m.girths[k.key] ?? null })).filter((p): p is { on: string; v: number } => p.v != null);
    if (!pts.length) continue;
    const now = pts[pts.length - 1], prev = pts.length > 1 ? pts[pts.length - 2] : null, first = pts.length > 2 ? pts[0] : null;
    const r = (n: number) => Math.round(n * 10) / 10;
    out.push({ ...k, now: now.v, before: prev?.v ?? null, since: prev?.on ?? null, diff: prev ? r(now.v - prev.v) : null, first: first?.v ?? null, fromFirst: first ? r(now.v - first.v) : null });
  }
  return out;
}

/** Distance to a target weight, as text the coach can say out loud. */
export function toTarget(now: number | null, target: number | null): string | null {
  if (now == null || target == null) return null;
  const d = Math.round((target - now) * 10) / 10;
  if (Math.abs(d) < 0.5) return 'At the target weight.';
  return `${Math.abs(d).toString().replace('.', ',')} kg ${d < 0 ? 'above' : 'below'} the target.`;
}

/** "−1,4" / "+0,5" / "0". */
export function signed(n: number): string {
  const r = Math.round(n * 10) / 10;
  return (r > 0 ? '+' : r < 0 ? '−' : '') + String(Math.abs(r)).replace('.', ',');
}

/**
 * The progress that is not on the scale, for the top of the review: records, sessions, distance.
 * Listed first so the talk does not start (or end) with the weight.
 */
export function wins(x: { records: { exercise_name: string }[]; sessions: number; weeks: number; runKm: number; prevSessions?: number | null }): string[] {
  const out: string[] = [];
  if (x.records.length) {
    const names = [...new Set(x.records.map((r) => r.exercise_name))];
    out.push(`${x.records.length} personal record${x.records.length === 1 ? '' : 's'}: ${names.slice(0, 3).join(', ')}${names.length > 3 ? ` and ${names.length - 3} more` : ''}.`);
  }
  if (x.sessions > 0 && x.weeks > 0) {
    const per = Math.round((x.sessions / x.weeks) * 10) / 10;
    const more = x.prevSessions != null && x.sessions > x.prevSessions ? ` (${x.sessions - x.prevSessions} more than the period before)` : '';
    out.push(`${x.sessions} sessions in ${x.weeks} weeks, ${String(per).replace('.', ',')} a week${more}.`);
  }
  if (x.runKm >= 1) out.push(`${Math.round(x.runKm)} km run.`);
  return out;
}

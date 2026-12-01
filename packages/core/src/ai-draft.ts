// AI program drafts (from the ai-program edge function) turned into plan rows.
// The draft holds one weekly template plus a volume factor per week; this expands it week by week.
// Warm-up and cool-down items keep their size; deload weeks also lower the target effort by one.

export const KINDS = ['strength', 'run', 'hybrid', 'conditioning', 'mobility', 'other'] as const;
export type Kind = (typeof KINDS)[number];
export type DraftItem = { name: string; sets: number | null; reps_min: number | null; reps_max: number | null; duration_s: number | null;
  distance_m: number | null; rest_s: number | null; rpe: number | null; notes: string };
export type DraftSession = { day: number; title: string; kind: Kind | string; est_minutes: number; notes: string; items: DraftItem[] };
export type DraftWeek = { week: number; volume: number; focus: string };
export type Draft = { title: string; summary: string; kind: Kind | string; sessions: DraftSession[]; weeks: DraftWeek[]; safety_notes: string[] };

export type PlanItemRow = Omit<DraftItem, 'name'> & { exercise_name: string; position: number };
export type PlanWorkoutRow = { week: number; day: number; position: number; title: string; kind: Kind; notes: string; est_minutes: number; items: PlanItemRow[] };

const EASY = /warm|opwarm|cool|afkoel|stretch|mobil/i;
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
export const kindOf = (k: string): Kind => ((KINDS as readonly string[]).includes(k) ? (k as Kind) : 'other');
export const DEFAULT_ITEM: DraftItem = { name: '', sets: null, reps_min: null, reps_max: null, duration_s: null, distance_m: null, rest_s: null, rpe: null, notes: '' };

/** one item at a week's volume factor */
export function scaleItem(i: DraftItem, v: number): DraftItem {
  if (v === 1 || EASY.test(i.name)) return { ...i };
  const out = { ...i };
  if (i.sets != null && i.sets > 1) out.sets = clamp(Math.round(i.sets * v), 1, 30);
  else if (i.duration_s != null) out.duration_s = clamp(Math.round((i.duration_s * v) / 30) * 30, 30, 86400);
  else if (i.distance_m != null) out.distance_m = clamp(Math.round((i.distance_m * v) / 100) * 100, 100, 1_000_000);
  if (v < 0.8 && i.rpe != null) out.rpe = Math.max(5, i.rpe - 1);
  return out;
}

const pos = (v: number | null, hi: number) => (v == null || !Number.isFinite(v) || v <= 0 ? null : Math.min(hi, v));
/** values a person typed while editing, made safe for the database checks */
export function tidy(i: DraftItem): DraftItem {
  let lo = pos(i.reps_min, 1000), hi = pos(i.reps_max, 1000);
  if (lo != null && hi != null && hi < lo) [lo, hi] = [hi, lo];
  const rpe = pos(i.rpe, 10);
  return { ...i, sets: pos(i.sets != null ? Math.round(i.sets) : null, 30), reps_min: lo, reps_max: hi, rpe: rpe != null && rpe < 1 ? 1 : rpe,
    rest_s: i.rest_s == null || i.rest_s < 0 ? null : Math.min(3600, Math.round(i.rest_s)), duration_s: pos(i.duration_s != null ? Math.round(i.duration_s) : null, 86400),
    distance_m: pos(i.distance_m, 1_000_000) };
}

/** the draft as plan_workouts rows with their items, week by week */
export function expandDraft(d: Draft): PlanWorkoutRow[] {
  const sessions = [...d.sessions].sort((a, b) => a.day - b.day);
  const weeks = d.weeks.length ? d.weeks : [{ week: 1, volume: 1, focus: '' }];
  return weeks.flatMap((w) => sessions.map((s, position) => ({
    week: w.week, day: s.day, position, title: s.title.slice(0, 120) || `Day ${s.day}`, kind: kindOf(s.kind),
    notes: [w.focus && `Week ${w.week}: ${w.focus}`, s.notes].filter(Boolean).join('\n\n').slice(0, 2000),
    est_minutes: clamp(Math.round(s.est_minutes * (w.volume < 1 ? w.volume : 1)) || 30, 10, 600),
    items: s.items.filter((i) => i.name.trim()).map((i, n) => {
      const { name, ...rest } = tidy(scaleItem(i, w.volume));
      return { ...rest, exercise_name: name.trim().slice(0, 120), position: n, notes: rest.notes.slice(0, 1000) };
    }),
  })));
}

/** short text for one item, e.g. "3 × 8–10 · RPE 7" or "20 min" */
export function itemLine(i: DraftItem): string {
  const p: string[] = [];
  const reps = i.reps_min != null ? (i.reps_max != null && i.reps_max !== i.reps_min ? `${i.reps_min}–${i.reps_max}` : `${i.reps_min}`) : '';
  if (i.sets != null && reps) p.push(`${i.sets} × ${reps}`);
  else if (i.sets != null) p.push(`${i.sets} sets`);
  else if (reps) p.push(`${reps} reps`);
  if (i.duration_s != null) p.push(i.duration_s >= 60 ? `${Math.round(i.duration_s / 6) / 10} min`.replace('.0 ', ' ') : `${i.duration_s} s`);
  if (i.distance_m != null) p.push(i.distance_m >= 1000 ? `${Math.round(i.distance_m / 100) / 10} km` : `${i.distance_m} m`);
  if (i.rpe != null) p.push(`RPE ${i.rpe}`);
  if (i.rest_s) p.push(`rest ${i.rest_s} s`);
  return p.join(' · ');
}

'use client';
// Loading one workout with everything the workout screen needs, and keeping a copy on the phone so it still
// opens in a gym without signal. Copies are kept per signed-in user, for the coming week and what was opened lately.
import { exerciseKey, sameExercise } from '@trainbord/core/exercise-key';
import { type LastTime, type Suggestion, describeLast, suggestLoad } from '@trainbord/core/progression';
import type { Target } from '@trainbord/core/workout';
import type { Kind } from '@/lib/data';
import { pendingPatch, pendingSetsOf } from '@/lib/offline-sets';
import { closedTitle } from '@/lib/coached';
import { supabase } from '@/lib/supabase';

export type LoggedSet = { id: string; position: number; kind: string; reps: number | null; load_kg: number | null; duration_s: number | null; distance_m: number | null; completed: boolean };
export type Ex = { id: string; position: number; exercise_name: string; exercise_id?: string | null; notes: string; group_label?: string | null; skipped: boolean; target: Target; workout_sets: LoggedSet[] };
export type Help = { sug: Suggestion | null; last: string };
type Person = { first_name: string; last_name: string };
export type W = {
  id: string; athlete_id: string; plan_workout_id: string | null; purpose: 'intake' | 'review' | 'nutrition' | null; title: string; kind: Kind; format: string; status: string; scheduled_at: string | null; started_at: string | null; planned_minutes: number;
  group_id: string | null; notes: string; coach_feedback: string; coach_message?: string; athletes: Person | null; workout_exercises: Ex[];
  hidden_content?: boolean | null;   // the coach has it ready; this client sees it once it is done
  rpe: number | null; feeling: number | null; pain_area: string; pain_level: number | null;
  plan_workouts: { plan_id: string; week: number; day: number | null; title: string; notes: string; plans: { title: string; duration_weeks: number | null; goal?: string | null } | null } | null;
};

export const WORKOUT_COLS = 'id, athlete_id, plan_workout_id, purpose, title, kind, format, status, scheduled_at, started_at, planned_minutes, group_id, notes, coach_feedback, coach_message, rpe, feeling, pain_area, pain_level, hidden_content, athletes(first_name, last_name), '
  + 'workout_exercises(id, position, exercise_name, exercise_id, notes, group_label, skipped, target, workout_sets(id, position, kind, reps, load_kg, duration_s, distance_m, completed)), '
  + 'plan_workouts(plan_id, week, day, title, notes, plans(title, duration_weeks, goal))';

/** Suggested weight per strength exercise, from the last time this athlete did it and their 1RM. */
export async function suggestions(w: W): Promise<Map<string, Help>> {
  const out = new Map<string, Help>();
  const strength = w.workout_exercises.filter((e) => e.target.reps_max ?? e.target.reps_min);
  if (!strength.length) return out;
  // the last time of the same lift, whatever the program called it ("Squat" in this one, "Back squat" in the last)
  const before = w.started_at ?? w.scheduled_at ?? new Date().toISOString();
  // the last 150 sessions they finished before this one, in two batches of ids (keeps the request short)
  const { data: recent } = await supabase.from('workouts').select('id').eq('athlete_id', w.athlete_id).eq('status', 'completed').neq('id', w.id)
    .order('scheduled_at', { ascending: false, nullsFirst: false }).limit(150);
  const ids = (recent ?? []).map((r) => r.id);
  const cols = 'exercise_name, exercise_id, target, workouts!inner(id, athlete_id, started_at, scheduled_at, rpe), workout_sets(load_kg, reps, completed, kind)';
  const [h1, h2, maxes, prs, who, weight] = await Promise.all([
    ids.length ? supabase.from('workout_exercises').select(cols).in('workout_id', ids.slice(0, 75)) : Promise.resolve({ data: [] }),
    ids.length > 75 ? supabase.from('workout_exercises').select(cols).in('workout_id', ids.slice(75)) : Promise.resolve({ data: [] }),
    supabase.from('training_maxes').select('exercise_name, kg').eq('athlete_id', w.athlete_id),
    supabase.from('personal_records').select('exercise_name, value').eq('athlete_id', w.athlete_id).eq('metric', 'e1rm').limit(1000),
    supabase.from('athletes').select('sex, birth_date, level').eq('id', w.athlete_id).maybeSingle(),
    supabase.from('body_metrics').select('weight_kg').eq('athlete_id', w.athlete_id).not('weight_kg', 'is', null).order('measured_on', { ascending: false }).limit(1).maybeSingle(),
  ]);
  // for the first time somebody does an exercise: an estimate from sex, body weight, level and age
  const born = who.data?.birth_date;
  const body = who.data && { sex: who.data.sex, kg: weight.data?.weight_kg != null ? Number(weight.data.weight_kg) : null,
    age: born ? Math.floor((Date.now() - new Date(born).getTime()) / (365.25 * 864e5)) : null, level: ({ beginner: 1, intermediate: 2, advanced: 3 } as const)[who.data.level as 'beginner'] ?? null };
  const hist = { data: [...(h1.data ?? []), ...(h2.data ?? [])] };
  type H = { exercise_name: string; exercise_id: string | null; target: Target; workouts: { started_at: string | null; scheduled_at: string | null; rpe: number | null }; workout_sets: LastTime['sets'] };
  const done = ((hist.data ?? []) as unknown as H[]).filter((h) => {
    const at = h.workouts.started_at ?? h.workouts.scheduled_at ?? '';
    return at && at < before && h.workout_sets.some((s) => s.completed);
  });
  const lastOf = (e: Ex) => {
    let best: { at: string; t: LastTime } | null = null;
    for (const h of done) {
      if (!sameExercise({ name: e.exercise_name, id: e.exercise_id }, { name: h.exercise_name, id: h.exercise_id })) continue;
      const at = h.workouts.started_at ?? h.workouts.scheduled_at ?? '';
      if (!best || at > best.at) best = { at, t: { target: h.target, sets: h.workout_sets, sessionRpe: h.workouts.rpe == null ? null : Number(h.workouts.rpe) } };
    }
    return best?.t ?? null;
  };
  const oneRm = (name: string) => {
    const k = exerciseKey(name);
    const tm = (maxes.data ?? []).find((m) => exerciseKey(m.exercise_name) === k)?.kg;
    if (tm) return Number(tm);
    const best = Math.max(0, ...(prs.data ?? []).filter((p) => exerciseKey(p.exercise_name) === k).map((p) => Number(p.value)));
    return best || null;
  };
  for (const e of strength) {
    const prev = lastOf(e);
    out.set(e.id, { sug: suggestLoad(e.exercise_name, e.target, prev, oneRm(e.exercise_name), body), last: prev ? describeLast(prev.sets) : '' });
  }
  return out;
}


// ---- copies on this phone ----
type Copy = { w: W; sugg: [string, Help][]; people: string[]; at: number };
const KEY = 'tb-offline-workouts';
const MAX = 20;

function userId(): string | null {
  try {
    for (const k of Object.keys(localStorage)) if (/^sb-.*-auth-token$/.test(k)) return JSON.parse(localStorage.getItem(k) ?? 'null')?.user?.id ?? null;
  } catch {}
  return null;
}
function readAll(): Record<string, Copy> {
  const u = userId();
  if (!u) return {};
  try { return (JSON.parse(localStorage.getItem(`${KEY}:${u}`) ?? '{}') as Record<string, Copy>); } catch { return {}; }
}
function writeAll(all: Record<string, Copy>) {
  const u = userId();
  if (!u) return;
  // the newest copies stay; older ones go first when there are too many
  const keep = Object.entries(all).sort((a, b) => b[1].at - a[1].at).slice(0, MAX);
  try { localStorage.setItem(`${KEY}:${u}`, JSON.stringify(Object.fromEntries(keep))); } catch { /* full: no copy this time */ }
}

/** Keep a copy of a workout as it was loaded. */
export function keepWorkout(w: W, sugg: Map<string, Help>, people: string[]) {
  writeAll({ ...readAll(), [w.id]: { w, sugg: [...sugg], people, at: Date.now() } });
}

type Logged = ReturnType<typeof pendingSetsOf>;
/** The exercises with these logged sets in them: the newer version of a set replaces the older. */
export const withSets = (list: Ex[], sets: Logged): Ex[] => list.map((e) => {
  const mine = sets.filter((s) => s.workout_exercise_id === e.id);
  return mine.length ? { ...e, workout_sets: [...e.workout_sets.filter((x) => !mine.some((m) => m.id === x.id)),
    ...mine.map((m) => ({ id: m.id, position: m.position, kind: m.kind, reps: m.reps ?? null, load_kg: m.load_kg ?? null, duration_s: m.duration_s ?? null, distance_m: m.distance_m ?? null, completed: m.completed }))] } : e;
});

/** The copy on this phone, with what was logged or changed here since and is still waiting to be sent. */
export function storedWorkout(id: string): { w: W; sugg: Map<string, Help>; people: string[] } | null {
  const c = readAll()[id];
  if (!c) return null;
  const sets = pendingSetsOf(id);
  const own = pendingPatch('workouts', id) ?? {};
  const w: W = {
    ...c.w, ...(own as Partial<W>),
    workout_exercises: withSets(c.w.workout_exercises, sets).map((e) => ({ ...e, ...((pendingPatch('workout_exercises', e.id) ?? {}) as Partial<Ex>) })),
  };
  return { w, sugg: new Map(c.sugg), people: c.people };
}

/** Load one workout with its weights, from the server; null with the error when that fails. */
export async function loadWorkout(id: string): Promise<{ w: W; sugg: Map<string, Help>; people: string[] } | { error: { message?: string; code?: string } | null }> {
  const { data, error } = await supabase.from('workouts').select(WORKOUT_COLS).eq('id', id).maybeSingle();
  if (error || !data) return { error };
  const w = closedTitle(data as unknown as W);
  const sugg = await suggestions(w);
  let people = [[w.athletes?.first_name, w.athletes?.last_name].filter(Boolean).join(' ')];
  if (w.group_id) {
    const { data: all } = await supabase.from('workouts').select('athletes(first_name, last_name)').eq('group_id', w.group_id);
    people = ((all ?? []) as unknown as { athletes: Person | null }[]).map((x) => [x.athletes?.first_name, x.athletes?.last_name].filter(Boolean).join(' ')).sort();
  }
  return { w, sugg, people };
}

/** Put this week's own workouts on the phone, at most once every few hours, so they open in the gym without signal. */
export async function keepUpcoming(athleteId: string) {
  const u = userId();
  if (!u || typeof navigator === 'undefined' || !navigator.onLine) return;
  const stamp = `tb-offline-stamp:${u}`;
  try { if (Date.now() - Number(localStorage.getItem(stamp) ?? 0) < 3 * 3600e3) return; } catch { return; }
  const from = new Date(); from.setHours(0, 0, 0, 0);
  const to = new Date(from.getTime() + 8 * 864e5);
  const { data, error } = await supabase.from('workouts').select('id').eq('athlete_id', athleteId).neq('status', 'completed')
    .gte('scheduled_at', from.toISOString()).lt('scheduled_at', to.toISOString()).order('scheduled_at').limit(10);
  if (error) return;
  for (const r of data ?? []) {
    const got = await loadWorkout(r.id);
    if ('w' in got) keepWorkout(got.w, got.sugg, got.people);
  }
  try { localStorage.setItem(stamp, String(Date.now())); } catch {}
}

/** Forget every copy (sign-out). */
export function forgetWorkouts() {
  try { for (const k of Object.keys(localStorage)) if (k.startsWith(KEY) || k.startsWith('tb-offline-stamp')) localStorage.removeItem(k); } catch {}
}

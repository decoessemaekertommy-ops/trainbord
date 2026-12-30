'use client';
// Adapting a person's program for one block: stored on their assignment (block_adjust) and written into the targets
// of their planned sessions that are not started yet. Sessions created later get it when they are created
// (program.ts). Recomputed from the program's own items every time, so applying twice or undoing is safe.
import { t } from '@/lib/i18n';
import { type Adjust, type Target, adjustTarget, describe, fromFeedback, weekOf } from '@trainbord/core/adapt';
import { type Person, forPerson } from '@trainbord/core/for-person';
import { fitTime, followsTime, shownMinutes } from '@trainbord/core/session-time';
import { isoDay } from './data';
import { supabase } from './supabase';

/** Who follows this ready-made program on their own, to give them the version of an exercise they can do. Null for a program a coach gave or somebody made. */
export async function personOf(assignmentId: string): Promise<Person | null> {
  const { data } = await supabase.from('plan_assignments').select('assigned_by, plans(owner_id), athletes(sex, level, user_id)').eq('id', assignmentId).maybeSingle();
  const a = data?.athletes;
  return a && a.user_id && data.assigned_by === a.user_id && data.plans?.owner_id !== a.user_id ? { sex: a.sex, level: a.level } : null;
}

export const ADJUSTED = 'Adjusted: ';   // prefix of the note on an adapted session; notes without it are the coach's own

type Item = { position: number; exercise_name: string; sets: number | null; reps_min: number | null; reps_max: number | null; load_kg: number | null; load_pct_1rm: number | null;
  rpe: number | null; rest_s: number | null; duration_s: number | null; distance_m: number | null; pace_s_per_km: number | null; tempo?: string | null };

/** The program item's target, without empty fields (as program.ts writes it). */
export const baseTarget = (it: Item): Target =>
  Object.fromEntries(Object.entries({ sets: it.sets, reps_min: it.reps_min, reps_max: it.reps_max, load_kg: it.load_kg, load_pct_1rm: it.load_pct_1rm, rpe: it.rpe, rest_s: it.rest_s,
    duration_s: it.duration_s, distance_m: it.distance_m, pace_s_per_km: it.pace_s_per_km }).filter(([, x]) => x != null).map(([k, x]) => [k, Number(x)])) as Target;
// the tempo is text (4/2/1) and stays as it is
const withTempo = (t: Target, it: Item): Target => (it.tempo ? { ...t, tempo: it.tempo } : t);

const conditioningKind = (kind: string) => ['run', 'conditioning', 'hybrid', 'bike', 'swim'].includes(kind);

/** Target and name of one program item on a given day under an adjustment (or as the program has it). */
export function adapted(it: Item, kind: string, day: string, a: Adjust | null): { target: Target; name: string } {
  const week = a ? weekOf(a, day) : null;
  const target = withTempo(a && week ? adjustTarget(baseTarget(it), week, a.conditioning, conditioningKind(kind)) : baseTarget(it), it);
  const swap = a && week ? a.swaps.find((s) => s.from === it.exercise_name) : undefined;
  return { target, name: swap?.to ?? it.exercise_name };
}

export const readAdjust = (j: unknown): Adjust | null => (j && typeof j === 'object' && 'weeks' in (j as object) ? (j as Adjust) : null);

/**
 * Writes the adjustment (or none) into the person's planned sessions of this assignment that are not started:
 * from the earliest day either the old or the new adjustment covers. Exercises with logged sets and sessions
 * with a note of the coach's own are left alone. Returns how many sessions changed.
 */
export async function refreshPlanned(assignmentId: string, next: Adjust | null, prev: Adjust | null): Promise<number> {
  const days = [next, prev].filter(Boolean).flatMap((a) => [a!.from, a!.until]).sort();
  if (!days.length) return 0;
  const { data: ws } = await supabase.from('workouts').select('id, kind, scheduled_at, plan_workout_id, coach_feedback, workout_exercises(id, position, exercise_name, workout_sets(id))')
    .eq('assignment_id', assignmentId).eq('status', 'planned').is('started_at', null)
    .gte('scheduled_at', new Date(`${days[0]}T00:00`).toISOString()).lt('scheduled_at', new Date(`${days[days.length - 1]}T00:00`).toISOString()).limit(200);
  const list = (ws ?? []).filter((w) => w.plan_workout_id && (!w.coach_feedback || w.coach_feedback.startsWith(ADJUSTED)));
  if (!list.length) return 0;
  const ids = [...new Set(list.map((w) => w.plan_workout_id!))];
  const [{ data: items }, { data: pws }, { data: asg }, person] = await Promise.all([
    supabase.from('plan_items').select('plan_workout_id, position, exercise_name, group_label, notes, tempo, sets, reps_min, reps_max, load_kg, load_pct_1rm, rpe, rest_s, duration_s, distance_m, pace_s_per_km').in('plan_workout_id', ids),
    supabase.from('plan_workouts').select('id, title, kind, notes').in('id', ids),
    supabase.from('plan_assignments').select('minutes').eq('id', assignmentId).maybeSingle(),
    personOf(assignmentId),
  ]);
  let changed = 0;
  for (const w of list) {
    const day = isoDay(new Date(w.scheduled_at!));
    const written = (items ?? []).filter((i) => i.plan_workout_id === w.plan_workout_id), pw = (pws ?? []).find((x) => x.id === w.plan_workout_id);
    const mine = forPerson(pw ? fitTime(written, pw, asg?.minutes) : written, person);
    const known = new Set([...mine.map((i) => i.exercise_name), ...[next, prev].flatMap((a) => a?.swaps.map((s) => s.to) ?? [])]);
    for (const e of w.workout_exercises as { id: string; position: number; exercise_name: string; workout_sets: { id: string }[] }[]) {
      const it = mine.find((i) => i.position === e.position);
      if (!it || e.workout_sets.length || !known.has(e.exercise_name)) continue;   // their own swap or logged work stays
      const x = adapted(it, w.kind, day, next);
      await supabase.from('workout_exercises').update({ target: x.target, exercise_name: x.name }).eq('id', e.id);
    }
    const on = next && weekOf(next, day);
    await supabase.from('workouts').update({ coach_feedback: on ? `${ADJUSTED}${describe(next!)}.` : '' }).eq('id', w.id);
    changed++;
  }
  return changed;
}

/** Saves an adjustment on an assignment and brings the planned sessions in line. Null undoes it. */
export async function setAdjust(assignmentId: string, next: Adjust | null): Promise<number> {
  const { data: cur } = await supabase.from('plan_assignments').select('block_adjust').eq('id', assignmentId).single();
  const prev = readAdjust(cur?.block_adjust);
  const { error } = await supabase.from('plan_assignments').update({ block_adjust: next as never }).eq('id', assignmentId);
  if (error) throw new Error(error.code === '42501' ? t('Only your coach can change this adjustment.') : t('The program could not be adjusted. Check your connection and try again.'));
  return refreshPlanned(assignmentId, next, prev);
}

/**
 * Another time per workout for this program. Sessions already in the calendar and not started get the workout for that
 * time too, unless their exercises were changed by hand or already have logged sets.
 */
export async function setMinutes(assignmentId: string, minutes: number): Promise<void> {
  const fail = () => new Error(t('This could not be saved. Check your connection and try again.'));
  const { data: cur, error: e0 } = await supabase.from('plan_assignments').select('minutes, block_adjust').eq('id', assignmentId).single();
  if (e0) throw fail();
  const { data: saved, error } = await supabase.from('plan_assignments').update({ minutes }).eq('id', assignmentId).select('id');
  if (error || !saved?.length) throw fail();
  const { data: ws } = await supabase.from('workouts').select('id, kind, scheduled_at, planned_minutes, plan_workout_id, workout_exercises(id, exercise_name, workout_sets(id))')
    .eq('assignment_id', assignmentId).eq('status', 'planned').is('started_at', null).limit(200);
  const list = (ws ?? []).filter((w) => w.plan_workout_id && w.scheduled_at);
  if (!list.length) return;
  const { data: pws } = await supabase.from('plan_workouts').select('id, title, kind, notes, est_minutes, plan_items(*)').in('id', [...new Set(list.map((w) => w.plan_workout_id!))]);
  const adj = readAdjust(cur.block_adjust), person = await personOf(assignmentId);
  for (const w of list) {
    const pw = (pws ?? []).find((x) => x.id === w.plan_workout_id), day = isoDay(new Date(w.scheduled_at!));
    if (!pw || !followsTime(pw)) continue;
    const make = (m: number | null) => forPerson(fitTime(pw.plan_items, pw, m), person).map((it) => ({ it, x: adapted(it, pw.kind, day, adj) }));
    const had = w.workout_exercises as { id: string; exercise_name: string; workout_sets: { id: string }[] }[];
    const names = (l: string[]) => [...l].sort().join('|');
    if (had.some((e) => e.workout_sets.length) || names(had.map((e) => e.exercise_name)) !== names(make(cur.minutes).map((m) => m.x.name))) continue;
    const { error: e1 } = await supabase.from('workout_exercises').insert(make(minutes).map(({ it, x }) => ({
      workout_id: w.id, position: it.position, exercise_id: x.name === it.exercise_name ? it.exercise_id : null, exercise_name: x.name, group_label: it.group_label, notes: it.notes, target: x.target })));
    if (e1) throw fail();
    const { error: e2 } = await supabase.from('workout_exercises').delete().in('id', had.map((e) => e.id));
    if (e2) throw fail();
    if (w.planned_minutes === shownMinutes(pw, cur.minutes)) await supabase.from('workouts').update({ planned_minutes: shownMinutes(pw, minutes)! }).eq('id', w.id);
  }
}

/** The exercise names of a program, for proposing swaps. */
export async function programExercises(planId: string): Promise<string[]> {
  const { data } = await supabase.from('plan_items').select('exercise_name, plan_workouts!inner(plan_id)').eq('plan_workouts.plan_id', planId).limit(2000);
  return [...new Set((data ?? []).map((d) => d.exercise_name))];
}

export type AutoResult = { assignmentId: string; title: string; adjust: Adjust; why: string } | null;

/**
 * For someone training without a coach: once a day, look at the last week's session feedback and adapt the coming
 * week of the programs they started themselves. Returns the adjustment that is active now (new or earlier), if any.
 */
export async function autoAdapt(athleteId: string, me: string): Promise<AutoResult> {
  const today = isoDay(new Date());
  const { data: as } = await supabase.from('plan_assignments').select('id, plan_id, assigned_by, block_adjust, plans(title)').eq('athlete_id', athleteId).eq('status', 'active');
  const own = (as ?? []).filter((a) => a.assigned_by === me);
  if (!own.length) return null;
  const active = own.map((a) => ({ a, adj: readAdjust(a.block_adjust) })).find((x) => x.adj?.source === 'auto' && x.adj.until > today);
  if (active) return { assignmentId: active.a.id, title: (active.a.plans as { title: string } | null)?.title ?? t('your program'), adjust: active.adj!, why: active.adj!.note };
  const key = `trainbord.autoAdapt.${athleteId}`;
  try { if (localStorage.getItem(key) === today) return null; localStorage.setItem(key, today); } catch { /* private mode: check every time */ }
  const from = new Date(); from.setDate(from.getDate() - 7);
  const { data: fb } = await supabase.from('workouts').select('started_at, scheduled_at, rpe, feeling, pain_area, pain_level').eq('athlete_id', athleteId).eq('status', 'completed')
    .gte('scheduled_at', from.toISOString()).limit(50);
  const list = (fb ?? []).map((w) => ({ day: isoDay(new Date(w.started_at ?? w.scheduled_at!)), rpe: w.rpe == null ? null : Number(w.rpe), feeling: w.feeling, pain_area: w.pain_area, pain_level: w.pain_level }));
  for (const a of own) {
    if (readAdjust(a.block_adjust)?.source === 'coach') continue;
    const r = fromFeedback(list, today, await programExercises(a.plan_id));
    if (!r) continue;
    const adjust = { ...r.adjust, note: r.why };
    await setAdjust(a.id, adjust);
    return { assignmentId: a.id, title: (a.plans as { title: string } | null)?.title ?? t('your program'), adjust, why: r.why };
  }
  return null;
}

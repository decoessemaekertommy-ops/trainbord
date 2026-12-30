'use client';
import { forPerson } from '@trainbord/core/for-person';
import { t as tr } from '@/lib/i18n';
import { describe, weekOf } from '@trainbord/core/adapt';
import { programDates } from '@trainbord/core/schedule';
import { fitTime, shownMinutes } from '@trainbord/core/session-time';
import { personOf, ADJUSTED, adapted, readAdjust } from './adapt';
import { type Kind, isoDay } from './data';
import { supabase, userId } from './supabase';

// Athletes doing an assigned program on their own: start a program workout as a session they can log.

export type PlanWorkout = { id: string; week: number; day: number | null; position: number; title: string; kind: Kind; est_minutes: number | null; notes: string; on?: string };   // on: its date for this athlete (withDates)
export type Assignment = { id: string; plan_id: string; start_date: string; assigned_by: string | null; days?: number[] | null; minutes?: number | null };   // days: weekdays the athlete trains it, 1 = Monday; minutes: time per workout (null: as written)
export type Linked = { id: string; plan_workout_id: string | null; status: string; scheduled_at: string | null };

/**
 * Opens the session for this program workout, or creates it first: the program's exercises become its targets.
 * The coach who assigned the program is set as its coach, so they see it and can follow up.
 */
export async function startProgramWorkout(a: Assignment, pw: PlanWorkout, existing?: Linked): Promise<string> {
  if (existing && existing.status !== 'skipped') return existing.id;
  return createProgramSession(a, pw, new Date());
}

/**
 * Puts a program workout in the athlete's own calendar at a moment they choose (their own training, format 'self').
 * Already planned? Then it moves to the new moment instead of being planned twice.
 */
export async function planProgramWorkout(a: Assignment, pw: PlanWorkout, when: Date, existing?: Linked): Promise<string> {
  if (existing && existing.status === 'planned') {
    const { error } = await supabase.from('workouts').update({ scheduled_at: when.toISOString() }).eq('id', existing.id);
    if (error) throw new Error(tr('The workout could not be moved. Check your connection and try again.'));
    return existing.id;
  }
  if (existing && existing.status !== 'skipped') throw new Error(tr('This workout is already started or done.'));
  return createProgramSession(a, pw, when);
}

/**
 * The athlete could not do this workout: it is marked skipped (the coach sees that) and leaves their to-do list.
 * Returns a function that undoes it.
 */
export async function skipSession(id: string): Promise<() => Promise<void>> {
  const { error } = await supabase.from('workouts').update({ status: 'skipped' }).eq('id', id).in('status', ['planned', 'in_progress']);
  if (error) throw new Error(tr('This could not be saved. Check your connection and try again.'));
  return async () => { await supabase.from('workouts').update({ status: 'planned' }).eq('id', id).eq('status', 'skipped'); };
}

/** Same for a program workout that may have no session yet: then a skipped one is recorded on its day. */
export async function skipProgramWorkout(a: Assignment, pw: PlanWorkout, existing?: Linked): Promise<() => Promise<void>> {
  if (existing && (existing.status === 'planned' || existing.status === 'in_progress')) return skipSession(existing.id);
  if (existing?.status === 'skipped') return async () => {};
  const me = await userId();
  const { data: athlete } = await supabase.from('athletes').select('id').eq('user_id', me).single();
  if (!athlete) throw new Error(tr('Your athlete profile was not found. Sign out and in again.'));
  const day = suggestedDay(a.start_date, pw); day.setHours(12, 0, 0, 0);
  const { data: wo, error } = await supabase.from('workouts').insert({
    athlete_id: athlete.id, coach_id: a.assigned_by && a.assigned_by !== me ? a.assigned_by : null,
    title: pw.title, kind: pw.kind, format: 'self', source: 'coach', status: 'skipped',
    scheduled_at: (day > new Date() ? new Date() : day).toISOString(),
    planned_minutes: pw.est_minutes ?? 45, plan_workout_id: pw.id, assignment_id: a.id,
  }).select('id').single();
  if (error || !wo) throw new Error(tr('This could not be saved. Check your connection and try again.'));
  return async () => { await supabase.from('workouts').delete().eq('id', wo.id); };
}

/** The coach starts a workout of the client's program, together: it opens as their session of today. */
export async function startWithClient(a: Pick<Assignment, 'id' | 'minutes'>, planWorkoutId: string, athleteId: string): Promise<string> {
  return createProgramSession(a, await planWorkout(planWorkoutId), new Date(), { athlete: athleteId, format: 'pt' });
}

/** The coach gives a workout to do alone, on a day they choose: this one the client can open beforehand. */
export async function giveAlone(a: Pick<Assignment, 'id' | 'minutes'>, planWorkoutId: string, athleteId: string, when: Date): Promise<string> {
  return createProgramSession(a, await planWorkout(planWorkoutId), when, { athlete: athleteId, format: 'self' });
}

async function planWorkout(id: string): Promise<PlanWorkout> {
  const { data, error } = await supabase.from('plan_workouts').select('id, week, day, position, title, kind, est_minutes, notes').eq('id', id).single();
  if (error || !data) throw new Error(tr('The workout could not be loaded. Check your connection and try again.'));
  return data as PlanWorkout;
}

/** by: a coach who makes the session for a client; without it, the athlete makes their own. */
async function createProgramSession(a: Pick<Assignment, 'id' | 'minutes'> & { assigned_by?: string | null }, pw: PlanWorkout, when: Date, by?: { athlete: string; format: 'pt' | 'self' }): Promise<string> {
  const me = await userId();
  const { data: athlete } = by ? { data: { id: by.athlete } } : await supabase.from('athletes').select('id').eq('user_id', me).single();
  if (!athlete) throw new Error(tr('Your athlete profile was not found. Sign out and in again.'));
  const { data: wo, error } = await supabase.from('workouts').insert({
    athlete_id: athlete.id, coach_id: by ? me : a.assigned_by && a.assigned_by !== me ? a.assigned_by : null,
    title: pw.title, kind: pw.kind, format: by?.format ?? 'self', source: 'coach', scheduled_at: when.toISOString(),
    planned_minutes: (by ? shownMinutes(pw, a.minutes) : pw.est_minutes) ?? 45, plan_workout_id: pw.id, assignment_id: a.id,
  }).select('id').single();
  if (error || !wo) throw new Error(tr('The workout could not be saved. Check your connection and try again.'));
  const [{ data: items }, { data: pa }, person] = await Promise.all([
    supabase.from('plan_items').select('*').eq('plan_workout_id', pw.id).order('position'),
    supabase.from('plan_assignments').select('block_adjust').eq('id', a.id).maybeSingle(),
    by ? null : personOf(a.id),
  ]);
  // the program adapted after a review or to their feedback, for this day (adapt.ts)
  const adj = readAdjust(pa?.block_adjust), day = isoDay(when), on = adj && weekOf(adj, day);
  if (items?.length) {
    const { error: exErr } = await supabase.from('workout_exercises').insert(forPerson(fitTime(items, pw, a.minutes), person).map((it) => {
      const x = adapted(it, pw.kind, day, adj);
      return { workout_id: wo.id, position: it.position, exercise_id: x.name === it.exercise_name ? it.exercise_id : null, exercise_name: x.name, group_label: it.group_label, notes: it.notes, target: x.target };
    }));
    if (exErr) {
      await supabase.from('workouts').delete().eq('id', wo.id);   // no half-made session left behind
      throw new Error(tr('The workout could not be saved. Check your connection and try again.'));
    }
  }
  if (on) await supabase.from('workouts').update({ coach_feedback: `${ADJUSTED}${describe(adj!)}.` }).eq('id', wo.id);
  await supabase.rpc('apply_next_adjust', { p_workout: wo.id });   // a lighter workout the coach asked for, if any
  return wo.id;
}

/** Every workout with its own date, on the days the athlete chose, and as long as the time they have. */
export function withDates<T extends { id: string; week: number; day: number | null; position?: number }>(a: { start_date: string; days?: number[] | null; minutes?: number | null }, list: T[]): (T & { on?: string })[] {
  const on = programDates(a.start_date, list, a.days ?? []);
  return list.map((w) => {
    const t = w as T & { notes?: string | null; title?: string; kind?: string; est_minutes?: number | null };
    const race = /^Wedstrijd op (\d+)-(\d+)-(\d{4})/.exec(t.notes ?? '');   // a race has its own date, whatever the training days are
    return { ...w, on: race ? `${race[3]}-${race[2].padStart(2, '0')}-${race[1].padStart(2, '0')}` : on.get(w.id), ...(t.title != null && t.kind && t.est_minutes ? { est_minutes: shownMinutes({ title: t.title, kind: t.kind, est_minutes: t.est_minutes }, a.minutes) } : {}) };
  });
}

/** The day a program workout falls on by default; the athlete can plan it on another day themselves. */
export function suggestedDay(startDate: string, pw: { week: number; day: number | null; on?: string }): Date {
  if (pw.on) return new Date(`${pw.on}T12:00`);
  const d = new Date(`${startDate}T12:00`);
  const mon = new Date(d); mon.setDate(d.getDate() - ((d.getDay() + 6) % 7));   // monday of the start week
  const out = new Date(mon); out.setDate(mon.getDate() + (pw.week - 1) * 7 + ((pw.day ?? 1) - 1));
  return out < d ? d : out;
}

/** The session that counts for each program workout: completed beats in progress beats planned; skipped last. */
export function sessionFor(linked: Linked[]): Map<string, Linked> {
  const rank: Record<string, number> = { completed: 4, in_progress: 3, planned: 2, skipped: 1 };
  const m = new Map<string, Linked>();
  for (const l of linked) {
    if (!l.plan_workout_id) continue;
    const had = m.get(l.plan_workout_id);
    if (!had || (rank[l.status] ?? 0) > (rank[had.status] ?? 0)) m.set(l.plan_workout_id, l);
  }
  return m;
}

/** Where an athlete stands in a program: workouts done, workouts due by today that are not done, and the total. */
export function programStatus(startDate: string, pws: { id: string; week: number; day: number | null; on?: string }[], linked: Linked[], today: Date): { done: number; behind: number; total: number } {
  const best = sessionFor(linked);
  let done = 0, behind = 0;
  for (const pw of pws) {
    const s = best.get(pw.id);
    if (s?.status === 'completed') { done++; continue; }
    // a planned session counts by its own date, otherwise by the program's default day
    const due = s?.status === 'planned' && s.scheduled_at ? new Date(s.scheduled_at) : suggestedDay(startDate, pw);
    if (due < new Date(today.getFullYear(), today.getMonth(), today.getDate()) && s?.status !== 'skipped') behind++;
  }
  return { done, behind, total: pws.length };
}

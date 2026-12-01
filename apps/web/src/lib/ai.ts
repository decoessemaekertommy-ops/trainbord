'use client';
import { expandDraft, type Draft } from '@trainbord/core/ai-draft';
import type { Kind } from './data';
import { isoDay } from './data';
import { supabase, userId } from './supabase';

// The AI assistant: ask the ai-program edge function for a draft, and save a reviewed draft as a program.
// The Anthropic key lives only in the edge function; the browser never sees it.

export type DraftRequest = { athlete_id: string | null; goal: string; weeks: number; days: number; minutes: number; kind: string; extra: string };
export type DraftReply = { id: string; draft: Draft } | { error: string; code?: string };

export async function requestDraft(r: DraftRequest): Promise<DraftReply> {
  const { data, error } = await supabase.functions.invoke('ai-program', { body: r });
  if (error) {
    let msg = 'The AI assistant could not be reached. Try again in a moment.', code: string | undefined;
    try { const body = await (error as { context?: Response }).context?.json(); if (body?.error) { msg = body.error; code = body.code; } } catch {}
    return { error: msg, code };
  }
  return data as DraftReply;
}

/** The Monday on or after a date (programs start on a Monday so week 1 day 1 is a Monday). */
export function mondayFrom(d: Date): Date {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() + ((8 - x.getDay()) % 7));
  return x;
}

type SaveOpts = { generationId: string; assignTo?: string; start?: Date; schedule?: { time: string } };

/**
 * Saves the draft as a program (plans + plan_workouts + plan_items). Optionally assigns it, and for an athlete
 * planning their own training also puts every session in the calendar. Nothing is left half-saved: on any error
 * the new program is deleted again (the rest cascades).
 */
export async function saveDraft(d: Draft, o: SaveOpts): Promise<{ planId: string; sessions: number }> {
  const rows = expandDraft(d);
  if (!rows.length) throw new Error('The draft has no sessions.');
  const me = await userId();
  const { data: plan, error } = await supabase.from('plans').insert({
    title: d.title.trim().slice(0, 120) || 'AI program', description: [d.summary, ...d.safety_notes.map((s) => `⚠ ${s}`)].filter(Boolean).join('\n\n').slice(0, 2000),
    kind: (rows[0].kind as Kind), duration_weeks: Math.max(...rows.map((r) => r.week)),
  }).select('id').single();
  if (error || !plan) throw new Error('The program could not be saved.');
  const undo = async (msg: string) => { await supabase.from('plans').delete().eq('id', plan.id); throw new Error(msg); };

  const { data: pws, error: pwErr } = await supabase.from('plan_workouts')
    .insert(rows.map((r) => ({ plan_id: plan.id, week: r.week, day: r.day, position: r.position, title: r.title, kind: r.kind, notes: r.notes, est_minutes: r.est_minutes }))).select('id, week, day');
  if (pwErr || !pws || pws.length !== rows.length) return undo('The program sessions could not be saved.');
  const idOf = new Map(pws.map((p) => [`${p.week}-${p.day}`, p.id]));
  const items = rows.flatMap((r) => r.items.map((i) => ({ ...i, plan_workout_id: idOf.get(`${r.week}-${r.day}`)! })));
  if (items.length) {
    const { error: iErr } = await supabase.from('plan_items').insert(items);
    if (iErr) return undo('The exercises could not be saved.');
  }

  let sessions = 0;
  if (o.assignTo) {
    const start = mondayFrom(o.start ?? new Date());
    const { data: as, error: aErr } = await supabase.from('plan_assignments')
      .insert({ plan_id: plan.id, athlete_id: o.assignTo, start_date: isoDay(start), assigned_by: me }).select('id').single();
    if (aErr || !as) return undo('The program could not be assigned.');
    if (o.schedule) {
      const [hh, mm] = o.schedule.time.split(':').map(Number);
      const when = (week: number, day: number) => { const x = new Date(start); x.setDate(x.getDate() + (week - 1) * 7 + day - 1); x.setHours(hh || 18, mm || 0, 0, 0); return x; };
      const { data: wos, error: wErr } = await supabase.from('workouts').insert(rows.map((r) => ({
        athlete_id: o.assignTo!, title: r.title, kind: r.kind, format: 'pt' as const, source: 'manual', scheduled_at: when(r.week, r.day).toISOString(),
        planned_minutes: r.est_minutes, plan_workout_id: idOf.get(`${r.week}-${r.day}`), assignment_id: as.id,
      }))).select('id, plan_workout_id');
      if (wErr || !wos) return undo('The sessions could not be put in the calendar.');
      const byPw = new Map(rows.map((r) => [idOf.get(`${r.week}-${r.day}`), r]));
      const ex = wos.flatMap((w) => (byPw.get(w.plan_workout_id!)?.items ?? []).map((i) => ({
        workout_id: w.id, position: i.position, exercise_name: i.exercise_name, notes: i.notes,
        target: Object.fromEntries(Object.entries({ sets: i.sets, reps_min: i.reps_min, reps_max: i.reps_max, rpe: i.rpe, rest_s: i.rest_s, duration_s: i.duration_s, distance_m: i.distance_m }).filter(([, x]) => x != null)),
      })));
      if (ex.length) {
        const { error: eErr } = await supabase.from('workout_exercises').insert(ex);
        if (eErr) { await supabase.from('workouts').delete().in('id', wos.map((w) => w.id)); return undo('The exercises could not be put in the calendar.'); }
      }
      sessions = wos.length;
    }
  }
  await supabase.from('ai_generations').update({ saved_plan_id: plan.id }).eq('id', o.generationId);
  return { planId: plan.id, sessions };
}

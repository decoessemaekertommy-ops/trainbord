'use client';
// Loads what the recovery plan needs for one person: their sessions of the last days, today's plan, the last
// check-in, the recovery flag of the last review, today's water and their weight. Everything read with their own
// rights; the review flag comes from a server function that returns only tired-or-not and why.
import { type Done, type Plan, recoveryPlan } from '@trainbord/core/fuel';
import { useEffect, useState } from 'react';
import { isoDay } from './data';
import { goalsFor } from './nutrition';
import { closedTitle } from '@/lib/coached';
import { supabase } from './supabase';

export function useRecoveryPlan(athleteId: string | null, readiness?: number | null): Plan | null {
  const [plan, setPlan] = useState<Plan | null>(null);
  useEffect(() => {
    if (!athleteId) return;
    let live = true;
    (async () => {
      const now = new Date(), today = isoDay(now);
      const from = new Date(now); from.setDate(from.getDate() - 10); from.setHours(0, 0, 0, 0);
      const end = new Date(now); end.setHours(23, 59, 59, 999);
      const start = new Date(now); start.setHours(0, 0, 0, 0);
      const [done, planned, ci, flag, water, goals, bm] = await Promise.all([
        supabase.from('workouts').select('title, kind, rpe, started_at, ended_at, scheduled_at, planned_minutes').eq('athlete_id', athleteId).eq('status', 'completed').gte('scheduled_at', from.toISOString()).limit(100),
        supabase.from('workouts').select('title, kind, planned_minutes, format, hidden_content').eq('athlete_id', athleteId).eq('status', 'planned').gte('scheduled_at', start.toISOString()).lte('scheduled_at', end.toISOString()).order('scheduled_at').limit(1).maybeSingle(),
        supabase.from('check_ins').select('week_start, sleep_quality, energy, soreness, stress').eq('athlete_id', athleteId).not('submitted_at', 'is', null).order('week_start', { ascending: false }).limit(1).maybeSingle(),
        supabase.rpc('my_recovery_flag'),
        supabase.from('water_tracking').select('ml').eq('athlete_id', athleteId).eq('day', today),
        goalsFor(athleteId, today).catch(() => null),
        supabase.from('body_metrics').select('weight_kg').eq('athlete_id', athleteId).not('weight_kg', 'is', null).order('measured_on', { ascending: false }).limit(1).maybeSingle(),
      ]);
      if (!live) return;
      const list: Done[] = (done.data ?? []).map((w) => {
        const s = new Date(w.started_at ?? w.scheduled_at ?? Date.now());
        const min = w.started_at && w.ended_at ? Math.round((new Date(w.ended_at).getTime() - s.getTime()) / 60e3) : w.planned_minutes ?? 45;
        return { day: isoDay(s), minutes: Math.max(0, Math.min(600, min)), kind: w.kind, rpe: w.rpe == null ? null : Number(w.rpe), title: w.title };
      });
      const c = ci.data && (now.getTime() - new Date(`${ci.data.week_start}T12:00`).getTime()) < 14 * 864e5 ? ci.data : null;   // a check-in older than two weeks says little about today
      const f = (flag.data ?? [])[0];
      setPlan(recoveryPlan({
        today, done: list, readiness: readiness ?? null,
        planned: planned.data ? { kind: planned.data.kind, title: closedTitle(planned.data).title, minutes: planned.data.planned_minutes } : null,
        feel: c ? { sleep: c.sleep_quality, energy: c.energy, soreness: c.soreness, stress: c.stress } : null,
        review: f ? { tired: f.tired, reasons: f.reasons } : null,
        water: { ml: (water.data ?? []).reduce((a, r) => a + r.ml, 0), goal: goals?.water_ml ?? null },
        weightKg: bm.data?.weight_kg == null ? null : Number(bm.data.weight_kg),
      }));
    })();
    return () => { live = false; };
  }, [athleteId, readiness]);
  return plan;
}

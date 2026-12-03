'use client';
// The coach's view of the week: per athlete how they felt the last days, where they stand in their program,
// whether this week's check-in is in and when they last trained. Athletes who need attention come first.
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { weekStart } from '@trainbord/core';
import { readinessScore } from '@trainbord/core/recovery';
import { isoDay, myAthletes } from '@/lib/data';
import { hm } from '@/lib/health';
import { type Linked, programStatus } from '@/lib/program';
import { supabase } from '@/lib/supabase';

type Row = {
  link: string; name: string;
  days: { day: string; score: number | null }[];            // oldest first, 7 days ending today
  program: { title: string; done: number; behind: number; total: number } | null;
  checkIn: boolean;
  last: string | null;                                       // iso time of the last completed session
  watch: { sleep_minutes: number | null; resting_hr: number | null; hrv_ms: number | null } | null;   // newest day from the watch
};

const LOW = 45;

function lastDays(n: number): string[] {
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); out.push(isoDay(d)); }
  return out;
}

function ago(iso: string | null): string {
  if (!iso) return 'No sessions yet';
  const days = Math.floor((new Date(isoDay(new Date())).getTime() - new Date(isoDay(new Date(iso))).getTime()) / 864e5);
  return `Trained ${days <= 0 ? 'today' : days === 1 ? 'yesterday' : `${days} days ago`}`;
}

const tone = (s: number | null) => (s == null ? 'bg-line' : s >= 70 ? 'bg-turf' : s >= LOW ? 'bg-lane' : 'bg-danger');

export function CoachOverview() {
  const [rows, setRows] = useState<Row[] | null>(null);

  useEffect(() => {
    let live = true;
    (async () => {
      const athletes = await myAthletes();
      if (!athletes.length) { if (live) setRows([]); return; }
      const ids = athletes.map((a) => a.athlete);
      const days = lastDays(7);
      const [ready, assigns, checks, sessions, watch] = await Promise.all([
        supabase.from('readiness').select('athlete_id, day, sleep_hours, sleep_quality, energy, soreness, stress').in('athlete_id', ids).gte('day', days[0]),
        supabase.from('plan_assignments').select('id, athlete_id, plan_id, start_date, plans(title)').in('athlete_id', ids).eq('status', 'active').order('start_date', { ascending: false }),
        supabase.from('check_ins').select('coach_athlete_id').in('coach_athlete_id', athletes.map((a) => a.link)).eq('week_start', weekStart(new Date())).not('submitted_at', 'is', null),
        supabase.from('workouts').select('athlete_id, scheduled_at, ended_at').in('athlete_id', ids).eq('status', 'completed').order('scheduled_at', { ascending: false }).limit(500),
        supabase.from('health_daily').select('athlete_id, day, sleep_minutes, resting_hr, hrv_ms').in('athlete_id', ids).gte('day', days[5]).order('day', { ascending: false }),
      ]);
      const as = assigns.data ?? [];
      const [pws, linked] = as.length ? await Promise.all([
        supabase.from('plan_workouts').select('id, plan_id, week, day').in('plan_id', as.map((a) => a.plan_id)).then((r) => r.data ?? []),
        supabase.from('workouts').select('id, plan_workout_id, status, scheduled_at, assignment_id').in('assignment_id', as.map((a) => a.id)).then((r) => r.data ?? []),
      ]) : [[], []];

      const checked = new Set((checks.data ?? []).map((c) => c.coach_athlete_id));
      const out: Row[] = athletes.map((a) => {
        const mine = (ready.data ?? []).filter((r) => r.athlete_id === a.athlete);
        const current = as.find((x) => x.athlete_id === a.athlete);   // newest active program
        let program: Row['program'] = null;
        if (current) {
          const st = programStatus(current.start_date, pws.filter((p) => p.plan_id === current.plan_id).map((p) => ({ id: p.id, week: p.week ?? 1, day: p.day })),
            linked.filter((l) => l.assignment_id === current.id) as Linked[], new Date());
          program = { title: current.plans?.title ?? 'Program', ...st };
        }
        const last = (sessions.data ?? []).find((s) => s.athlete_id === a.athlete);
        return {
          link: a.link, name: a.name,
          days: days.map((d) => { const r = mine.find((m) => m.day === d); return { day: d, score: r ? readinessScore(r) : null }; }),
          program, checkIn: checked.has(a.link), last: last ? (last.ended_at ?? last.scheduled_at) : null,
          watch: (watch.data ?? []).find((h) => h.athlete_id === a.athlete) ?? null,
        };
      });
      if (live) setRows(out.sort((x, y) => attention(y) - attention(x) || x.name.localeCompare(y.name)));
    })();
    return () => { live = false; };
  }, []);

  if (rows && !rows.length) return null;

  return (
    <section className="mt-12">
      <h2 className="text-[28px]">Athletes this week</h2>
      <p className="mt-1 text-muted">How they felt the last 7 days, where they are in their program and whether the check-in is in. Who needs attention comes first.</p>
      {!rows ? <p className="mt-4 text-muted">Loading athletes…</p> : (
        <ul className="mt-4 divide-y divide-line rounded-lg border border-line bg-surface">
          {rows.map((r) => {
            const today = r.days[r.days.length - 1].score;
            const flags = [
              today != null && today < LOW && 'Low readiness today',
              r.program && r.program.behind > 0 && `${r.program.behind} behind`,
            ].filter(Boolean) as string[];
            return (
              <li key={r.link} className="grid gap-3 p-4 sm:grid-cols-[minmax(140px,1.2fr)_auto_1.4fr_auto_auto] sm:items-center sm:gap-6">
                <div>
                  <Link href={`/app/athletes/view?id=${r.link}`} className="font-semibold underline-offset-4 hover:underline">{r.name}</Link>
                  {flags.length > 0 && <p className="text-sm font-semibold text-danger">{flags.join(', ')}</p>}
                  {r.watch && (
                    <p className="text-xs text-muted" title="From the athlete's watch">
                      {[r.watch.sleep_minutes && `Sleep ${hm(r.watch.sleep_minutes)}`, r.watch.resting_hr && `RHR ${r.watch.resting_hr}`, r.watch.hrv_ms && `HRV ${r.watch.hrv_ms} ms`].filter(Boolean).join(' · ')}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-1" aria-label={`Readiness last 7 days: ${r.days.map((d) => d.score ?? 'none').join(', ')}`}>
                  {r.days.map((d, i) => (
                    <span key={d.day} title={`${new Date(`${d.day}T12:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric' })}: ${d.score ?? 'no check'}`}
                      className={`block rounded-full ${tone(d.score)} ${i === r.days.length - 1 ? 'size-4' : 'size-3'}`} />
                  ))}
                  <span className="figure ml-2 w-8 text-sm">{today ?? '–'}</span>
                </div>
                <div className="min-w-0 text-sm">
                  {r.program ? (
                    <>
                      <p className="truncate">{r.program.title}</p>
                      <div className="mt-1 flex items-center gap-2">
                        <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
                          <span className="block h-full rounded-full bg-ember" style={{ width: `${r.program.total ? (r.program.done / r.program.total) * 100 : 0}%` }} />
                        </span>
                        <span className="text-muted">{r.program.done}/{r.program.total}</span>
                      </div>
                    </>
                  ) : <p className="text-muted">No program</p>}
                </div>
                <p className="text-sm">{r.checkIn ? <span className="text-turf">Check-in in</span> : <span className="text-muted">No check-in yet</span>}</p>
                <p className="text-sm text-muted">{ago(r.last)}</p>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/** Higher means look at this athlete first. */
function attention(r: Row): number {
  const today = r.days[r.days.length - 1].score;
  return (today != null && today < LOW ? 4 : 0) + Math.min(3, r.program?.behind ?? 0) + (r.checkIn ? 0 : 0.5);
}

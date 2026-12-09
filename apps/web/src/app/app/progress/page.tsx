'use client';
import { bestPerDay, kmPerWeek, sessionsPerWeek, weekStreak } from '@trainbord/core/stats';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useMemo, useState } from 'react';
import { Line, StackedColumns, Stat } from '@/components/charts';
import { myAthleteId } from '@/lib/nutrition';
import { useRole } from '@/lib/role';
import { supabase } from '@/lib/supabase';
import { TestsCard } from '@/components/test-results';
import { isoDay } from '@/lib/data';

// Progress of one athlete: the athlete's own (no parameter) or, for a coach, ?c=<coach-athlete link>.
// Each chart answers one question and keeps its own unit; nothing from different sports is mixed.

const WEEKS = 12;
type W = { id: string; kind: string; at: string; dist: number | null; time: number | null };
type Pt = { at: string; value: number; name: string };
type Data = { now: number; name: string; athlete: string; workouts: W[]; e1rm: Pt[]; weight: { at: string; value: number }[]; waist: { at: string; value: number }[] };

const short = (d: string) => new Date(d.length === 10 ? `${d}T12:00` : d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const long = (d: string) => new Date(d.length === 10 ? `${d}T12:00` : d).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'long' });
const pace = (min: number) => `${Math.floor(min)}:${String(Math.round((min % 1) * 60)).padStart(2, '0')}`;

export default function Page() {
  return <Suspense fallback={<p className="text-muted">Loading progress…</p>}><Progress /></Suspense>;
}

function Progress() {
  const link = useSearchParams().get('c');
  const coach = useRole() === 'coach';
  const [d, setD] = useState<Data | null>(null);
  const [error, setError] = useState('');
  const [lift, setLift] = useState('');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        let athlete: string, name = '';
        if (link) {
          const { data } = await supabase.from('coach_athletes').select('athlete_id, athletes(first_name, last_name)').eq('id', link).single();
          if (!data) throw new Error('This athlete could not be found.');
          athlete = data.athlete_id; name = `${data.athletes?.first_name ?? ''} ${data.athletes?.last_name ?? ''}`.trim();
        } else athlete = await myAthleteId();
        const now = Date.now(), since = new Date(now - 26 * 7 * 864e5).toISOString();
        const [wo, sets, bm, ci] = await Promise.all([
          supabase.from('workouts').select('id, kind, started_at, scheduled_at, run_metrics(distance_m, moving_time_s), workout_sets(distance_m, duration_s, completed)')
            .eq('athlete_id', athlete).eq('status', 'completed').gte('scheduled_at', since).limit(1000),
          supabase.from('workout_sets').select('e1rm_kg, completed_at, workout_exercises!inner(exercise_name), workouts!inner(athlete_id, started_at, scheduled_at)')
            .eq('workouts.athlete_id', athlete).eq('completed', true).not('e1rm_kg', 'is', null).limit(3000),
          supabase.from('body_metrics').select('measured_on, weight_kg, extra').eq('athlete_id', athlete).order('measured_on').limit(400),
          supabase.from('check_ins').select('week_start, bodyweight_kg').eq('athlete_id', athlete).not('bodyweight_kg', 'is', null).limit(200),
        ]);
        if (wo.error) throw new Error('Your progress could not be loaded. Reload the page to try again.');
        type WRow = { id: string; kind: string; started_at: string | null; scheduled_at: string | null; run_metrics: { distance_m: number; moving_time_s: number } | null; workout_sets: { distance_m: number | null; duration_s: number | null; completed: boolean }[] };
        const workouts = ((wo.data ?? []) as unknown as WRow[]).map((w) => {
          const done = w.workout_sets.filter((s) => s.completed);
          const setDist = done.reduce((n, s) => n + Number(s.distance_m ?? 0), 0);
          return { id: w.id, kind: w.kind, at: w.started_at ?? w.scheduled_at ?? '', dist: w.run_metrics ? Number(w.run_metrics.distance_m) : setDist || null, time: w.run_metrics?.moving_time_s ?? null };
        }).filter((w) => w.at);
        type SRow = { e1rm_kg: number; completed_at: string | null; workout_exercises: { exercise_name: string }; workouts: { started_at: string | null; scheduled_at: string | null } };
        const e1rm = ((sets.data ?? []) as unknown as SRow[]).map((s) => ({ name: s.workout_exercises.exercise_name, value: Number(s.e1rm_kg), at: s.workouts.started_at ?? s.workouts.scheduled_at ?? s.completed_at ?? '' })).filter((p) => p.at);
        const waist = (bm.data ?? []).map((r) => ({ at: r.measured_on, value: Number((r.extra as { waist_cm?: number } | null)?.waist_cm ?? 0) })).filter((r) => r.value > 0);
        const weight = [...(bm.data ?? []).filter((r) => r.weight_kg != null).map((r) => ({ at: r.measured_on, value: Number(r.weight_kg) })), ...(ci.data ?? []).map((r) => ({ at: r.week_start, value: Number(r.bodyweight_kg) }))];
        if (live) setD({ now, name, athlete, workouts, e1rm, weight, waist });
      } catch (e) { if (live) setError(e instanceof Error ? e.message : 'Your progress could not be loaded.'); }
    })();
    return () => { live = false; };
  }, [link, reload]);

  const v = useMemo(() => {
    if (!d) return null;
    const now = new Date(d.now);
    const perWeek = sessionsPerWeek(d.workouts.map((w) => ({ at: w.at, kind: w.kind })), WEEKS, now);
    const streak = weekStreak(perWeek.map((r) => ({ week: r.week, total: r.strength + r.run + r.other })));
    const last4 = perWeek.slice(-4).reduce((n, r) => n + r.strength + r.run + r.other, 0);
    const counts = new Map<string, number>();
    for (const p of d.e1rm) counts.set(p.name, (counts.get(p.name) ?? 0) + 1);
    const lifts = [...counts].sort((a, b) => b[1] - a[1]).map(([n]) => n);
    const runs = d.workouts.filter((w) => w.kind === 'run' && w.dist);
    const km = kmPerWeek(runs.map((r) => ({ at: r.at, m: r.dist! })), WEEKS, now);
    const paces = runs.filter((r) => r.time && r.dist! >= 1000).sort((a, b) => a.at.localeCompare(b.at)).map((r) => ({ at: r.at, value: r.time! / 60 / (r.dist! / 1000) }));
    const weight = bestPerDay(d.weight.map((w) => ({ at: w.at, value: -w.value }))).map((p) => ({ day: p.day, value: -p.value }));   // one per day
    return { perWeek, streak, last4, lifts, km, paces, weight, hasRuns: runs.length > 0 };
  }, [d]);

  if (error) return <p role="alert" className="text-danger">{error}</p>;
  if (!d || !v) return <p className="text-muted">Loading progress…</p>;
  const shown = lift || v.lifts[0] || '';
  const liftPts = bestPerDay(d.e1rm.filter((p) => p.name === shown));
  const best = liftPts.length ? Math.max(...liftPts.map((p) => p.value)) : 0;

  return (
    <>
      <title>{`Progress${d.name ? ` · ${d.name}` : ''} · Trainbord`}</title>
      {link && coach && <Link href={`/app/athletes/view?id=${link}`} className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline">← {d.name}</Link>}
      <h1 className="mt-2 text-[clamp(40px,5vw,56px)]">{d.name ? `${d.name.split(' ')[0]}'s progress` : 'Progress'}</h1>

      <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Stat value={String(v.last4)} label="Sessions, last 4 weeks" />
        <Stat value={String(v.streak)} label="Weeks in a row" note={v.streak ? 'with at least one session' : 'Train this week to start a streak'} />
        <Stat value={best ? `${String(Math.round(best * 10) / 10).replace('.', ',')} kg` : '–'} label={shown ? `Best estimated 1RM, ${shown}` : 'Best estimated 1RM'} />
      </div>

      <div className="mt-10 grid grid-cols-1 gap-10 xl:grid-cols-2">
        <Card title="Sessions per week" sub={`Finished sessions over the last ${WEEKS} weeks, by discipline.`}>
          {d.workouts.length ? (
            <StackedColumns title="Sessions per week" unit="sessions"
              series={[{ key: 'strength', label: 'Strength', color: 'var(--ember)' }, { key: 'run', label: 'Running', color: 'var(--lane)' }, { key: 'other', label: 'Hybrid and other', color: 'var(--turf)' }]}
              data={v.perWeek.map((r) => ({ label: short(r.week), long: `Week of ${long(r.week)}`, values: { strength: r.strength, run: r.run, other: r.other } }))} />
          ) : <Empty>Finish a session to see your weeks fill up.</Empty>}
        </Card>

        <Card title="Strength" sub="Estimated 1RM per session, from the heaviest logged set." action={v.lifts.length > 1 && (
          <label className="text-sm"><span className="sr-only">Exercise</span>
            <select value={shown} onChange={(e) => setLift(e.target.value)} className="field min-h-9 py-1">{v.lifts.map((l) => <option key={l}>{l}</option>)}</select>
          </label>
        )}>
          {liftPts.length ? (
            <Line title={`Estimated 1RM, ${shown}`} unit="kg" color="var(--ember)" points={liftPts.map((p) => ({ x: short(p.day), long: long(p.day), y: p.value }))} />
          ) : <Empty>Log weights and reps on the workout page; the estimated 1RM appears here.</Empty>}
        </Card>

        {v.hasRuns && (
          <Card title="Running distance" sub={`Kilometres per week over the last ${WEEKS} weeks.`}>
            <StackedColumns title="Running distance per week" unit="km" series={[{ key: 'km', label: 'Kilometres', color: 'var(--lane)' }]}
              data={v.km.map((r) => ({ label: short(r.week), long: `Week of ${long(r.week)}`, values: { km: r.km } }))} />
          </Card>
        )}
        {v.paces.length > 0 && (
          <Card title="Running pace" sub="Average pace per run. Lower is faster.">
            <Line title="Average pace" unit="min/km" color="var(--lane)" lowerIsBetter format={pace}
              points={v.paces.map((p) => ({ x: short(p.at), long: long(p.at), y: Math.round(p.value * 100) / 100 }))} />
          </Card>
        )}

        <Card title="Body weight" sub="From measurements and weekly check-ins.">
          {v.weight.length ? (
            <Line title="Body weight" unit="kg" color="var(--turf)" points={v.weight.map((p) => ({ x: short(p.day), long: long(p.day), y: p.value }))} />
          ) : <Empty>Add a measurement below, or your weight in the weekly check-in, to follow it here.</Empty>}
          {d.waist.length > 1 && (
            <div className="mt-6">
              <h3 className="text-lg">Waist</h3>
              <Line title="Waist" unit="cm" color="var(--lane)" points={d.waist.map((p) => ({ x: short(p.at), long: long(p.at), y: p.value }))} />
            </div>
          )}
          <Measure athleteId={d.athlete} onSaved={() => setReload((x) => x + 1)} />
        </Card>

        <TestsCard athleteId={d.athlete} />
      </div>
    </>
  );
}

function Card({ title, sub, action, children }: { title: string; sub: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="min-w-0 rounded-lg border border-line bg-surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h2 className="text-[26px]">{title}</h2><p className="text-sm text-muted">{sub}</p></div>
        {action}
      </div>
      {children}
    </section>
  );
}
const Empty = ({ children }: { children: React.ReactNode }) => <p className="mt-6 rounded-md border border-dashed border-line px-4 py-8 text-center text-sm text-muted">{children}</p>;

/** Add a body measurement: weight and waist; either is enough. */
function Measure({ athleteId, onSaved }: { athleteId: string; onSaved: () => void }) {
  const [open, setOpen] = useState(false);
  const [kg, setKg] = useState('');
  const [waist, setWaist] = useState('');
  const [state, setState] = useState('');
  const num = (t: string) => (t.trim() ? Number(t.replace(',', '.')) : null);
  async function save() {
    const w = num(kg), c = num(waist);
    if (w == null && c == null) return setState('Fill in your weight, your waist or both.');
    if (w != null && !(w >= 20 && w <= 400)) return setState('Weight is between 20 and 400 kg.');
    if (c != null && !(c >= 30 && c <= 250)) return setState('Waist is between 30 and 250 cm.');
    setState('Saving…');
    const { error } = await supabase.from('body_metrics').insert({ athlete_id: athleteId, measured_on: isoDay(new Date()), weight_kg: w, extra: c != null ? { waist_cm: c } : {} });
    if (error) return setState('Not saved. Try again.');
    setKg(''); setWaist(''); setOpen(false); setState(''); onSaved();
  }
  if (!open) return <button onClick={() => setOpen(true)} className="mt-5 text-sm font-semibold underline underline-offset-4">Add a measurement</button>;
  return (
    <form action={save} className="mt-5 flex flex-wrap items-end gap-3">
      <label className="block"><span className="mb-1 block text-sm font-semibold">Weight (kg)</span><input value={kg} onChange={(e) => setKg(e.target.value)} inputMode="decimal" className="field min-h-10 w-28" /></label>
      <label className="block"><span className="mb-1 block text-sm font-semibold">Waist (cm)</span><input value={waist} onChange={(e) => setWaist(e.target.value)} inputMode="decimal" className="field min-h-10 w-28" /></label>
      <button className="btn btn-primary min-h-10">Save</button>
      <button type="button" onClick={() => setOpen(false)} className="btn btn-quiet min-h-10">Cancel</button>
      <span className="w-full text-sm text-muted" aria-live="polite">{state}</span>
    </form>
  );
}

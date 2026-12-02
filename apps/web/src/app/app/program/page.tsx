'use client';
import { byProgramOrder, programWeek } from '@trainbord/core/progress';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { programMd } from '@trainbord/core/obsidian';
import { ObsidianButton } from '@/components/obsidian';
import { isoDay, kindBar } from '@/lib/data';
import { type Assignment, type Linked, type PlanWorkout, sessionFor, startProgramWorkout, suggestedDay } from '@/lib/program';
import { supabase } from '@/lib/supabase';

// An athlete's assigned program: every week and workout, what is done, and a Start button for each workout.

type Plan = { title: string; description: string; duration_weeks: number | null };
type Data = { today: string; a: Assignment; plan: Plan; workouts: PlanWorkout[]; linked: Linked[] };
const DAY = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function Page() {
  return <Suspense fallback={<p className="text-muted">Loading program…</p>}><Program /></Suspense>;
}

function Program() {
  const id = useSearchParams().get('a') ?? '';
  const router = useRouter();
  const [d, setD] = useState<Data | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [open, setOpen] = useState<number | null>(null);

  useEffect(() => {
    let live = true;
    (async () => {
      const { data: a } = await supabase.from('plan_assignments').select('id, plan_id, start_date, assigned_by, plans(title, description, duration_weeks)').eq('id', id).maybeSingle();
      if (!a?.plans) { if (live) setError('This program was not found or is no longer assigned to you.'); return; }
      const [w, l] = await Promise.all([
        supabase.from('plan_workouts').select('id, week, day, position, title, kind, est_minutes, notes').eq('plan_id', a.plan_id),
        supabase.from('workouts').select('id, plan_workout_id, status, scheduled_at').eq('assignment_id', a.id),
      ]);
      if (!live) return;
      const { plans, ...rest } = a;
      setD({ today: isoDay(new Date()), a: rest as Assignment, plan: plans as Plan, workouts: ((w.data ?? []) as PlanWorkout[]).sort(byProgramOrder), linked: (l.data ?? []) as Linked[] });
    })();
    return () => { live = false; };
  }, [id]);

  if (error) return <p role="alert" className="text-danger">{error} <Link href="/app" className="underline">Back to home</Link></p>;
  if (!d) return <p className="text-muted">Loading program…</p>;

  const by = sessionFor(d.linked);
  const done = d.workouts.filter((w) => by.get(w.id)?.status === 'completed').length;
  const next = d.workouts.find((w) => !['completed', 'skipped'].includes(by.get(w.id)?.status ?? ''));
  const weeks = [...new Set(d.workouts.map((w) => w.week))];
  const nowWeek = programWeek(d.a.start_date, d.today, d.plan.duration_weeks);
  const shown = open ?? (next?.week ?? nowWeek ?? 1);
  const perWeek = d.workouts.filter((w) => w.week === weeks[0]).length;

  async function start(w: PlanWorkout) {
    setBusy(w.id); setError('');
    try { router.push(`/app/workout?id=${await startProgramWorkout(d!.a, w, by.get(w.id))}`); }
    catch (e) { setBusy(''); setError((e as Error).message); }
  }

  return (
    <div className="max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/app" className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline">← Home</Link>
        <ObsidianButton small sub="Programs" title={d.plan.title} build={async () => {
          const { data: items } = await supabase.from('plan_items').select('plan_workout_id, position, exercise_name, notes, sets, reps_min, reps_max, load_kg, load_pct_1rm, rpe, rest_s, duration_s, distance_m, pace_s_per_km')
            .in('plan_workout_id', d.workouts.map((w) => w.id));
          return programMd({ title: d.plan.title, description: d.plan.description, weeks: d.plan.duration_weeks, perWeek,
            workouts: d.workouts.map((w) => ({ week: w.week, day: w.day, title: w.title + (by.get(w.id)?.status === 'completed' ? ' ✓' : ''), kind: w.kind, minutes: w.est_minutes, notes: w.notes,
              items: (items ?? []).filter((i) => i.plan_workout_id === w.id).sort((x, y) => x.position - y.position).map((i) => ({ name: i.exercise_name, target: i, notes: i.notes })) })) });
        }} />
      </div>
      <h1 className="mt-4 text-[clamp(36px,5vw,56px)]">{d.plan.title}</h1>
      <p className="mt-1 text-muted">
        {d.plan.duration_weeks ? `${d.plan.duration_weeks} weeks · ` : ''}{perWeek}× per week
        {nowWeek >= 1 && d.plan.duration_weeks && nowWeek <= d.plan.duration_weeks ? ` · you are in week ${nowWeek}` : ''}
      </p>
      <div className="mt-4 max-w-md">
        <div className="h-2 rounded-full bg-raised" aria-hidden="true"><div className="h-full rounded-full bg-turf" style={{ width: `${d.workouts.length ? (done / d.workouts.length) * 100 : 0}%` }} /></div>
        <p className="mt-1 text-sm text-muted">{done} of {d.workouts.length} workouts done</p>
      </div>

      {next ? (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-lg bg-ember px-6 py-5 text-white">
          <p className="text-lg"><span className="font-semibold">Next:</span> week {next.week}{next.day ? `, ${DAY[next.day - 1]}` : ''} · {next.title}{next.est_minutes ? ` · ${next.est_minutes} min` : ''}</p>
          <button onClick={() => start(next)} disabled={!!busy} className="btn bg-white text-[#111418] hover:bg-white/90">
            {busy === next.id ? 'Starting…' : by.get(next.id) ? 'Continue' : 'Start workout'}
          </button>
        </div>
      ) : <p className="mt-6 rounded-lg border border-line bg-surface px-5 py-4 font-semibold">Program finished. Well done!</p>}
      {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}

      {d.plan.description && <p className="mt-6 max-w-[70ch] whitespace-pre-wrap text-muted">{d.plan.description}</p>}

      <h2 className="mt-10 text-[28px]">Weeks</h2>
      <p className="mt-1 text-sm text-muted">Your program is in your <Link href="/app/calendar" className="underline underline-offset-4">calendar</Link>: plan each workout on a day and time that suit you, or start it right away. Doing them in order works best.</p>
      <div className="mt-4 flex flex-wrap gap-1.5" role="tablist" aria-label="Week">
        {weeks.map((wk) => {
          const list = d.workouts.filter((w) => w.week === wk);
          const all = list.every((w) => by.get(w.id)?.status === 'completed');
          return (
            <button key={wk} role="tab" aria-selected={wk === shown} onClick={() => setOpen(wk)}
              className={`min-h-10 min-w-10 rounded-md border px-3 text-sm tabular-nums ${wk === shown ? 'border-ink bg-ink text-surface' : 'border-line bg-surface hover:border-muted'}`}>
              {wk}{all ? ' ✓' : ''}
            </button>
          );
        })}
      </div>
      <ul className="mt-4 divide-y divide-line rounded-lg border border-line bg-surface" role="tabpanel" aria-label={`Week ${shown}`}>
        {d.workouts.filter((w) => w.week === shown).map((w) => {
          const s = by.get(w.id);
          const label = s?.status === 'completed' ? 'Done' : s?.status === 'in_progress' ? 'In progress' : s?.status === 'planned' ? 'Planned' : s?.status === 'skipped' ? 'Skipped' : '';
          return (
            <li key={w.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
              <span className={`h-10 w-1 shrink-0 rounded-full ${kindBar[w.kind]}`} aria-hidden="true" />
              <span className="w-10 shrink-0 text-sm text-muted">{w.day ? DAY[w.day - 1] : ''}</span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{w.title}</span>
                <span className="block text-sm text-muted">{[w.est_minutes && `${w.est_minutes} min`, label, s?.status === 'planned' && s.scheduled_at && new Date(s.scheduled_at).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })].filter(Boolean).join(' · ')}</span>
              </span>
              {(!s || s.status === 'skipped') && (
                <Link href={`/app/calendar?w=${isoDay(suggestedDay(d.a.start_date, w))}`} className="btn btn-quiet">Plan</Link>
              )}
              {s?.status === 'completed'
                ? <Link href={`/app/workout?id=${s.id}`} className="btn btn-quiet">View</Link>
                : <button onClick={() => start(w)} disabled={!!busy} className="btn btn-quiet">{busy === w.id ? 'Starting…' : s && s.status !== 'skipped' ? 'Continue' : 'Start'}</button>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

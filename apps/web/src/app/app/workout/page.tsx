'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { type Target, clock, prescription, sections } from '@trainbord/core/workout';
import { type Kind, formatLabel, fullName, kindBorder, kinds } from '@/lib/data';
import { useRole } from '@/lib/role';
import { supabase } from '@/lib/supabase';

// One session, readable at a glance: what, when, for whom, from which program, and per exercise the
// target as big figures. Opened from the calendar by coach and athlete; prints cleanly for the gym floor.

type Set = { position: number; reps: number | null; load_kg: number | null; duration_s: number | null; distance_m: number | null; completed: boolean };
type Ex = { id: string; position: number; exercise_name: string; notes: string; target: Target; workout_sets: Set[] };
type Person = { first_name: string; last_name: string };
type W = {
  id: string; title: string; kind: Kind; format: string; status: string; scheduled_at: string | null; planned_minutes: number;
  group_id: string | null; notes: string; athletes: Person | null; workout_exercises: Ex[];
  plan_workouts: { plan_id: string; week: number; day: number | null; title: string; notes: string; plans: { title: string; duration_weeks: number | null } | null } | null;
};

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const SECTION = { warmup: 'Warm-up', main: 'Main part', cooldown: 'Cool-down' } as const;
const STATUS: Record<string, string> = { planned: 'Planned', in_progress: 'Running', completed: 'Done', skipped: 'Skipped' };

export default function Page() {
  return <Suspense fallback={<p className="text-muted">Loading workout…</p>}><Workout /></Suspense>;
}

function Workout() {
  const id = useSearchParams().get('id') ?? '';
  const coach = useRole() === 'coach';
  const [w, setW] = useState<W | null>(null);
  const [people, setPeople] = useState<string[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    let live = true;
    (async () => {
      const { data, error } = await supabase.from('workouts')
        .select('id, title, kind, format, status, scheduled_at, planned_minutes, group_id, notes, athletes(first_name, last_name), '
          + 'workout_exercises(id, position, exercise_name, notes, target, workout_sets(position, reps, load_kg, duration_s, distance_m, completed)), '
          + 'plan_workouts(plan_id, week, day, title, notes, plans(title, duration_weeks))')
        .eq('id', id).maybeSingle();
      if (!live) return;
      if (error || !data) return setError('This workout could not be found. It may have been deleted.');
      const wo = data as unknown as W;
      setW(wo);
      if (wo.group_id) {
        const { data: all } = await supabase.from('workouts').select('athletes(first_name, last_name)').eq('group_id', wo.group_id);
        if (live) setPeople(((all ?? []) as unknown as { athletes: Person | null }[]).map((x) => fullName(x.athletes)).sort());
      } else setPeople([fullName(wo.athletes)]);
    })();
    return () => { live = false; };
  }, [id]);

  if (error) return <p role="alert" className="text-danger">{error} <Link href="/app/calendar" className="underline">Back to the calendar</Link></p>;
  if (!w) return <p className="text-muted">Loading workout…</p>;

  const start = w.scheduled_at ? new Date(w.scheduled_at) : null;
  const end = start ? new Date(start.getTime() + w.planned_minutes * 60e3) : null;
  const t = (d: Date) => d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  const pw = w.plan_workouts;
  const ex = w.workout_exercises;
  const totalSets = ex.reduce((n, e) => n + (e.target.sets ?? 0), 0);
  let no = 0;

  return (
    <article className="max-w-[860px]">
      <div className="flex items-center justify-between gap-4 print:hidden">
        <Link href={start ? `/app/calendar?w=${mondayKey(start)}` : '/app/calendar'} className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline">← Calendar</Link>
        <button onClick={() => window.print()} className="btn btn-quiet min-h-9 px-3 text-sm">Print</button>
      </div>

      <header className={`mt-6 border-l-4 pl-5 ${kindBorder[w.kind]}`}>
        <p className="text-sm text-muted">
          {kinds.find((k) => k.v === w.kind)?.l} · {formatLabel(w.format)} · <span className={w.status === 'completed' ? 'text-turf' : ''}>{STATUS[w.status] ?? w.status}</span>
        </p>
        <h1 className="mt-2 text-[clamp(2.25rem,6vw,3.75rem)] uppercase">{w.title}</h1>
        {start && end && (
          <p className="mt-3 text-lg">
            {start.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })} · {t(start)}–{t(end)}
            <span className="text-muted"> · {w.planned_minutes} min</span>
          </p>
        )}
        <p className="mt-1 text-muted">{people.join(', ')}</p>
        {pw?.plans && (
          <p className="mt-3 text-sm">
            {coach ? <Link href={`/app/programs/edit?id=${pw.plan_id}`} className="font-semibold underline-offset-4 hover:underline">{pw.plans.title}</Link> : <span className="font-semibold">{pw.plans.title}</span>}
            <span className="text-muted"> · Week {pw.week}{pw.plans.duration_weeks ? ` of ${pw.plans.duration_weeks}` : ''}{pw.day ? ` · ${DAYS[pw.day - 1]}` : ''}</span>
          </p>
        )}
      </header>

      {(pw?.notes || w.notes) && (
        <div className="mt-6 space-y-2 rounded-md bg-raised px-5 py-4">
          {pw?.notes && <p>{pw.notes}</p>}
          {w.notes && <p>{w.notes}</p>}
        </div>
      )}

      {ex.length > 0 && (
        <dl className="mt-8 flex flex-wrap gap-x-10 gap-y-3">
          <Stat value={ex.length} label={ex.length === 1 ? 'exercise' : 'exercises'} />
          {totalSets > 0 && <Stat value={totalSets} label="sets" />}
          <Stat value={w.planned_minutes} label="minutes" />
        </dl>
      )}

      {!ex.length ? (
        <p className="mt-10 rounded-md border border-dashed border-line px-5 py-8 text-center text-muted">
          {coach ? 'This session has no exercises. Plan it from a program to fill it in.' : 'Your coach has not added exercises to this session yet.'}
        </p>
      ) : sections(ex).map((s) => (
        <section key={s.key} className="mt-10 break-inside-avoid">
          <h2 className="border-b border-line pb-2 text-xl uppercase text-muted">{SECTION[s.key]}</h2>
          <ol>
            {s.items.map((e) => { no++; return <Row key={e.id} n={no} e={e} />; })}
          </ol>
        </section>
      ))}
    </article>
  );
}

function Row({ n, e }: { n: number; e: Ex }) {
  const figs = prescription(e.target);
  const done = [...e.workout_sets].filter((s) => s.completed).sort((a, b) => a.position - b.position);
  return (
    <li className="grid grid-cols-[2.5rem_1fr] gap-x-3 border-b border-line py-5 break-inside-avoid sm:grid-cols-[3rem_1fr_auto] sm:gap-x-5">
      <span className="figure pt-0.5 text-3xl text-muted" aria-hidden>{String(n).padStart(2, '0')}</span>
      <div className="min-w-0">
        <h3 className="font-sans text-lg leading-snug font-semibold tracking-normal">{e.exercise_name}</h3>
        {e.notes && <p className="mt-1 max-w-[60ch] text-sm text-muted">{e.notes}</p>}
        {done.length > 0 && (
          <p className="mt-2 text-sm text-turf">Logged: {done.map(logged).join(', ')}</p>
        )}
      </div>
      {figs.length > 0 && (
        <dl className="col-start-2 mt-3 flex flex-wrap gap-x-6 gap-y-2 sm:col-start-3 sm:mt-0 sm:justify-end sm:text-right">
          {figs.map((f, i) => (
            <div key={f.label}>
              <dt className="sr-only">{f.label}</dt>
              <dd className={`figure whitespace-nowrap ${i === 0 ? 'text-3xl text-ember' : 'text-2xl'}`}>{f.value}</dd>
              <dd aria-hidden className="mt-1 text-xs text-muted">{f.label}</dd>
            </div>
          ))}
        </dl>
      )}
    </li>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex items-baseline gap-2">
      <dt className="sr-only">{label}</dt>
      <dd className="figure text-4xl">{value}</dd>
      <dd aria-hidden className="text-sm text-muted">{label}</dd>
    </div>
  );
}

const mondayKey = (d: Date) => {
  const m = new Date(d); m.setDate(m.getDate() - ((m.getDay() + 6) % 7));
  return `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}-${String(m.getDate()).padStart(2, '0')}`;
};

/** One logged set: "60 kg × 8", "4:12 · 1 km", "45 s". */
const logged = (s: Set) => {
  const strength = [s.load_kg != null && `${s.load_kg} kg`, s.reps != null && `${s.reps}`].filter(Boolean).join(' × ');
  const cardio = [s.duration_s != null && (s.duration_s < 60 ? `${s.duration_s} s` : clock(s.duration_s)), s.distance_m != null && (s.distance_m >= 1000 ? `${Math.round(s.distance_m / 100) / 10} km` : `${s.distance_m} m`)].filter(Boolean).join(' · ');
  return [strength, cardio].filter(Boolean).join(' · ');
};

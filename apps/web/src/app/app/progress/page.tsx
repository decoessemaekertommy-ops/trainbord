'use client';
import { Buddies } from '@/components/buddies';
import { exName } from '@/lib/i18n/exercises';
import { comma, t as tr, dateLocale, useT } from '@/lib/i18n';
import { type Change, GIRTHS, GIRTH_RANGE, type Measurement, WEIGHT_RANGE, changes, fromRow, parseValue, signed } from '@trainbord/core/measurements';
import { needsParent } from '@/lib/guardian';
import { Explain, type Term } from '@/components/explain';
import { bestPerDay, kmPerWeek, sessionsPerWeek, weekStreak } from '@trainbord/core/stats';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useMemo, useState } from 'react';
import { Line, StackedColumns, Stat } from '@/components/charts';
import { myAthleteId } from '@/lib/nutrition';
import { useRole } from '@/lib/role';
import { readCache, writeCache } from '@/lib/cache';
import { useHash } from '@/lib/hash';
import { supabase } from '@/lib/supabase';
import { TestsCard } from '@/components/test-results';
import { isoDay } from '@/lib/data';
import { SubmitButton } from '@/components/submit-button';
import { friendly } from '@/lib/errors';
import { BadgeWall } from '@/components/badges';
import { Goals } from '@/components/goals';
import { StalledLifts } from '@/components/stalled-lifts';
import { ProgressPhotos } from '@/components/progress-photos';
import { ProgressReport } from '@/components/progress-report';
import { useAlone } from '@/lib/my-coaches';
import { BellaSteps } from '@/components/bella-growth';

// Progress of one athlete: the athlete's own (no parameter) or, for a coach, ?c=<coach-athlete link>.
// Each chart answers one question and keeps its own unit; nothing from different sports is mixed.

const WEEKS = 12;
type W = { id: string; kind: string; at: string; dist: number | null; time: number | null };
type Pt = { at: string; value: number; name: string };
type Rec = { exercise_name: string; metric: string; distance_m: number | null; value: number; achieved_at: string };
type Data = { now: number; name: string; athlete: string; workouts: W[]; e1rm: Pt[]; prs: Rec[]; weight: { at: string; value: number }[]; waist: { at: string; value: number }[]; measures?: Measurement[] };

const short = (d: string) => new Date(d.length === 10 ? `${d}T12:00` : d).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short' });
const long = (d: string) => new Date(d.length === 10 ? `${d}T12:00` : d).toLocaleDateString(dateLocale(), { weekday: 'short', day: 'numeric', month: 'long' });
const pace = (min: number) => `${Math.floor(min)}:${String(Math.round((min % 1) * 60)).padStart(2, '0')}`;

export default function Page() {
  const tx = useT();
  return <Suspense fallback={<p className="text-muted">{tx('Loading progress…')}</p>}><Progress /></Suspense>;
}

function Progress() {
  const tx = useT();
  const link = useSearchParams().get('c');
  const coach = useRole() === 'coach', alone = useAlone(!link);
  const [d, setD] = useState<Data | null>(() => readCache<Data>(`progress:${link ?? 'me'}`));
  const [error, setError] = useState('');
  const [lift, setLift] = useState('');
  const [reload, setReload] = useState(0);
  const [tab, setTab] = useState<'numbers' | 'badges'>('numbers');   // Bella and the badges have their own tab
  useHash(['bella', 'badges', 'buddies'], (id) => { setTab('badges'); setTimeout(() => document.getElementById(id)?.scrollIntoView(), id === 'buddies' ? 900 : 80); });

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        let athlete: string, name = '';
        if (link) {
          const { data } = await supabase.from('coach_athletes').select('athlete_id, athletes(first_name, last_name)').eq('id', link).single();
          if (!data) throw new Error(tr('This athlete could not be found.'));
          athlete = data.athlete_id; name = `${data.athletes?.first_name ?? ''} ${data.athletes?.last_name ?? ''}`.trim();
        } else athlete = await myAthleteId();
        const now = Date.now(), since = new Date(now - 26 * 7 * 864e5).toISOString();
        const [wo, sets, bm, ci, pr] = await Promise.all([
          supabase.from('workouts').select('id, kind, started_at, scheduled_at, run_metrics(distance_m, moving_time_s), workout_sets(distance_m, duration_s, completed)')
            .eq('athlete_id', athlete).eq('status', 'completed').gte('scheduled_at', since).limit(1000),
          supabase.from('workout_sets').select('e1rm_kg, completed_at, workout_exercises!inner(exercise_name), workouts!inner(athlete_id, started_at, scheduled_at)')
            .eq('workouts.athlete_id', athlete).eq('completed', true).neq('kind', 'warmup').not('e1rm_kg', 'is', null).limit(3000),
          supabase.from('body_metrics').select('measured_on, weight_kg, extra').eq('athlete_id', athlete).order('measured_on').limit(400),
          supabase.from('check_ins').select('week_start, bodyweight_kg').eq('athlete_id', athlete).not('bodyweight_kg', 'is', null).limit(200),
          supabase.from('personal_records').select('exercise_name, metric, distance_m, value, achieved_at').eq('athlete_id', athlete).order('achieved_at', { ascending: false }).limit(200),
        ]);
        if (wo.error) throw new Error(tr('Your progress could not be loaded. Reload the page to try again.'));
        type WRow = { id: string; kind: string; started_at: string | null; scheduled_at: string | null; run_metrics: { distance_m: number; moving_time_s: number } | null; workout_sets: { distance_m: number | null; duration_s: number | null; completed: boolean }[] };
        const workouts = ((wo.data ?? []) as unknown as WRow[]).map((w) => {
          const done = w.workout_sets.filter((s) => s.completed);
          const setDist = done.reduce((n, s) => n + Number(s.distance_m ?? 0), 0);
          return { id: w.id, kind: w.kind, at: w.started_at ?? w.scheduled_at ?? '', dist: w.run_metrics ? Number(w.run_metrics.distance_m) : setDist || null, time: w.run_metrics?.moving_time_s ?? (setDist && done.filter((s) => s.distance_m).every((s) => s.duration_s) ? done.filter((s) => s.distance_m).reduce((n, s) => n + Number(s.duration_s), 0) : null) };
        }).filter((w) => w.at);
        type SRow = { e1rm_kg: number; completed_at: string | null; workout_exercises: { exercise_name: string }; workouts: { started_at: string | null; scheduled_at: string | null } };
        const e1rm = ((sets.data ?? []) as unknown as SRow[]).map((s) => ({ name: s.workout_exercises.exercise_name, value: Number(s.e1rm_kg), at: s.workouts.started_at ?? s.workouts.scheduled_at ?? s.completed_at ?? '' })).filter((p) => p.at);
        const waist = (bm.data ?? []).map((r) => ({ at: r.measured_on, value: Number((r.extra as { waist_cm?: number } | null)?.waist_cm ?? 0) })).filter((r) => r.value > 0);
        const weight = [...(bm.data ?? []).filter((r) => r.weight_kg != null).map((r) => ({ at: r.measured_on, value: Number(r.weight_kg) })), ...(ci.data ?? []).map((r) => ({ at: r.week_start, value: Number(r.bodyweight_kg) }))];
        const measures = (bm.data ?? []).map((r) => fromRow(r as { measured_on: string; weight_kg: number | null; extra: Record<string, unknown> | null }));
        const fresh: Data = { now, name, athlete, workouts, e1rm, prs: (pr.data ?? []) as Rec[], weight, waist, measures };
        writeCache(`progress:${link ?? 'me'}`, fresh);
        if (live) setD(fresh);
      } catch (e) { if (live) setError(friendly(e, 'Your progress could not be loaded.')); }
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
    const lifts = [...counts].sort((a, b) => mainRank(a[0]) - mainRank(b[0]) || b[1] - a[1]).map(([n]) => n);
    // the main lifts as tiles: best estimated 1RM now, and how much it changed over the last 8 weeks
    const eight = new Date(d.now - 56 * 864e5).toISOString();
    const tiles = lifts.slice(0, 4).map((n) => {
      const pts = d.e1rm.filter((p) => p.name === n);
      const bestNow = Math.max(...pts.map((p) => p.value));
      const before = pts.filter((p) => p.at < eight);
      const then = before.length ? Math.max(...before.map((p) => p.value)) : Math.min(...pts.map((p) => p.value));
      return { name: n, best: bestNow, change: pts.length > 1 ? bestNow - then : null };
    });
    const runs = d.workouts.filter((w) => w.kind === 'run' && w.dist);
    const km = kmPerWeek(runs.map((r) => ({ at: r.at, m: r.dist! })), WEEKS, now);
    const paces = runs.filter((r) => r.time && r.dist! >= 1000).sort((a, b) => a.at.localeCompare(b.at)).map((r) => ({ at: r.at, value: r.time! / 60 / (r.dist! / 1000) }));
    const weight = bestPerDay(d.weight.map((w) => ({ at: w.at, value: -w.value }))).map((p) => ({ day: p.day, value: -p.value }));   // one per day
    return { perWeek, streak, last4, lifts, tiles, km, paces, weight, hasRuns: runs.length > 0 };
  }, [d]);

  if (error) return <p role="alert" className="text-danger">{tx(error)}</p>;
  if (!d || !v) return <p className="text-muted">{tx('Loading progress…')}</p>;
  const shown = lift || v.lifts[0] || '';
  const liftPts = bestPerDay(d.e1rm.filter((p) => p.name === shown));
  const best = liftPts.length ? Math.max(...liftPts.map((p) => p.value)) : 0;

  return (
    <>
      <title>{`${tx('Progress')}${d.name ? ` · ${d.name}` : ''} · ${tx('Trainbord')}`}</title>
      {link && coach && <Link href={`/app/athletes/view?id=${link}`} className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline">← {d.name}</Link>}
      <h1 className="mt-2 text-[clamp(40px,5vw,56px)]">{d.name ? tx('Progress of {n}', { n: d.name.split(' ')[0] }) : tx('Progress')}</h1>

      {!link && (
        <div role="tablist" aria-label={tx('Progress')} className="mt-4 inline-flex rounded-md border border-line bg-surface p-1">
          {([['numbers', 'Charts'], ['badges', 'Bella & buddies']] as const).map(([k, l]) => (
            <button key={k} role="tab" type="button" aria-selected={tab === k} onClick={() => setTab(k)} className="min-h-10 rounded px-4 text-sm font-medium text-muted aria-selected:bg-raised aria-selected:text-ink">{tx(l)}</button>
          ))}
        </div>
      )}
      {!link && tab === 'badges' ? <><BellaSteps /><Buddies /><BadgeWall /></> : <>
      <div className="stage mt-5 grid grid-cols-3 gap-2 sm:gap-3">
        <Stat value={String(v.last4)} label={tx("Sessions, last 4 weeks")} />
        <Stat value={String(v.streak)} label={tx("Weeks in a row")} note={v.streak ? tx('with at least one session') : tx('Train this week to start a streak')} />
        <Stat value={best ? `${comma(Math.round(best * 10) / 10)} kg` : '–'} label={shown ? `${tx('Best estimated 1RM')}, ${exName(shown)}` : tx('Best estimated 1RM')} />
      </div>

      {!link && <YearCard />}
      <Goals athleteId={d.athlete} self={!link} name={d.name.split(' ')[0]} />

      {v.tiles.length > 0 && (
        <section aria-labelledby="h-lifts" className="mt-10">
          <h2 id="h-lifts" className="text-[26px]">{tx('Main lifts')}<Explain term="e1rm" className="text-base" /></h2>
          <p className="text-sm text-muted">{tx('Best estimated 1RM, and the change over the last 8 weeks. Tap one to see its chart.')}</p>
          <ul className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {v.tiles.map((t) => (
              <li key={t.name}>
                <button onClick={() => { setLift(t.name); document.getElementById('h-strength')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}
                  aria-pressed={t.name === shown} className="w-full rounded-lg border border-line bg-surface p-4 text-left hover:border-muted aria-pressed:border-ink">
                  <span className="block truncate text-sm font-semibold">{exName(t.name)}</span>
                  <span className="figure mt-1 block text-3xl">{kgs(t.best)} {tx('kg')}</span>
                  <span className={`block text-sm ${t.change && t.change > 0 ? 'text-turf' : 'text-muted'}`}>
                    {t.change == null ? tx('One session so far') : t.change > 0 ? `+${kgs(t.change)} kg` : t.change < 0 ? `${kgs(t.change)} kg` : tx('Same as 8 weeks ago')}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {(link || alone) && <StalledLifts athleteId={d.athlete} />}
      <Records list={d.prs} now={d.now} />

      <div className="mt-10 grid grid-cols-1 gap-10 xl:grid-cols-2">
        <Card title={tx('Sessions per week')} sub={tx('Finished sessions over the last {n} weeks, by discipline.', { n: WEEKS })}>
          {d.workouts.length ? (
            <StackedColumns title={tx('Sessions per week')} unit="sessions"
              series={[{ key: 'strength', label: tx('Strength'), color: 'var(--ember)' }, { key: 'run', label: tx('Running'), color: 'var(--lane)' }, { key: 'other', label: tx('Hybrid and other'), color: 'var(--turf)' }]}
              data={v.perWeek.map((r) => ({ label: short(r.week), long: tx('Week of {d}', { d: long(r.week) }), values: { strength: r.strength, run: r.run, other: r.other } }))} />
          ) : <Empty>{tx('Finish a session to see your weeks fill up.')}</Empty>}
        </Card>

        <Card id="h-strength" title={tx('Strength')} info="e1rm" sub={tx("Estimated 1RM per session, from the heaviest logged set.")} action={v.lifts.length > 1 && (
          <label className="text-sm"><span className="sr-only">{tx('Exercise')}</span>
            <select value={shown} onChange={(e) => setLift(e.target.value)} className="field min-h-9 py-1">{v.lifts.map((l) => <option key={l} value={l}>{exName(l)}</option>)}</select>
          </label>
        )}>
          {liftPts.length ? (
            <Line title={`${tx('estimated 1RM')}, ${exName(shown)}`} unit="kg" color="var(--ember)" points={liftPts.map((p) => ({ x: short(p.day), long: long(p.day), y: p.value }))} />
          ) : <Empty>{tx('Log weights and reps on the workout page; the estimated 1RM appears here.')}</Empty>}
        </Card>

        {v.hasRuns && (
          <Card title={tx('Running distance')} sub={tx('Kilometres per week over the last {n} weeks.', { n: WEEKS })}>
            <StackedColumns title={tx('Running distance per week')} unit="km" series={[{ key: 'km', label: tx('Kilometres'), color: 'var(--lane)' }]}
              data={v.km.map((r) => ({ label: short(r.week), long: tx('Week of {d}', { d: long(r.week) }), values: { km: r.km } }))} />
          </Card>
        )}
        {v.paces.length > 0 && (
          <Card title={tx('Running pace')} sub={tx("Average pace per run. Lower is faster.")}>
            <Line title={tx('Average pace')} unit="min/km" color="var(--lane)" lowerIsBetter format={pace}
              points={v.paces.map((p) => ({ x: short(p.at), long: long(p.at), y: Math.round(p.value * 100) / 100 }))} />
          </Card>
        )}

        <Card title={tx('Body weight')} sub={tx("From measurements and weekly check-ins.")}>
          {v.weight.length ? (
            <Line title={tx('Body weight')} unit="kg" color="var(--turf)" points={v.weight.map((p) => ({ x: short(p.day), long: long(p.day), y: p.value }))} />
          ) : <Empty>{tx('Add a measurement below, or your weight in the weekly check-in, to follow it here.')}</Empty>}
          {d.waist.length > 1 && (
            <div className="mt-6">
              <h3 className="text-lg">{tx('Waist')}</h3>
              <Line title={tx('Waist')} unit="cm" color="var(--lane)" points={d.waist.map((p) => ({ x: short(p.at), long: long(p.at), y: p.value }))} />
            </div>
          )}
          <Girths list={changes(d.measures ?? []).filter((c) => c.key !== 'weight_kg' && c.key !== 'waist_cm')} />
          <Measure athleteId={d.athlete} onSaved={() => setReload((x) => x + 1)} />
        </Card>

        <TestsCard athleteId={d.athlete} />
      </div>
      <ProgressPhotos athleteId={d.athlete} self={!link} coached={!alone} name={d.name.split(' ')[0]} />
      <span className="flex flex-wrap gap-x-3">
      <ProgressReport d={d} coach={!!link} recText={(r) => recValue(r as Rec)} />
      <Link href={`/app/month${link ? `?c=${link}` : ''}`} className="btn btn-quiet mt-8">{tx('Monthly overview')}</Link>{' '}
      <Link href={`/app/week${link ? `?c=${link}` : ''}`} className="btn btn-quiet mt-8">{tx('Week overview')}</Link>
      </span>
      </>}
    </>
  );
}

/** The year in numbers: in December and January it stands out, the rest of the year it is a line. */
function YearCard() {
  const tx = useT(), [now] = useState(() => new Date()), year = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear(), season = now.getMonth() === 11 || now.getMonth() === 0;
  if (!season) return <Link href="/app/year" className="mt-4 inline-block text-sm font-semibold underline underline-offset-4">{tx('Your {y} so far', { y: year })}</Link>;
  return (
    <Link href={`/app/year?y=${year}`} className="edge-light glow mt-4 flex items-center justify-between gap-4 rounded-lg bg-ink p-5 text-ground sm:p-6">
      <span><span className="block font-display text-[30px] leading-tight">{tx('Your {y} in Trainbord', { y: year })}</span><span className="mt-1 block text-sm text-ground/70">{tx('Everything you did this year, in a few screens')}</span></span>
      <span aria-hidden="true" className="text-2xl text-gold">›</span>
    </Link>
  );
}

function Card({ id, title, sub, info, action, children }: { id?: string; title: string; sub: string; info?: Term; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section id={id} className="min-w-0 scroll-mt-4 rounded-lg border border-line bg-surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h2 className="text-[26px]">{tr(title)}{info && <Explain term={info} className="text-base" />}</h2><p className="text-sm text-muted">{sub}</p></div>
        {action}
      </div>
      {children}
    </section>
  );
}
const Empty = ({ children }: { children: React.ReactNode }) => <p className="mt-6 rounded-md border border-dashed border-line px-4 py-8 text-center text-sm text-muted">{children}</p>;

/** Other girths, last value and the change since the measurement before. Measured by the coach in a review, or here. */
function Girths({ list }: { list: Change[] }) {
  const tx = useT();
  if (!list.length) return null;
  return (
    <div className="mt-6">
      <h3 className="text-lg">{tx('Other measurements')}</h3>
      <ul className="mt-2 divide-y divide-line text-sm tabular-nums">
        {list.map((c) => (
          <li key={c.key} className="flex flex-wrap justify-between gap-2 py-2">
            <span className="font-semibold">{tx(c.label)}</span>
            <span>{comma(c.now)} {tx('cm')}{c.diff != null && <span className="text-muted"> · {signed(c.diff)} {tx('cm since')}{' '}{long(c.since!)}</span>}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Add a body measurement: weight, waist and, folded away, the other girths. Any one is enough. */
function Measure({ athleteId, onSaved }: { athleteId: string; onSaved: () => void }) {
  const tx = useT();
  const [open, setOpen] = useState(false);
  const [vals, setVals] = useState<Record<string, string>>({});
  const [state, setState] = useState('');
  async function save() {
    const extra: Record<string, number> = {};
    let weight: number | null = null;
    for (const k of ['weight_kg', ...GIRTHS.map((g) => g.key)]) {
      const p = parseValue(vals[k] ?? '', k === 'weight_kg' ? WEIGHT_RANGE : GIRTH_RANGE);
      if (p.error) return setState(`${k === 'weight_kg' ? 'Weight' : GIRTHS.find((g) => g.key === k)!.label}: ${p.error.toLowerCase()}`);
      if (p.value == null) continue;
      if (k === 'weight_kg') weight = p.value; else extra[k] = p.value;
    }
    if (weight == null && !Object.keys(extra).length) return setState(tx('Fill in at least one measurement.'));
    setState('Saving…');
    const { error } = await supabase.from('body_metrics').insert({ athlete_id: athleteId, measured_on: isoDay(new Date()), weight_kg: weight, extra });
    if (error) return setState(needsParent(error) ? 'A parent has to agree before this is kept. Ask them in Settings.' : 'Not saved. Try again.');
    setVals({}); setOpen(false); setState(''); onSaved();
  }
  const box = (k: string, l: string, u: string) => (
    <label key={k} className="block"><span className="mb-1 block text-sm font-semibold">{tx(l)} ({u})</span>
      <input value={vals[k] ?? ''} onChange={(e) => setVals({ ...vals, [k]: e.target.value })} inputMode="decimal" className="field min-h-10 w-28" /></label>
  );
  if (!open) return <button onClick={() => setOpen(true)} className="mt-5 text-sm font-semibold underline underline-offset-4">{tx('Add a measurement')}</button>;
  return (
    <form action={save} className="mt-5">
      <div className="flex flex-wrap items-end gap-3">
        {box('weight_kg', 'Weight', 'kg')}
        {box('waist_cm', 'Waist', 'cm')}
      </div>
      <details className="mt-3">
        <summary className="cursor-pointer text-sm text-muted underline-offset-4 hover:text-ink hover:underline">{tx('More measurements')}</summary>
        <div className="mt-2 flex flex-wrap items-end gap-3">{GIRTHS.filter((g) => g.key !== 'waist_cm').map((g) => box(g.key, g.label, 'cm'))}</div>
      </details>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <SubmitButton className="btn btn-primary min-h-10">{tx('Save')}</SubmitButton>
        <button type="button" onClick={() => setOpen(false)} className="btn btn-quiet min-h-10">{tx('Cancel')}</button>
        <span className="text-sm text-muted" aria-live="polite">{tx(state)}</span>
      </div>
    </form>
  );
}

const kgs = (n: number) => comma(Math.round(n * 10) / 10);
const MAIN = ['back squat', 'bench press', 'deadlift', 'overhead press', 'roemeense deadlift', 'front squat', 'pull-ups'];
const mainRank = (n: string) => { const i = MAIN.indexOf(n.toLowerCase()); return i < 0 ? 99 : i; };

const METRIC: Record<string, string> = { e1rm: 'estimated 1RM', max_reps: 'most reps', max_load: 'heaviest', fastest_time: 'fastest' };
function recValue(r: Rec): string {
  if (r.metric === 'e1rm' || r.metric === 'max_load') return `${kgs(Number(r.value))} kg`;
  if (r.metric === 'max_reps') return `${r.value} ${tr('reps')}`;
  const s = Math.round(Number(r.value)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Personal records: the current best per exercise and kind, newest first; the ones from this week are marked new. */
function Records({ list, now }: { list: Rec[]; now: number }) {
  const tx = useT();
  const seen = new Set<string>();
  const best = list.filter((r) => { const k = `${r.exercise_name}|${r.metric}|${r.distance_m}`; return !seen.has(k) && !!seen.add(k); }).slice(0, 8);
  if (!best.length) return null;
  const week = new Date(now - 7 * 864e5).toISOString();
  const fresh = best.filter((r) => r.achieved_at >= week).length;
  return (
    <section aria-labelledby="h-recs" className="mt-10">
      <h2 id="h-recs" className="text-[26px]">{tx('Records')}<Explain term="pr" className="text-base" /></h2>
      <p className="text-sm text-muted">{fresh ? tx('{n} new this week. Well done!', { n: fresh }) : tx('Your best so far. Beat one and it shows up here as new.')}</p>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {best.map((r) => {
          const isNew = r.achieved_at >= week;
          return (
            <li key={`${r.exercise_name}${r.metric}${r.distance_m}`} className={`rounded-lg border bg-surface p-4 ${isNew ? 'border-ember' : 'border-line'}`}>
              {isNew && <span className="mb-1 inline-block rounded-sm bg-volt px-1.5 py-0.5 text-xs font-semibold text-volt-ink">{tx('New')}</span>}
              <span className="figure block text-2xl">{recValue(r)}</span>
              <span className="block truncate font-semibold">{exName(r.exercise_name)}{r.distance_m ? ` ${r.distance_m >= 1000 ? `${r.distance_m / 1000} km` : `${r.distance_m} m`}` : ''}</span>
              <span className="block text-sm text-muted">{tx(METRIC[r.metric] ?? r.metric)} · {short(r.achieved_at)}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

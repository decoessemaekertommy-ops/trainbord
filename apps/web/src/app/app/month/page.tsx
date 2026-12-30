'use client';
// One month at a glance: trainings, time, kilos, kilometres, records and badges, next to the month before.
// Also what they did most, and how many weeks in a row they trained.
// For the athlete themselves, or for their coach with ?c=<link>: something to look back on together. Prints on one page.
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { duration, kg } from '@trainbord/core';
import { mondayOf } from '@trainbord/core/progress';
import { Medal, useBadges } from '@/components/badges';
import { ErrorNote } from '@/components/states';
import { isoDay } from '@/lib/data';
import { comma, t as tr, useT } from '@/lib/i18n';
import { exName } from '@/lib/i18n/exercises';
import { monthName, monthRange, shiftMonth, thisMonth } from '@/lib/month';
import { myAthleteId } from '@/lib/nutrition';
import { supabase } from '@/lib/supabase';

type Totals = { days: string[]; n: number; minutes: number; kg: number; km: number; rpe: number | null };
type Rec = { exercise_name: string; metric: string; distance_m: number | null; value: number; achieved_at: string; before: number | null };
type Data = { most: [string, number][]; streak: number; key: string; name: string; now: Totals; prev: Totals; recs: Rec[]; weight: [number, number] | null };
type WRow = { started_at: string | null; ended_at: string | null; scheduled_at: string | null; planned_minutes: number; rpe: number | null; run_metrics: { distance_m: number } | null;
  workout_exercises: { exercise_name: string; skipped: boolean; workout_sets: { completed: boolean; kind: string }[] }[];
  workout_sets: { load_kg: number | null; reps: number | null; distance_m: number | null; kind: string; completed: boolean }[] };

const at = (w: { started_at: string | null; scheduled_at: string | null }) => new Date(w.started_at ?? w.scheduled_at ?? 0);
/** The exercises that came back in the most workouts of the month. */
function mostDone(list: WRow[]): [string, number][] {
  const n = new Map<string, number>();
  for (const w of list) for (const name of new Set(w.workout_exercises.filter((e) => !e.skipped && e.workout_sets.some((s) => s.completed && s.kind !== 'warmup')).map((e) => e.exercise_name)))
    if (!/^(opwarming|dynamische|inlopen|warm|uitlopen|cool|lichte cooldown|stretch|mobiliteit)/i.test(name)) n.set(name, (n.get(name) ?? 0) + 1);
  return [...n].filter(([, x]) => x > 1).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 5);
}
/** Weeks in a row with a training, counted back from the last training day of the month. */
function weeksInRow(days: string[]): number {
  const on = new Set(days.map(mondayOf)); let n = 0, w = [...on].sort().at(-1);
  while (w && on.has(w)) { n++; w = isoDay(new Date(new Date(`${w}T12:00`).getTime() - 7 * 864e5)); }
  return n;
}
function totals(list: WRow[]): Totals {
  const out: Totals = { days: list.map((w) => isoDay(at(w))), n: list.length, minutes: 0, kg: 0, km: 0, rpe: null };
  const rpe = list.filter((w) => w.rpe != null).map((w) => Number(w.rpe));
  if (rpe.length) out.rpe = rpe.reduce((a, b) => a + b, 0) / rpe.length;
  for (const w of list) {
    const min = w.started_at && w.ended_at ? (Date.parse(w.ended_at) - Date.parse(w.started_at)) / 60e3 : 0;
    out.minutes += min >= 5 && min <= 300 ? min : w.planned_minutes;   // forgotten to finish, or filled in afterwards: the planned time
    const sets = w.workout_sets.filter((s) => s.completed && s.kind !== 'warmup');
    out.kg += sets.reduce((n, s) => n + Number(s.load_kg ?? 0) * Number(s.reps ?? 0), 0);
    out.km += (w.run_metrics ? Number(w.run_metrics.distance_m) : sets.reduce((n, s) => n + Number(s.distance_m ?? 0), 0)) / 1000;
  }
  return out;
}

export default function Page() {
  const tx = useT();
  return <Suspense fallback={<p className="text-muted">{tx('Loading…')}</p>}><Month /></Suspense>;
}

function Month() {
  const tx = useT();
  const q = useSearchParams(), link = q.get('c'), asked = q.get('m') ?? '';
  const m = /^\d{4}-(0[1-9]|1[0-2])$/.test(asked) && asked <= thisMonth() ? asked : thisMonth();
  const key = `${link ?? 'me'}|${m}`;
  const [d, setD] = useState<Data | null>(null);
  const [failed, setFailed] = useState('');
  const [again, setAgain] = useState(0);
  const badges = useBadges();

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        let athlete: string, name = '';
        if (link) {
          const { data } = await supabase.from('coach_athletes').select('athlete_id, athletes(first_name)').eq('id', link).single();
          if (!data) throw new Error(tx('not found'));
          athlete = data.athlete_id; name = data.athletes?.first_name ?? '';
        } else athlete = await myAthleteId();
        const [from, to] = monthRange(m), [before] = monthRange(shiftMonth(m, -1));
        const [wo, pr, bm, year] = await Promise.all([
          supabase.from('workouts').select('started_at, ended_at, scheduled_at, planned_minutes, rpe, run_metrics(distance_m), workout_sets(load_kg, reps, distance_m, kind, completed), workout_exercises(exercise_name, skipped, workout_sets(completed, kind))')
            .eq('athlete_id', athlete).eq('status', 'completed').is('purpose', null).gte('scheduled_at', new Date(before.getTime() - 7 * 864e5).toISOString()).lt('scheduled_at', new Date(to.getTime() + 7 * 864e5).toISOString()).limit(300),
          supabase.from('personal_records').select('exercise_name, metric, distance_m, value, achieved_at').eq('athlete_id', athlete).neq('metric', 'max_load').lt('achieved_at', to.toISOString()).order('achieved_at', { ascending: false }).limit(1000),
          supabase.from('body_metrics').select('measured_on, weight_kg').eq('athlete_id', athlete).not('weight_kg', 'is', null).lt('measured_on', isoDay(to)).order('measured_on', { ascending: false }).limit(60),
          supabase.from('workouts').select('started_at, scheduled_at').eq('athlete_id', athlete).eq('status', 'completed').is('purpose', null).gte('scheduled_at', new Date(to.getTime() - 400 * 864e5).toISOString()).lt('scheduled_at', new Date(to.getTime() + 7 * 864e5).toISOString()).order('scheduled_at', { ascending: false }).limit(1000),
        ]);
        if (wo.error || pr.error) throw wo.error ?? pr.error;
        const rows = wo.data as unknown as WRow[], within = (a: Date, b: Date) => rows.filter((w) => at(w) >= a && at(w) < b);
        // the best of each kind this month, against the best from before it
        const seen = new Map<string, Rec>();
        for (const r of (pr.data ?? []) as Omit<Rec, 'before'>[]) {
          const k = `${r.exercise_name.toLowerCase()}|${r.metric}|${r.distance_m}`, had = seen.get(k);
          if (!had) seen.set(k, { ...r, value: Number(r.value), before: null });
          else if (had.before == null && new Date(had.achieved_at) >= from && new Date(r.achieved_at) < from) had.before = Number(r.value);
        }
        const w = (bm.data ?? []).map((x) => ({ day: x.measured_on, v: Number(x.weight_kg) }));
        const last = w[0], start = w.find((x) => x.day < isoDay(from)) ?? w.filter((x) => x.day >= isoDay(from)).at(-1);
        if (live) setD({
          most: mostDone(within(from, to)), streak: weeksInRow((year.data ?? []).map(at).filter((x) => x < to).map(isoDay)),
          key, name, now: totals(within(from, to)), prev: totals(within(before, from)),
          recs: [...seen.values()].filter((r) => new Date(r.achieved_at) >= from && r.before != null).slice(0, 8),
          weight: last && start && last.day >= isoDay(from) && last !== start ? [start.v, last.v] : null,
        });
      } catch { if (live) setFailed(key); }
    })();
    return () => { live = false; };
  }, [link, m, key, again]);

  const to = (x: string) => `/app/month?m=${x}${link ? `&c=${link}` : ''}`;
  const data = d?.key === key ? d : null;
  const won = link ? [] : (badges?.list ?? []).filter((b) => b.day?.startsWith(m));
  const nice = (n: number) => comma(Math.round(n * 10) / 10);
  const hours = (min: number) => `${Math.floor(Math.round(min) / 60)}:${String(Math.round(min) % 60).padStart(2, '0')}`;
  const val = (r: Rec, v: number) => (r.metric === 'fastest_time' ? duration(v) : r.metric === 'max_reps' ? `${v} ${tx('reps')}` : `${kg(v)} kg`);

  return (
    <article className="max-w-[860px]">
      <title>{`${tx('Monthly overview')} · ${tx('Trainbord')}`}</title>
      <div className="flex items-center justify-between gap-4 print:hidden">
        <Link href={link ? `/app/athletes/view?id=${link}` : '/app/progress'} className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline">← {link ? data?.name || tx('Client') : tx('Progress')}</Link>
        <button onClick={() => window.print()} className="btn btn-quiet min-h-9 px-3 text-sm">{tx('Print')}</button>
      </div>
      <header className="mt-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-muted">{tx('Monthly overview')}{data?.name ? ` · ${data.name}` : ''}</p>
          <h1 className="mt-1 text-[clamp(38px,6vw,60px)] first-letter:uppercase">{monthName(m, true)}</h1>
        </div>
        <nav aria-label={tx('Month')} className="flex gap-2 print:hidden">
          <Link href={to(shiftMonth(m, -1))} aria-label={monthName(shiftMonth(m, -1), true)} className="btn btn-quiet min-w-11 px-3">‹</Link>
          {m < thisMonth() && <Link href={to(shiftMonth(m, 1))} aria-label={monthName(shiftMonth(m, 1), true)} className="btn btn-quiet min-w-11 px-3">›</Link>}
        </nav>
      </header>

      {failed === key && !data ? <div className="mt-8"><ErrorNote message={tx('This month could not be loaded. Check your connection.')} retry={() => { setFailed(''); setAgain((x) => x + 1); }} /></div>
        : !data ? <p className="mt-8 text-muted">{tx('Loading…')}</p>
        : !data.now.n ? <p className="mt-8 rounded-md border border-dashed border-line px-5 py-10 text-center text-muted">{tx('No finished trainings in this month.')}</p> : (
        <>
          <section className="mt-8 edge-light glow rounded-lg bg-ink p-5 text-ground sm:p-7">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4">
              <Big v={String(data.now.n)} l={tx(data.now.n === 1 ? 'training' : 'trainings')} diff={data.now.n - data.prev.n} show={!!data.prev.n} />
              <Big v={hours(data.now.minutes)} l={tx('hours trained')} />
              {data.now.kg > 0 && <Big v={data.now.kg >= 1000 ? `${nice(data.now.kg / 1000)} t` : `${Math.round(data.now.kg)} kg`} l={tx('weight moved')} />}
              {data.now.km >= 0.5 && <Big v={`${nice(data.now.km)} km`} l={tx('distance')} />}
              {data.streak > 1 && <Big v={String(data.streak)} l={tx('weeks in a row')} />}
              {data.now.rpe != null && <Big v={nice(data.now.rpe)} l={tx('average effort (RPE)')} />}
            </dl>
            {data.prev.n > 0 && <p className="mt-6 border-t border-ground/15 pt-4 text-sm text-ground/70">{tx('In {m}: {n} trainings, {h} hours{k}.', { m: monthName(shiftMonth(m, -1)), n: data.prev.n, h: hours(data.prev.minutes), k: data.prev.kg > 0 && data.now.kg > 0 ? `, ${nice(data.prev.kg / 1000)} t` : '' })}</p>}
          </section>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <section aria-labelledby="h-days" className="rounded-lg border border-line bg-surface p-5">
              <h2 id="h-days" className="text-[24px]">{tx('Training days')}</h2>
              <Days m={m} days={data.now.days} />
            </section>
            <section aria-labelledby="h-rec" className="rounded-lg border border-line bg-surface p-5">
              <h2 id="h-rec" className="text-[24px]">{tx('Records broken')}</h2>
              {data.recs.length ? (
                <ul className="mt-3 divide-y divide-line">
                  {data.recs.map((r) => (
                    <li key={`${r.exercise_name}${r.metric}${r.distance_m}`} className="flex items-baseline justify-between gap-4 py-2.5">
                      <span className="min-w-0"><span className="block truncate font-semibold">{r.metric === 'fastest_time' ? `${nice(Number(r.distance_m) / 1000)} km` : exName(r.exercise_name)}</span>
                        <span className="text-xs text-muted">{tx(r.metric === 'e1rm' ? 'estimated 1RM' : r.metric === 'max_reps' ? 'most reps' : 'fastest')}</span></span>
                      <span className="shrink-0 text-right"><span className="figure block text-xl">{val(r, r.value)}</span><span className="text-xs text-muted">{tx('was {v}', { v: val(r, r.before!) })}</span></span>
                    </li>
                  ))}
                </ul>
              ) : <p className="mt-3 text-sm text-muted">{tx('No records this month. Steady training is what makes the next one.')}</p>}
            </section>
          </div>

          {data.most.length > 0 && (
            <section aria-labelledby="h-most" className="mt-4 rounded-lg border border-line bg-surface p-5">
              <h2 id="h-most" className="text-[24px]">{tx('Done most')}</h2>
              <ol className="mt-3 divide-y divide-line">{data.most.map(([n, x]) => <li key={n} className="flex items-baseline justify-between gap-4 py-2.5"><span className="min-w-0 truncate font-semibold">{exName(n)}</span><span className="shrink-0 text-sm tabular-nums text-muted">{tx('in {n} trainings', { n: x })}</span></li>)}</ol>
            </section>
          )}
          {won.length > 0 && (
            <section aria-labelledby="h-won" className="mt-4 rounded-lg border border-line bg-surface p-5">
              <h2 id="h-won" className="text-[24px]">{tx('Badges earned')}</h2>
              <ul className="mt-4 flex flex-wrap gap-5">
                {won.map((b) => <li key={b.key} className="w-24 text-center"><Medal badge={b} size={80} className="mx-auto" /><span className="mt-1.5 block text-xs leading-tight font-semibold">{tx(b.name)}</span></li>)}
              </ul>
            </section>
          )}
          {data.weight && (
            <section aria-labelledby="h-bw" className="mt-4 flex flex-wrap items-baseline justify-between gap-3 rounded-lg border border-line bg-surface p-5">
              <h2 id="h-bw" className="text-[24px]">{tx('Body weight')}</h2>
              <p className="figure text-2xl">{nice(data.weight[0])} → {nice(data.weight[1])} kg</p>
            </section>
          )}
        </>
      )}
    </article>
  );
}

function Big({ v, l, diff = 0, show = false }: { v: string; l: string; diff?: number; show?: boolean }) {
  return (
    <div><dd className="figure text-4xl">{v}{show && diff !== 0 && <span className="ml-2 text-base text-gold">{diff > 0 ? `+${diff}` : `−${-diff}`}</span>}</dd><dt className="mt-1 text-sm text-ground/70">{tr(l)}</dt></div>
  );
}

/** The month as a small calendar; the days with a training are filled. */
function Days({ m, days }: { m: string; days: string[] }) {
  const tx = useT();
  const [from, to] = monthRange(m), n = Math.round((to.getTime() - from.getTime()) / 864e5), lead = (from.getDay() + 6) % 7, on = new Set(days);
  return (
    <>
      <div className="mt-4 grid max-w-xs grid-cols-7 gap-1.5 text-center text-xs tabular-nums" aria-hidden="true">
        {Array.from({ length: lead }, (_, i) => <span key={`x${i}`} />)}
        {Array.from({ length: n }, (_, i) => <span key={i} className={`grid aspect-square place-items-center rounded-full ${on.has(`${m}-${String(i + 1).padStart(2, '0')}`) ? 'bg-ink font-semibold text-surface' : 'text-muted'}`}>{i + 1}</span>)}
      </div>
      <p className="sr-only">{tx('Trained on {n} days', { n: on.size })}</p>
    </>
  );
}

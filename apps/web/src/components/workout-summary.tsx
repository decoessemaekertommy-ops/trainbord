'use client';
import { exName } from '@/lib/i18n/exercises';
import { comma, dateLocale, t as tr, useT } from '@/lib/i18n';
import { BadgeMoment } from '@/components/badges';
import { BellaMoment } from '@/components/bella-growth';
// After the last set: what you did, in numbers. Sets, total weight moved, time, new records, and how it compares
// with the last time you did this workout.
import { Explain } from '@/components/explain';
import { ShareSheet } from '@/components/share-card';
import type { ShareCard } from '@/lib/share-card';
import { loadOf, readyAgain } from '@trainbord/core/rest';
import { isoDay } from '@/lib/data';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

type Set_ = { distance_m?: number | null; reps: number | null; load_kg: number | null; completed: boolean; kind?: string | null };
type Ex = { exercise_name: string; skipped: boolean; workout_sets: Set_[] };
type Rec = { exercise_name: string; metric: string; value: number; distance_m: number | null };

/** Weight moved: kg × reps of every completed working set. */
export const volume = (sets: Set_[]) => sets.filter((s) => s.completed && s.kind !== 'warmup').reduce((n, s) => n + Number(s.load_kg ?? 0) * Number(s.reps ?? 0), 0);
const kg = (n: number) => (n >= 1000 ? `${comma(Math.round(n / 100) / 10)} t` : `${Math.round(n)} kg`);
const METRIC: Record<string, string> = { e1rm: 'estimated 1RM', max_load: 'heaviest', max_reps: 'most reps', fastest_time: 'fastest' };
const val = (r: Rec) => (r.metric === 'max_reps' ? `${r.value} ${tr('reps')}` : r.metric === 'fastest_time' ? `${Math.floor(r.value / 60)}:${String(Math.round(r.value % 60)).padStart(2, '0')}` : `${comma(Math.round(r.value * 10) / 10)} kg`);

type About = { id: string; athleteId: string; title: string; planWorkoutId: string | null; startedAt: string | null; exercises: Ex[] };
/** The numbers of one finished workout; what needs the server (records, last time) comes a moment later, or not at all without signal. */
export function useSummary({ id, athleteId, title, planWorkoutId, startedAt, exercises }: About) {
  const [extra, setExtra] = useState<{ ended: string | null; prs: Rec[]; last: number | null; lastAt: string | null } | null>(null);
  useEffect(() => {
    let live = true;
    (async () => {
      const [me, pr] = await Promise.all([
        supabase.from('workouts').select('ended_at').eq('id', id).single(),
        supabase.from('personal_records').select('exercise_name, metric, value, distance_m').eq('workout_id', id),
      ]);
      // the last time: the same program workout, or else the same title
      let q = supabase.from('workouts').select('id, scheduled_at, workout_exercises(workout_sets(reps, load_kg, completed, kind))')
        .eq('athlete_id', athleteId).eq('status', 'completed').neq('id', id).lt('scheduled_at', startedAt ?? new Date().toISOString())
        .order('scheduled_at', { ascending: false }).limit(1);
      q = planWorkoutId ? q.eq('plan_workout_id', planWorkoutId) : q.eq('title', title);
      const { data: prev } = await q;
      const p = prev?.[0] as unknown as { scheduled_at: string; workout_exercises: { workout_sets: Set_[] }[] } | undefined;
      if (live) setExtra({
        ended: me.data?.ended_at ?? null, prs: (pr.data ?? []) as Rec[],
        last: p ? volume(p.workout_exercises.flatMap((e) => e.workout_sets)) : null, lastAt: p?.scheduled_at ?? null,
      });
    })();
    return () => { live = false; };
  }, [id, athleteId, title, planWorkoutId, startedAt]);

  const sets = exercises.flatMap((e) => e.workout_sets).filter((s) => s.completed && s.kind !== 'warmup').length;
  const vol = volume(exercises.flatMap((e) => e.workout_sets));
  const done = exercises.filter((e) => !e.skipped && e.workout_sets.some((s) => s.completed)).length;
  const mins = extra?.ended && startedAt ? Math.round((new Date(extra.ended).getTime() - new Date(startedAt).getTime()) / 60e3) : null;
  const diff = extra?.last && vol ? Math.round(((vol - extra.last) / extra.last) * 100) : null;
  const seen = new Set<string>();
  const prs = (extra?.prs ?? []).filter((r) => r.metric !== 'max_load' || !(extra?.prs ?? []).some((x) => x.exercise_name === r.exercise_name && x.metric === 'e1rm'))
    .filter((r) => { const k = `${r.exercise_name}|${r.metric}`; return !seen.has(k) && !!seen.add(k); });

  const metres = exercises.flatMap((e) => e.workout_sets).filter((s) => s.completed && s.kind !== 'warmup').reduce((n, s) => n + Number(s.distance_m ?? 0), 0);
  return { extra, sets, vol, done, mins: mins != null && mins > 0 && mins < 600 ? mins : null, diff, prs, metres };
}
export type Summary = ReturnType<typeof useSummary>;
export const recordText = (r: Rec) => `${r.metric === 'fastest_time' ? `${comma(Math.round(Number(r.distance_m ?? 0) / 100) / 10)} km` : exName(r.exercise_name)}: ${val(r)}`;
const kmText = (m: number) => `${comma(Math.round(m / 100) / 10)} km`;

/** The picture to share of this workout. The largest number is what it was about: kilos, else kilometres, else minutes. */
export function workoutCard(s: Summary, title: string, startedAt: string | null): ShareCard {
  const big = s.vol >= 200 ? { value: `${Math.round(s.vol).toLocaleString(dateLocale())} kg`, label: tr('weight moved') } : s.metres >= 1000 ? { value: kmText(s.metres), label: tr('Distance') }
    : s.mins ? { value: `${s.mins} min`, label: tr('Time') } : { value: String(s.sets), label: tr(s.sets === 1 ? 'set' : 'sets') };
  const stats: [string, string][] = [[String(s.done), tr(s.done === 1 ? 'exercise' : 'exercises')]];
  if (big.value !== String(s.sets)) stats.push([String(s.sets), tr(s.sets === 1 ? 'set' : 'sets')]);
  if (s.mins && !big.value.endsWith('min')) stats.push([`${s.mins} min`, tr('time')]);
  return { over: new Date(startedAt ?? Date.now()).toLocaleDateString(dateLocale(), { weekday: 'long', day: 'numeric', month: 'long' }), title, big, stats,
    lines: s.prs.length ? { head: s.prs.length === 1 ? tr('New record') : tr('{n} new records', { n: s.prs.length }), items: s.prs.map(recordText) } : null,
    records: s.prs.length ? [String(s.prs.length), tr(s.prs.length === 1 ? 'record' : 'records')] : undefined, foot: 'trainbord.github.io' };
}

/** From when the same muscles can be trained again. Not shown any more once that day has come. */
export function NextTraining({ name, kind, startedAt, exercises, className = '' }: { name: string; kind: string; startedAt: string | null; exercises: Ex[]; className?: string }) {
  const tx = useT(), did = exercises.filter((e) => !e.skipped && e.workout_sets.some((x) => x.completed));
  if (!startedAt || !did.length) return null;
  const load = loadOf({ title: name, kind, names: did.map((e) => e.exercise_name) }), again = readyAgain(isoDay(new Date(startedAt)), load);
  if (!load.length || again <= isoDay(new Date())) return null;
  const on = new Date(`${again}T12:00`).toLocaleDateString(dateLocale(), { weekday: 'long', day: 'numeric', month: 'long' });
  return <p className={className}><span className="font-semibold">{tx('Next training:')}</span> {tx(load.includes('hard') ? 'your legs are ready for hard endurance work again from {d}. Something easy can be tomorrow.' : load.length === 3 ? 'your muscles are ready for strength again from {d}. Something easy, like walking or a calm run, can be tomorrow.' : load.length === 1 && load[0] === 'legs' ? 'your legs are ready for strength again from {d}. Your upper body can be tomorrow.' : 'these muscles are ready again from {d}. Your legs can be tomorrow.', { d: on })}</p>;
}

export function WorkoutSummary({ coach, name, kind, ...about }: About & { coach: boolean; name: string; kind: string }) {
  const tx = useT(), sum = useSummary(about), { extra, sets, vol, done, mins, diff, prs } = sum, id = about.id;
  const [share, setShare] = useState(false);


  return (
    <section aria-labelledby="h-sum" className="mt-10 edge-light glow rounded-lg bg-ink p-5 text-ground sm:p-7">
      <h2 id="h-sum" className="scroll-mt-24 text-[clamp(26px,3vw,34px)]">{coach ? tx('Session summary') : tx('Session done')}</h2>
      <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          [String(done), done === 1 ? 'exercise' : 'exercises'],
          [String(sets), sets === 1 ? 'set' : 'sets'],
          [vol ? kg(vol) : '–', tx('weight moved')],
          [mins != null ? `${mins} min` : '–', 'time'],
        ].map(([v, l]) => <div key={l}><dd className="figure text-3xl">{v}</dd><dt className="text-sm text-ground/70">{tx(l)}</dt></div>)}
      </dl>
      {diff != null && extra?.lastAt && (
        <p className="mt-4 text-sm">
          {diff > 0 ? <span className="font-semibold text-volt">{diff}{tx('% more weight moved')}</span> : diff < 0 ? <span>{Math.abs(diff)}{tx('% less weight moved')}</span> : tx('Same weight moved')}
          <span className="text-ground/70"> {tx('than last time (')}{new Date(extra.lastAt).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short' })}).</span>
        </p>
      )}
      {prs.length > 0 && (
        <div className="mt-4">
          <p className="font-semibold">{prs.length === 1 ? tx('New record') : tx('{n} new records', { n: prs.length })}<Explain term="pr" /></p>
          <ul className="mt-1 space-y-1 text-sm">
            {prs.map((r) => <li key={`${r.exercise_name}${r.metric}`}><span className="mr-2 rounded-sm bg-volt px-1.5 py-0.5 text-xs font-semibold text-volt-ink">{tx('PR')}</span>{r.metric === 'fastest_time' ? tx(`${comma(Math.round(Number(r.distance_m ?? 0) / 100) / 10)} km`) : exName(r.exercise_name)}: {val(r)} ({tx(METRIC[r.metric] ?? r.metric)})</li>)}
          </ul>
        </div>
      )}
      <NextTraining name={name} kind={kind} startedAt={about.startedAt} exercises={about.exercises} className="mt-4 text-sm" />
      {!coach && extra && <><BellaMoment workoutId={id} /><BadgeMoment workoutId={id} /></>}
      {!coach && extra && <button onClick={() => setShare(true)} className="btn mt-5 border border-ground/30 text-ground hover:bg-ground/10">{tx('Share this training')}</button>}
      {share && <ShareSheet card={workoutCard(sum, about.title, about.startedAt)} workoutId={id} onClose={() => setShare(false)} />}
    </section>
  );
}

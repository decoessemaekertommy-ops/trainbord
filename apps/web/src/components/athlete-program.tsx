'use client';
// A client's program for the coach, on the client's own page: every week with its workouts, and per workout the
// exercises. Tap an exercise for how it is done. Workouts and exercises load when the program is opened.
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { PlanTimeDialog } from '@/app/app/plan-time';
import { toast } from '@/lib/toast';
import { friendly } from '@/lib/errors';
import { giveAlone, startWithClient } from '@/lib/program';
import { useEffect, useState } from 'react';
import { fitTime, shownMinutes } from '@trainbord/core/session-time';
import { byProgramOrder, type WorkoutState } from '@trainbord/core/progress';
import { prescription } from '@trainbord/core/workout';
import { ExerciseInfo } from '@/components/exercise-info';
import { type LockedWorkout } from '@/components/locked-week';
import { ProgramStretch } from '@/components/program-stretch';
import { type Kind, kindBar } from '@/lib/data';
import { useT } from '@/lib/i18n';
import { exName, exText } from '@/lib/i18n/exercises';
import { supabase, userId } from '@/lib/supabase';

type Item = { position: number; exercise_name: string; group_label: string | null; notes: string | null; sets: number | null; reps_min: number | null; reps_max: number | null; load_kg: number | null;
  load_pct_1rm: number | null; rpe: number | null; rest_s: number | null; duration_s: number | null; distance_m: number | null; pace_s_per_km: number | null; tempo: string | null };
type Workout = { id: string; week: number; day: number | null; position: number; title: string; kind: Kind; est_minutes: number | null; notes: string | null; plan_items: Item[] };
type Data = { workouts: Workout[]; locked: LockedWorkout[]; mine: boolean };
const tomorrowEvening = () => { const x = new Date(); x.setDate(x.getDate() + 1); x.setHours(18, 0, 0, 0); return x; };
const DAY = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const STATE: Record<WorkoutState, string> = { done: 'Done', planned: 'Planned', skipped: 'Skipped' };

export function AthleteProgram({ planId, startWeek, state, minutes, sessions, client, onChange }: {
  /** whose program it is: then the coach can start a workout with them, or give it to do alone */
  client?: { assignment: string; athlete: string; name: string }; onChange?: () => void;
  planId: string; startWeek: number; state: Map<string, WorkoutState>;
  /** time per workout of this client: the workouts are shown as they get them */
  minutes?: number | null;
  /** the client's own session per workout of the program, when there is one */
  sessions: Map<string, string>;
}) {
  const tx = useT();
  const [d, setD] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);
  const [again, setAgain] = useState(0);
  const [week, setWeek] = useState(startWeek);
  const [info, setInfo] = useState<string | null>(null);
  const router = useRouter();
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [alone, setAlone] = useState<Workout | null>(null);   // choosing the day for a workout to do alone
  async function startNow(w: Workout) {
    if (!client) return;
    setBusy(w.id); setError('');
    try { router.push(`/app/workout?id=${await startWithClient({ id: client.assignment, minutes }, w.id, client.athlete)}`); }
    catch (e) { setBusy(''); setError(friendly(e)); }
  }

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const [me, p, w, l] = await Promise.all([
          userId(),
          supabase.from('plans').select('owner_id').eq('id', planId).maybeSingle(),
          supabase.from('plan_workouts').select('id, week, day, position, title, kind, est_minutes, notes, plan_items(position, exercise_name, group_label, notes, sets, reps_min, reps_max, load_kg, load_pct_1rm, rpe, rest_s, duration_s, distance_m, pace_s_per_km, tempo)').eq('plan_id', planId),
          supabase.rpc('locked_preview', { p_plan: planId }),
        ]);
        if (!live) return;
        if (w.error) return setFailed(true);
        setD({ workouts: ((w.data ?? []) as unknown as Workout[]).sort(byProgramOrder), locked: (l.data ?? []) as LockedWorkout[], mine: p.data?.owner_id === me });
      } catch { if (live) setFailed(true); }
    })();
    return () => { live = false; };
  }, [planId, again]);

  if (failed) return <p role="alert" className="mt-4 text-sm text-danger">{tx('The workouts could not be loaded.')}{' '}<button onClick={() => { setFailed(false); setAgain((x) => x + 1); }} className="underline underline-offset-4">{tx('Try again')}</button></p>;
  if (!d) return <p className="mt-4 text-sm text-muted">{tx('Loading workouts…')}</p>;
  const weeks = [...new Set([...d.workouts, ...d.locked].map((w) => w.week))].sort((a, b) => a - b);
  if (!weeks.length) return <p className="mt-4 text-sm text-muted">{tx('This program has no workouts yet.')}</p>;
  const at = weeks.includes(week) ? week : weeks[0];
  const list = d.workouts.filter((w) => w.week === at).map((w) => ({ ...w, est_minutes: shownMinutes(w, minutes), plan_items: fitTime(w.plan_items, w, minutes) })), locked = d.locked.filter((w) => w.week === at && !d.workouts.some((x) => x.week === at));

  return (
    <div className="mt-4 border-t border-line pt-4">
      <p className="mb-1.5 text-sm font-semibold">{tx('Week')}</p>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label={tx('Week')}>
        {weeks.map((wk) => (
          <button key={wk} type="button" aria-pressed={wk === at} onClick={() => setWeek(wk)}
            className="min-h-10 min-w-10 rounded-md border border-line px-3 text-sm tabular-nums hover:border-muted aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface">{wk}</button>
        ))}
      </div>
      {locked.length > 0 && <p className="mt-3 text-sm text-muted">{tx('The exercises of this week are not open for this client yet.')}</p>}
      <ul className="mt-3 space-y-2">
        {locked.map((w) => <li key={`${w.day}-${w.position}`} className="rounded-md border border-line px-4 py-3 text-muted">{exText(w.title)}</li>)}
        {list.map((w) => {
          const st = state.get(w.id), session = sessions.get(w.id);
          return (
            <li key={w.id} className="rounded-md border border-line">
              <details className="group">
                <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 hover:bg-raised [&::-webkit-details-marker]:hidden">
                  <span className={`h-9 w-1 shrink-0 rounded-full ${kindBar[w.kind]}`} aria-hidden="true" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{exText(w.title)}</span>
                    <span className="block text-sm text-muted">{[w.day && tx(DAY[w.day - 1]), w.est_minutes && `${w.est_minutes} min`, tx(w.plan_items.length === 1 ? '1 exercise' : '{n} exercises', { n: w.plan_items.length }), st && tx(STATE[st])].filter(Boolean).join(' · ')}</span>
                  </span>
                  <span aria-hidden="true" className="text-muted transition-transform group-open:rotate-90">›</span>
                </summary>
                {w.notes && <p className="border-t border-line px-4 py-3 text-sm text-muted">{exText(w.notes)}</p>}
                {!w.plan_items.length ? <p className="border-t border-line px-4 py-3 text-sm text-muted">{tx('No exercises in this workout.')}</p> : (
                  <ol className="divide-y divide-line border-t border-line">
                    {[...w.plan_items].sort((a, b) => a.position - b.position).map((it) => (
                      <li key={it.position} className="px-4 py-3">
                        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                          <button type="button" onClick={() => setInfo(it.exercise_name)} title={tx('How to')} className="text-left font-medium underline decoration-line underline-offset-4 hover:decoration-ink">
                            {it.group_label && <span className="mr-2 text-muted">{it.group_label}</span>}{exName(it.exercise_name)}</button>
                          <span className="text-sm tabular-nums text-muted">{prescription(it).map((f) => (f.label === 'rest' ? `${tx('rest')} ${f.value}` : f.value)).join(' · ')}</span>
                        </div>
                        {it.notes && <p className="mt-1 text-sm text-muted">{exText(it.notes)}</p>}
                      </li>
                    ))}
                  </ol>
                )}
                {w.plan_items.length > 0 && <div className="border-t border-line px-4 py-3"><ProgramStretch names={w.plan_items.map((i) => i.exercise_name)} title={tx(w.title)} /></div>}
                {client && (!st || st === 'skipped') && w.plan_items.length > 0 && (
                  <div className="flex flex-wrap gap-2 border-t border-line px-4 py-3">
                    <button type="button" onClick={() => startNow(w)} disabled={!!busy} className="btn btn-primary min-h-11">{busy === w.id ? tx('Starting…') : tx('Start with {n}', { n: client.name })}</button>
                    <button type="button" onClick={() => setAlone(w)} disabled={!!busy} className="btn btn-quiet min-h-11">{tx('Give to do alone')}</button>
                  </div>
                )}
                {session && <p className="border-t border-line px-4 py-3"><Link href={`/app/workout?id=${session}`} className="text-sm font-semibold underline underline-offset-4">{tx('View session')}</Link></p>}
              </details>
            </li>
          );
        })}
      </ul>
      {d.mine && <p className="mt-3"><Link href={`/app/programs/edit?id=${planId}`} className="text-sm underline underline-offset-4">{tx('Edit this program')}</Link></p>}
      {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
      {alone && client && <PlanTimeDialog client={client.name} title={exText(alone.title)} sub={tx('{n} does this one alone and can open it beforehand.', { n: client.name })} initial={tomorrowEvening()} onClose={() => setAlone(null)}
        onSave={async (when) => { await giveAlone({ id: client.assignment, minutes }, alone.id, client.athlete, when); setAlone(null); toast(tx('Given. It is in the calendar of {n}.', { n: client.name })); onChange?.(); }} />}
      {info && <ExerciseInfo name={info} canSwap={false} preview onSwap={async () => null} onClose={() => setInfo(null)} />}
    </div>
  );
}

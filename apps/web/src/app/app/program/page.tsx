'use client';
import { BreakCard, TakeBreak } from '@/components/pause';
import { TextMorph } from '@/components/motion';
import { exName, exProgram, exText } from '@/lib/i18n/exercises';
import { t as tr, dateLocale, useT } from '@/lib/i18n';
import { DownloadProgram } from '@/components/download-program';
import { ProgramStretch } from '@/components/program-stretch';
import { byProgramOrder, programWeek } from '@trainbord/core/progress';
import { fitDays } from '@trainbord/core/schedule';
import { fitTime, followsTime, timeOption } from '@trainbord/core/session-time';
import { DayChips, RestNote, TimeChips, daysNeeded } from '@/components/program-days';
import { forPerson } from '@trainbord/core/for-person';
import { personOf, setMinutes } from '@/lib/adapt';
import { myCoached } from '@/lib/coached';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { isoDay, kindBar } from '@/lib/data';
import { type Assignment, type Linked, type PlanWorkout, planProgramWorkout, sessionFor, startProgramWorkout, suggestedDay, withDates } from '@/lib/program';
import { PlanTimeDialog } from '../plan-time';
import { ProgramCheck } from '@/components/program-check';
import { nextCycle } from '@/lib/gym';
import { ProgramGain } from '@/components/program-gain';
import { PhasePlan } from '@/components/phase-plan';
import { PremiumInterest } from '@/components/premium-interest';
import { LockIcon, LockedWeek, type LockedWorkout } from '@/components/locked-week';
import { readCache, writeCache } from '@/lib/cache';
import { supabase, userId } from '@/lib/supabase';
import { ExerciseInfo } from '@/components/exercise-info';
import { type Busy, loadOf } from '@trainbord/core/rest';
import { CatchUp } from '@/components/catch-up';
import { Explain, mentionsZones } from '@/components/explain';
import { friendly } from '@/lib/errors';
import { CheckIcon } from '@/components/icons';
import { FirstUp } from '@/components/first-up';

// An athlete's assigned program: every week and workout, what is done, and a Start button for each workout.

type Item = { id: string; position: number; rest_s: number | null; exercise_name: string; notes: string | null; sets: number | null; reps_min: number | null; reps_max: number | null; duration_s: number | null; distance_m: number | null; group_label: string | null; tempo: string | null };
type Plan = { title: string; description: string; duration_weeks: number | null; goal?: string | null };
type Data = { today: string; me: string; athlete?: string; a: Assignment; plan: Plan; workouts: PlanWorkout[]; linked: Linked[]; locked: LockedWorkout[]; phases?: { week: number; phase: number }[] };

export default function Page() {
  const tx = useT();
  return <Suspense fallback={<p className="text-muted">{tx('Loading program…')}</p>}><Program /></Suspense>;
}

function Program() {
  const tx = useT();
  const id = useSearchParams().get('a') ?? '';
  const router = useRouter();
  const [d, setD] = useState<Data | null>(() => readCache<Data>(`program:${id}`));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [open, setOpen] = useState<number | null>(null);
  const [planning, setPlanning] = useState<PlanWorkout | null>(null);   // choosing a day and time
  const [v, setV] = useState(0);
  const [shownItems, setShownItems] = useState<string | null>(null);   // workout whose exercises are open
  const [items, setItems] = useState<Record<string, Item[] | 'error'>>({});
  const [info, setInfo] = useState<string | null>(null);   // exercise name in the info dialog

  async function toggleItems(w: string) {
    if (shownItems === w) return setShownItems(null);
    setShownItems(w);
    if (items[w]) return;
    const { data, error } = await supabase.from('plan_items').select('id, position, exercise_name, notes, sets, reps_min, reps_max, rest_s, duration_s, distance_m, group_label, tempo').eq('plan_workout_id', w).order('position');
    const person = error ? null : await personOf(id).catch(() => null);
    setItems((x) => ({ ...x, [w]: error ? 'error' : forPerson((data ?? []) as Item[], person) }));
  }

  useEffect(() => {
    let live = true;
    (async () => {
      const { data: a } = await supabase.from('plan_assignments').select('id, plan_id, start_date, assigned_by, days, minutes, athlete_id, plans(title, description, duration_weeks, goal)').eq('id', id).maybeSingle();
      if (a && (await myCoached()).programs.some((x) => x.id === a.id)) { if (live) setError(tr('Your coach guides you through this program. After every training you see what you did in your calendar.')); return; }
      if (!a?.plans) { if (live) setError(tr('This program was not found or is no longer assigned to you.')); return; }
      const [w, l, lk, me, ph] = await Promise.all([
        supabase.from('plan_workouts').select('id, week, day, position, title, kind, est_minutes, notes').eq('plan_id', a.plan_id),
        supabase.from('workouts').select('id, plan_workout_id, status, scheduled_at').eq('assignment_id', a.id),
        supabase.rpc('locked_preview', { p_plan: a.plan_id }),   // weeks without access: titles only
        userId(),
        supabase.rpc('plan_phases', { p_plan: a.plan_id }),
      ]);
      if (!live) return;
      const { plans, ...rest } = a;
      const fresh: Data = { today: isoDay(new Date()), me, athlete: a.athlete_id, locked: (lk.data ?? []) as LockedWorkout[], a: rest as Assignment, plan: plans as Plan, workouts: withDates(a, ((w.data ?? []) as PlanWorkout[]).sort(byProgramOrder)), linked: (l.data ?? []) as Linked[], phases: ph.data ?? [] };
      writeCache(`program:${id}`, fresh);
      setD(fresh);
    })();
    return () => { live = false; };
  }, [id, v]);

  if (error) return <p role="alert" className="text-danger">{error} <Link href="/app" className="underline">{tx('Back to home')}</Link></p>;
  if (!d) return <p className="text-muted">{tx('Loading program…')}</p>;

  const by = sessionFor(d.linked);
  const done = d.workouts.filter((w) => by.get(w.id)?.status === 'completed').length;
  const next = d.workouts.find((w) => !['completed', 'skipped'].includes(by.get(w.id)?.status ?? ''));
  const dayOf = (w: PlanWorkout) => { const s = by.get(w.id); return s?.scheduled_at && s.status !== 'skipped' ? isoDay(new Date(s.scheduled_at)) : isoDay(suggestedDay(d.a.start_date, w)); };
  // nothing done or begun yet, and its day has not passed: the first training is the only thing that matters
  const first = !done && !!next && d.a.assigned_by === d.me && !d.linked.some((l) => ['in_progress', 'skipped'].includes(l.status)) && dayOf(next) >= d.today;
  const lockedWeeks = new Set(d.locked.map((w) => w.week).filter((wk) => !d.workouts.some((o) => o.week === wk)));
  const weeks = [...new Set([...d.workouts.map((w) => w.week), ...lockedWeeks])].sort((x, y) => x - y);
  const self = d.a.assigned_by === d.me;   // started from the catalogue: the athlete may stop it
  const nowWeek = programWeek(d.a.start_date, d.today, d.plan.duration_weeks);
  const shown = open ?? (next?.week ?? nowWeek ?? 1);
  const perWeek = d.workouts.filter((w) => w.week === weeks[0]).length;

  // each workout has its own day; it can be started from that day on, or moved to another day
  const canStart = (w: PlanWorkout) => by.get(w.id)?.status === 'in_progress' || dayOf(w) <= d.today;
  const dayText = (key: string) => (key === d.today ? tx('Today') : new Date(`${key}T12:00`).toLocaleDateString(dateLocale(), { weekday: 'short', day: 'numeric', month: 'short' }));

  const missed = d.workouts.filter((w) => {
    const s = by.get(w.id);
    if (s && s.status !== 'planned') return false;
    if (s) return !!s.scheduled_at && isoDay(new Date(s.scheduled_at)) < d.today;
    return isoDay(suggestedDay(d.a.start_date, w)) < d.today;
  }).map((w) => ({ a: d.a, w, existing: by.get(w.id), program: exText(d.plan.title) }));
  // the other workouts of the program, done or coming, with what they ask of the body
  const since = isoDay(new Date(new Date(`${d.today}T12:00`).getTime() - 3 * 864e5));
  const busyBut = (but?: string): Busy[] => d.workouts.filter((w) => w.id !== but && by.get(w.id)?.status !== 'skipped').map((w) => ({ w, day: dayOf(w) }))
    .filter(({ w, day }) => day >= d.today || (day >= since && by.get(w.id)?.status === 'completed')).map(({ w, day }) => ({ day, title: w.title, load: loadOf(w) }));

  async function stop() {
    if (!confirm(tx('Stop "{a}"? Its workouts leave your calendar. What you already did stays in your progress.', { a: tx(d!.plan.title) }))) return;
    const { error } = await supabase.from('plan_assignments').update({ status: 'cancelled' }).eq('id', d!.a.id);
    if (error) return setError(tx('The program could not be stopped. Try again.'));
    router.push('/app');
  }

  async function start(w: PlanWorkout) {
    setBusy(w.id); setError('');
    try { router.push(`/app/workout?id=${await startProgramWorkout(d!.a, w, by.get(w.id))}`); }
    catch (e) { setBusy(''); setError(friendly(e)); }
  }

  return (
    <div className="max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href={self ? '/app/programs' : '/app'} className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline">{self ? tx('← All programs') : tx('← Home')}</Link>
        <span className="flex flex-wrap items-center gap-x-5">{next && <TakeBreak key={`t${v}`} onChange={() => setV((x) => x + 1)} />}
        {self && <button onClick={stop} className="text-sm text-muted underline underline-offset-4 hover:text-ink">{tx('Stop this program')}</button>}</span>
      </div>
      <h1 className="mt-4 text-[clamp(36px,5vw,56px)]">{exText(d.plan.title)}</h1>
      <p className="mt-1 text-muted">
        {d.plan.duration_weeks ? `${tx('{n} weeks', { n: d.plan.duration_weeks })} · ` : ''}{perWeek}{tx('× per week')}
        {nowWeek >= 1 && d.plan.duration_weeks && nowWeek <= d.plan.duration_weeks ? tx(' · you are in week {a}', { a: nowWeek }) : ''}
      </p>
      {first && next && <FirstUp athlete={d.athlete} today={d.today} first={{ title: next.title, day: dayOf(next), minutes: next.est_minutes }} busy={busy === next.id} onStart={() => start(next)} onOther={() => setPlanning(next)}
        then={d.workouts.filter((w) => w.id !== next.id && w.week === next.week && dayOf(w) > dayOf(next)).slice(0, 3).map((w) => ({ title: w.title, day: dayOf(w) }))} />}
      {!first && <div className="mt-4 max-w-md">
        <div className="h-2 rounded-full bg-raised" aria-hidden="true"><div className="h-full rounded-full bg-turf" style={{ width: `${d.workouts.length ? (done / d.workouts.length) * 100 : 0}%` }} /></div>
        <p className="mt-1 text-sm text-muted">{done} {tx('of')}{' '}{d.workouts.length} {tx('workouts done')}</p>
      </div>}
      <div className="mt-4"><DownloadProgram planId={d.a.plan_id} assignment={d.a} /></div>

      <BreakCard key={`b${v}`} onChange={() => setV((x) => x + 1)} />
      {first ? null : next ? (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-lg bg-ink px-6 py-5 text-ground">
          <p className="text-lg"><span className="font-semibold">{tx('Next:')}</span> {dayText(dayOf(next))} · {tx(next.title)}{next.est_minutes ? ` · ${next.est_minutes} min` : ''}</p>
          <span className="flex gap-2">
            {(!by.get(next.id) || by.get(next.id)?.status === 'planned') && (
              <button onClick={() => setPlanning(next)} className="btn border border-ground/30 text-ground hover:bg-ground/10">
                {tx('Another day')}
              </button>
            )}
            {canStart(next) && <button onClick={() => start(next)} disabled={!!busy} className="btn btn-volt">
              {busy === next.id ? tx('Starting…') : by.get(next.id)?.status === 'in_progress' ? tx('Continue') : tx('Start workout')}
            </button>}
          </span>
        </div>
      ) : lockedWeeks.size ? (
        <div className="mt-6 rounded-lg border border-line bg-surface px-5 py-4"><p><span className="font-semibold">{tx('Week 1 done.')}</span> {tx('The next weeks are part of Trainbord Premium, which is coming soon.')}</p><PremiumInterest className="mt-3" /></div>
      ) : <p className="mt-6 rounded-lg border border-line bg-surface px-5 py-4 font-semibold">{tx('Program finished. Every week of it is in your history.')}</p>}
      {self && !lockedWeeks.size && d.athlete && <ProgramCheck key={`e${v}`} of={{ id: d.a.id, start: d.a.start_date, title: d.plan.title, goal: d.plan.goal ?? '', weeks: d.plan.duration_weeks, phases: d.phases ?? [], work: d.workouts.map((w) => ({ week: w.week, state: by.get(w.id)?.status ?? '' })) }} athlete={d.athlete} onDone={() => setV((x) => x + 1)}
        after={!next && done > 0 && <><ProgramGain assignment={d.a.id} /><Link href={nextCycle(d.plan.title, d.plan.goal ?? '')} className="btn btn-quiet mt-4">{tx('Make the next cycle')}</Link></>} />}
      {!self && !next && !lockedWeeks.size && done > 0 && <ProgramGain assignment={d.a.id} />}
      {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
      {missed.length > 0 && <CatchUp missed={missed} busy={busyBut()} onDone={() => setV((x) => x + 1)} />}

      {d.plan.description && <About text={exProgram(d.plan.description)} />}

      <PhasePlan plain weeks={d.phases ?? []} week={shown} onWeek={setOpen} />

      <h2 className="mt-10 text-[28px]">{tx('Weeks')}</h2>
      <p className="mt-1 text-sm text-muted">{tx('Every workout stands on its own day, also in your')}{' '}<Link href="/app/calendar" className="underline underline-offset-4">{tx('calendar')}</Link>{tx('. Does a day not suit you? Choose Another day.')}</p>
      <MyDays a={d.a} own={d.a.assigned_by === d.me} slots={d.workouts} onDone={() => setV((x) => x + 1)} />
      <div className="mt-4 flex flex-wrap gap-1.5" role="tablist" aria-label={tx('Week')}>
        {weeks.map((wk) => {
          const list = d.workouts.filter((w) => w.week === wk);
          const all = list.every((w) => by.get(w.id)?.status === 'completed');
          return (
            <button key={wk} role="tab" aria-selected={wk === shown} onClick={() => setOpen(wk)}
              className={`min-h-10 min-w-10 rounded-md border px-3 text-sm tabular-nums ${wk === shown ? 'border-ink bg-ink text-surface' : 'border-line bg-surface hover:border-muted'}`}>
              {wk}{lockedWeeks.has(wk) ? <LockIcon /> : all ? <CheckIcon size={14} className="ml-1 inline-block align-[-2px]" /> : ''}
            </button>
          );
        })}
      </div>
      {lockedWeeks.has(shown) ? <LockedWeek week={shown} lastWeek={weeks[weeks.length - 1]} list={d.locked.filter((w) => w.week === shown)} /> : (
      <ul className="mt-4 divide-y divide-line rounded-lg border border-line bg-surface" role="tabpanel" aria-label={tx('Week {a}', { a: shown })}>
        {d.workouts.filter((w) => w.week === shown).map((w) => {
          const s = by.get(w.id);
          const label = s?.status === 'completed' ? tx('Done') : s?.status === 'in_progress' ? tx('In progress') : s?.status === 'planned' ? tx('Planned') : s?.status === 'skipped' ? tx('Skipped') : '';
          return (
            <li key={w.id} className="px-4 py-4 sm:px-5"><div className="flex flex-wrap items-center gap-x-4 gap-y-3">
              <span className={`h-10 w-1 shrink-0 rounded-full ${kindBar[w.kind]}`} aria-hidden="true" />
              <span className="shrink-0 text-sm text-muted sm:w-24">{dayText(dayOf(w))}</span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{exText(w.title)}</span>
                <span className="block text-sm text-muted">{[w.est_minutes && `${w.est_minutes} min`, label, s?.status === 'planned' && s.scheduled_at && new Date(s.scheduled_at).toLocaleString(dateLocale(), { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })].filter(Boolean).join(' · ')}</span>
              </span>
              <span className="flex gap-2 max-sm:w-full max-sm:[&>*]:flex-1">
              {(!s || s.status === 'skipped' || s.status === 'planned') && (
                <button onClick={() => setPlanning(w)} className="btn btn-quiet">{tx('Another day')}</button>
              )}
              {s?.status === 'completed'
                ? <Link href={`/app/workout?id=${s.id}`} className="btn btn-quiet">{tx('View')}</Link>
                : canStart(w) && <button onClick={() => start(w)} disabled={!!busy} className="btn btn-quiet">{busy === w.id ? tx('Starting…') : s?.status === 'in_progress' ? tx('Continue') : tx('Start')}</button>}
              </span></div>
              <button onClick={() => toggleItems(w.id)} aria-expanded={shownItems === w.id} className="mt-2 min-h-10 text-sm text-muted underline underline-offset-4 hover:text-ink sm:ml-36">
                {shownItems === w.id ? tx('Hide exercises') : tx('Show exercises')}
              </button>
              {shownItems === w.id && <ItemList title={w.title} list={Array.isArray(items[w.id]) ? fitTime(items[w.id] as Item[], w, d.a.minutes) : items[w.id]} onInfo={setInfo} />}
            </li>
          );
        })}
      </ul>
      )}
      {info && <ExerciseInfo name={info} canSwap={false} preview onSwap={async () => null} onClose={() => setInfo(null)} />}
      {planning && (() => {
        const s = by.get(planning.id);
        const sug = suggestedDay(d.a.start_date, planning); sug.setHours(18, 0, 0, 0);
        const initial = s?.status === 'planned' && s.scheduled_at ? new Date(s.scheduled_at) : sug < new Date() ? new Date(new Date().setHours(18, 0, 0, 0)) : sug;
        return <PlanTimeDialog title={tx(planning.title)} sub={planning.est_minutes ? tx('Week {a} · about {b} min', { a: planning.week, b: planning.est_minutes }) : tx('Week {a}', { a: planning.week })} initial={initial} load={loadOf(planning)} busy={busyBut(planning.id)}
          onClose={() => setPlanning(null)} onSave={async (when) => { await planProgramWorkout(d.a, planning, when, s); setPlanning(null); setV((x) => x + 1); }} />;
      })()}
    </div>
  );
}

/** The fixed days of this program, and changing them: everything not done yet moves along. */
function MyDays({ a, own, slots, onDone }: { a: Assignment; own: boolean; slots: PlanWorkout[]; onDone: () => void }) {
  const tx = useT();
  const now = a.days?.length ? a.days : [...fitDays(slots.map((s) => s.day ?? 1)).values()];
  const [pick, setPick] = useState<number[] | null>(null);
  const [min, setMin] = useState(timeOption(a.minutes)), [busy, setBusy] = useState(false);
  // only in a program they started themselves: a coach's program stays as the coach wrote it, an hour with a trainer
  const timed = own && slots.some((w) => w.kind === 'strength' && (followsTime(w) || w.est_minutes === timeOption(a.minutes)));   // running and riding keep their own length
  const [error, setError] = useState('');
  const names = now.map((n) => tx(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][n - 1])).join(', ');
  async function save() {
    if (!pick?.length) return setError(tx('Choose at least one day.'));
    setBusy(true);
    const { error } = await supabase.from('plan_assignments').update({ days: pick }).eq('id', a.id);
    if (error) { setBusy(false); return setError(tx('This could not be saved. Check your connection and try again.')); }
    try { if (timed && min !== timeOption(a.minutes)) await setMinutes(a.id, min); } catch (e) { setBusy(false); return setError(friendly(e)); }
    setBusy(false); setPick(null); setError(''); onDone();
  }
  return (
    <div className="mt-3">
      <p className="text-sm">{tx('Training days:')} <span className="font-semibold">{names}</span>{timed ? ` · ${timeOption(a.minutes)} min` : ''} · <button onClick={() => { setPick(pick ? null : now); setMin(timeOption(a.minutes)); }} aria-expanded={!!pick} className="min-h-10 underline underline-offset-4">{pick ? tx('Cancel') : tx('Change')}</button></p>
      <RestNote slots={slots} days={pick ?? now} className="text-sm text-muted" />
      {pick && (
        <div className="mt-2 rounded-lg border border-line bg-surface p-4">
          <DayChips value={pick} onChange={setPick} />
          <p className="mt-2 text-sm text-muted">{tx('Workouts you did or planned yourself stay where they are.')}</p>
          {pick.length > 0 && pick.length < daysNeeded(slots) && <p className="mt-1 text-sm">{tx('This program needs {n} days a week. You chose {m}, so we add the days that fit best.', { n: daysNeeded(slots), m: pick.length })}</p>}
          {timed && (
            <div className="mt-4">
              <p className="mb-1.5 text-sm">{tx('Time per workout')}</p>
              <TimeChips value={min} onChange={setMin} />
              <p className="mt-2 text-sm text-muted">{tx('Less time: fewer small exercises, the main lifts stay. More time: extra sets. This is for strength workouts; runs and rides keep their own length.')}</p>
            </div>
          )}
          <button onClick={save} disabled={busy} className="btn btn-primary mt-4"><TextMorph>{busy ? tx('Saving…') : tx('Save')}</TextMorph></button>
        </div>
      )}
      {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
    </div>
  );
}

/** What the program is about: the first part, the rest on request. */
function About({ text }: { text: string }) {
  const tx = useT();
  const [all, setAll] = useState(false);
  const [first, ...rest] = text.split(/\n\s*\n/);
  return (
    <div className="mt-6 max-w-[70ch] text-muted">
      <p className="whitespace-pre-wrap">{all ? text : first}</p>
      {rest.length > 0 && <button onClick={() => setAll(!all)} aria-expanded={all} className="min-h-10 text-sm font-semibold text-ink underline underline-offset-4">{all ? tx('Less') : tx('Read more')}</button>}
    </div>
  );
}

function amount(i: Item) {
  const reps = i.reps_min && i.reps_max && i.reps_max !== i.reps_min ? `${i.reps_min}–${i.reps_max}` : i.reps_min ?? i.reps_max;
  const what = reps ? tr('{n} reps', { n: reps }) : i.duration_s ? `${i.duration_s >= 60 && i.duration_s % 60 === 0 ? `${i.duration_s / 60} min` : `${i.duration_s} s`}` : i.distance_m ? `${i.distance_m} m` : '';
  return [i.sets && i.sets > 1 ? `${i.sets} ×` : '', what].filter(Boolean).join(' ');
}

/** The exercises of one workout; tap a name for how it is done and which muscles it trains. */
function ItemList({ list, title, onInfo }: { title: string; list: Item[] | 'error' | undefined; onInfo: (name: string) => void }) {
  const tx = useT();
  if (!list) return <p className="mt-2 text-sm text-muted sm:ml-36">{tx('Loading exercises…')}</p>;
  if (list === 'error') return <p role="alert" className="mt-2 text-sm text-danger sm:ml-36">{tx('The exercises could not be loaded. Try again.')}</p>;
  if (!list.length) return <p className="mt-2 text-sm text-muted sm:ml-36">{tx('No exercises in this workout.')}</p>;
  return (
    <ol className="mt-2 space-y-1 sm:ml-36">
      {list.map((i) => (
        <li key={i.id} className="flex flex-wrap items-baseline gap-x-3 text-sm">
          <button onClick={() => onInfo(i.exercise_name)} className="text-left font-medium underline decoration-line underline-offset-4 hover:decoration-ink">{exName(i.exercise_name)}</button>
          <span className="text-muted tabular-nums">{amount(i)}</span>
        </li>
      ))}
      {list.some((i) => mentionsZones(i.exercise_name) || mentionsZones(i.notes) || /rustig|vlot|duurloop|interval/i.test(i.exercise_name)) && (
        <li className="pt-1 text-xs text-muted">{tx('How fast is easy, zone 2 or threshold pace?')}<Explain term="zones" /></li>
      )}
      <li className="pt-1 text-xs text-muted">{tx('Tap an exercise to see how it is done and which muscles it trains.')}</li>
      <li className="pt-2"><ProgramStretch names={list.map((i) => i.exercise_name)} title={title} /></li>
    </ol>
  );
}

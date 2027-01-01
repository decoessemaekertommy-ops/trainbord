'use client';
import { allFree } from '@/lib/free';
import { BreakCard } from '@/components/pause';
import { exName, exText } from '@/lib/i18n/exercises';
import { t as tr, dateLocale, useT } from '@/lib/i18n';
import { MEAL_PHOTO, Photo, WorkoutStrip } from '@/components/photo';
import { CheckWaiting } from '@/components/program-check';
import { AutoAdapt } from '@/components/auto-adapt';
import { needsParent } from '@/lib/guardian';
import type { Database } from '@trainbord/db';
import { duration, kg, weekStart } from '@trainbord/core';
import Link from 'next/link';
import { type RecordWithStart, byProgramOrder, mondayOf, programWeek, recordGain, recordsWithStart, weekStreak, weekTarget } from '@trainbord/core/progress';
import { PHASE_SHORT, type Phase } from '@trainbord/core/phases';
import { ProgressRing } from '@/components/magic';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ExerciseInfo } from '@/components/exercise-info';
import { noteParts } from '@trainbord/core/plain';
import { useMyCoaching } from './nav';
import { HOME_WORKOUTS, INTRO } from '@trainbord/core/home-workouts';
import { OwnWorkoutsDialog } from './home-workouts';
import { Recovery, useWatchReadiness } from './recovery';
import { MEAL_LABEL, type Recipe, TAG_LABEL, loadRecipes, recipeOfDay } from '@/lib/recipes';
import { type Kind, formatLabel, isoDay, kindBar } from '@/lib/data';
import { myAthleteId } from '@/lib/nutrition';
import { type Linked, type PlanWorkout, planProgramWorkout, sessionFor, skipProgramWorkout, skipSession, startProgramWorkout, suggestedDay, withDates } from '@/lib/program';
import { PlanTimeDialog } from './plan-time';
import { type Coached, type CoachedProgram, closedTitle, myCoached } from '@/lib/coached';
import { readCache, writeCache } from '@/lib/cache';
import { supabase, userId } from '@/lib/supabase';
import { IntakeCard } from '@/components/intake-card';
import { StartPath } from '@/components/start-path';
import { FirstUp } from '@/components/first-up';
import { type OpenWorkout, OpenWorkouts } from '@/components/open-workout';
import { ReminderAsk } from '@/components/reminder-ask';
import { syncReminders } from '@/lib/training-reminders';
import { GettingStarted } from '@/components/getting-started';
import { MyPasses } from '@/components/session-passes';
import { type Busy, type Load, loadOf } from '@trainbord/core/rest';
import { CatchUp, type Missed, restDay } from '@/components/catch-up';
import { load } from '@trainbord/core/recovery';
import { QuickWorkout } from '@/components/quick-workout';
import { SubmitButton } from '@/components/submit-button';
import { friendly } from '@/lib/errors';
import { BadgeStrip } from '@/components/badges';
import { BellaStrip } from '@/components/bella-growth';
import { BellaRest } from '@/components/bella-rest';
import { lastMonth, monthName } from '@/lib/month';
import { shiftWeek, weekToReview } from '@/lib/week';
import { Goals } from '@/components/goals';
import { MyHomework } from '@/components/homework';
import { daysUntil } from '@trainbord/core/homework';
import { Fold } from '@/components/fold';

type Coach = { link: string; name: string };
type Session = { hidden_content?: boolean | null; id: string; title: string; format: string; kind: Kind; scheduled_at: string; planned_minutes: number; status: string };
type Program = { id: string; plan_id: string; start_date: string; assigned_by: string | null; days?: number[] | null; minutes?: number | null; plans: { title: string; description: string; duration_weeks: number | null; goal?: string | null } | null;
  workouts: PlanWorkout[]; linked: Linked[]; phases?: { week: number; phase: number }[] };
type Record = RecordWithStart;
type Data = { me: string; uid?: string; first: string; noProfile: boolean; coaches: Coach[]; sessions: Session[]; programs: Program[]; records: Record[];
  done: { day: string; minutes: number }[]; checkinSent: boolean; meal: Recipe | null;
  word?: { id: string; text: string; from: string; at: string } | null;   // what the coach said after the last training
  coached?: Coached;   // with a coach who keeps the program closed: where they are in it
  last?: { id: string; title: string; at: string; rated: boolean }[];   // the last trainings, to look back at
  withCoach?: boolean;   // said at sign-up that they train with a coach
  lately?: { day: string; title: string; kind: string }[];   // the trainings of the last days, for the rest in between
  intros?: number;   // how often the ten easy minutes were done: that is not yet the first real training
  open?: OpenWorkout[];   // started on an earlier day, never finished
  history?: string[];   // days with a completed session, last 12 weeks (for the streak and the count)
};

const day = (iso: string) => new Date(iso).toLocaleDateString(dateLocale(), { weekday: 'short', day: 'numeric', month: 'short' });
const time = (iso: string) => new Date(iso).toLocaleTimeString(dateLocale(), { hour: '2-digit', minute: '2-digit' });
const DIST: { [m: number]: string } = { 1000: '1 km', 5000: '5 km', 10000: '10 km', 21097.5: 'Half marathon', 42195: 'Marathon' };

function recordValue(r: Pick<Record, 'metric' | 'value'>) {
  if (r.metric === 'max_reps') return `${r.value} ${tr('reps')}`;
  if (r.metric === 'fastest_time') return duration(r.value);
  return `${kg(r.value)} kg`;
}
function recordLabel(r: Record) {
  if (r.metric === 'fastest_time') return tr(DIST[r.distance_m ?? 0] ?? `${kg((r.distance_m ?? 0) / 1000)} km`);
  return `${exName(r.exercise_name)}${r.metric === 'e1rm' ? tr(', estimated 1RM') : r.metric === 'max_reps' ? tr(', most reps') : ''}`;
}
/** "+10 kg since 16 Nov", "1:20 faster since 16 Nov" */
function gainText(r: Record) {
  const g = recordGain(r);
  if (!g || !r.first) return '';
  const since = new Date(r.first.at).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short' });
  if (r.metric === 'fastest_time') return tr('{t} faster since {d}', { t: duration(g), d: since });
  return tr('+{v} since {d}', { v: r.metric === 'max_reps' ? `${g} ${tr('reps')}` : `${kg(g)} kg`, d: since });
}

const cacheHome = (d: Data) => { writeCache('home-athlete', d); return d; };

export function AthleteHome() {
  const tx = useT();
  const router = useRouter();
  const [busy, setBusy] = useState('');
  const [startErr, setStartErr] = useState('');
  const [d, setD] = useState<Data | null>(() => readCache<Data>('home-athlete'));   // last time's screen at once, then fresh
  const [error, setError] = useState('');
  const [active, setActive] = useState(0);
  const [home, setHome] = useState(false);
  const [quick, setQuick] = useState(false);
  const [checkin, setCheckin] = useState(false);
  const [timing, setTiming] = useState<{ title: string; sub: string; load: Load[]; busy: Busy[]; initial: Date; save: (d: Date) => Promise<void> } | null>(null);
  const [skipped, setSkipped] = useState<{ title: string; undo: () => Promise<void> } | null>(null);   // the last thing marked as not done
  const [v, setV] = useState(0);   // the weekly check-in form, opened from Today or its own card
  const { unread } = useMyCoaching(true, 'home');
  const [caught, setCaught] = useState('');   // what the catch-up did

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const [me, uid] = await Promise.all([myAthleteId(), userId()]);
        const { data: auth } = await supabase.auth.getSession();
        const today = new Date(); today.setHours(0, 0, 0, 0);
        const twoWeeks = new Date(today.getTime() - 14 * 864e5), twelveWeeks = new Date(today.getTime() - 84 * 864e5);
        const [self, links, sessions, programs, records, done, recipes, coached, opened] = await Promise.all([
          supabase.from('athletes').select('first_name, sport').eq('id', me).single(),
          supabase.from('coach_athletes').select('id, coach_id').eq('athlete_id', me).neq('status', 'ended').order('created_at'),
          supabase.from('workouts').select('id, title, format, kind, scheduled_at, planned_minutes, status, hidden_content').eq('athlete_id', me).in('status', ['planned', 'in_progress'])
            .gte('scheduled_at', today.toISOString()).order('scheduled_at').limit(10),
          supabase.from('plan_assignments').select('id, plan_id, start_date, assigned_by, days, minutes, plans(title, description, duration_weeks, goal)').eq('athlete_id', me).eq('status', 'active').order('start_date', { ascending: false }),
          supabase.from('personal_records').select('exercise_name, metric, distance_m, value, achieved_at').eq('athlete_id', me).order('achieved_at', { ascending: false }).limit(300),
          // 12 weeks: the last two for the load, all of them for the streak of weeks
          supabase.from('workouts').select('id, title, kind, format, rpe, purpose, coach_id, coach_message, started_at, ended_at, scheduled_at, planned_minutes').eq('athlete_id', me).eq('status', 'completed').gte('scheduled_at', twelveWeeks.toISOString()).limit(500),
          loadRecipes().catch(() => [] as Recipe[]),   // the meal of the day is a bonus: no error if it fails
          myCoached(),
          supabase.from('workouts').select('id, title, started_at, planned_minutes, workout_sets(completed, completed_at)').eq('athlete_id', me).eq('status', 'in_progress').eq('format', 'self').not('hidden_content', 'is', true).lt('started_at', today.toISOString()).order('started_at', { ascending: false }).limit(5),
        ]);
        const assigns = (programs.data ?? []).filter((a) => !coached.programs.some((x) => x.id === a.id));   // what the coach keeps closed is not in their to-do list
        const [pws, linked, phases] = assigns.length ? await Promise.all([
          supabase.from('plan_workouts').select('id, plan_id, week, day, position, title, kind, est_minutes, notes').in('plan_id', assigns.map((a) => a.plan_id)),
          supabase.from('workouts').select('id, plan_workout_id, status, scheduled_at, assignment_id').in('assignment_id', assigns.map((a) => a.id)),
          Promise.all(assigns.map((a) => supabase.rpc('plan_phases', { p_plan: a.plan_id }).then((r) => r.data ?? []))),
        ]) : [{ data: [] }, { data: [] }, [] as { week: number; phase: number }[][]];
        const coachIds = (links.data ?? []).map((l) => l.coach_id);
        const [names, sent] = coachIds.length ? await Promise.all([
          supabase.rpc('people_names', { p_ids: coachIds }).then((r) => r.data ?? []),
          supabase.from('check_ins').select('id').eq('coach_athlete_id', links.data![0].id).eq('week_start', weekStart(new Date())).not('submitted_at', 'is', null).maybeSingle().then((r) => !!r.data),
        ]) : [[], false];
        // records are only written when beaten: the newest per exercise and metric is the best, the oldest the start
        const best = recordsWithStart(records.data ?? []);
        const doneRows = (done.data ?? []).map((w) => {
          const s = new Date(w.started_at ?? w.scheduled_at ?? Date.now());
          const min = w.started_at && w.ended_at ? Math.round((new Date(w.ended_at).getTime() - s.getTime()) / 60e3) : w.planned_minutes;
          return { day: isoDay(s), minutes: Math.max(0, Math.min(600, min)), at: s };
        });
        if (!live) return;
        setD(cacheHome({
          me, uid, withCoach: !!auth.session?.user.user_metadata?.with_coach, first: self.data?.first_name ?? '', noProfile: !self.data?.sport,
          coaches: (links.data ?? []).map((l) => {
            const p = names.find((n) => n.id === l.coach_id);
            return { link: l.id, name: p ? `${p.first_name} ${p.last_name}`.trim() || tx('Your coach') : tx('Your coach') };
          }),
          sessions: ((sessions.data ?? []) as unknown as Session[]).map(closedTitle), coached,
          word: (() => { const w = [...(done.data ?? [])].sort((a, b) => (b.scheduled_at ?? '').localeCompare(a.scheduled_at ?? '')).find((x) => x.coach_message && x.scheduled_at && new Date(x.scheduled_at) >= twoWeeks); return w ? { id: w.id, text: w.coach_message, from: names.find((n) => n.id === w.coach_id)?.first_name || tx('Your coach'), at: w.scheduled_at! } : null; })(),
          last: (done.data ?? []).filter((w) => !w.purpose).map((w) => ({ id: w.id, title: w.title, at: w.started_at ?? w.scheduled_at ?? '', rated: w.rpe != null })).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 3), records: best.slice(0, 4),
          programs: assigns.map((a, i) => ({ ...a, phases: phases[i] ?? [], workouts: withDates(a, ((pws.data ?? []) as (PlanWorkout & { plan_id: string })[]).filter((w) => w.plan_id === a.plan_id).sort(byProgramOrder)),
            linked: ((linked.data ?? []) as (Linked & { assignment_id: string })[]).filter((l) => l.assignment_id === a.id) })) as Program[],
          checkinSent: sent, meal: recipeOfDay(recipes),
          done: doneRows.filter((w) => w.at >= twoWeeks).map(({ day: dd, minutes }) => ({ day: dd, minutes })),
          intros: (done.data ?? []).filter((w) => w.title === INTRO.title).length,
          open: (opened.data ?? []).map((w) => { const s = w.workout_sets.filter((x) => x.completed); return { id: w.id, title: w.title, started: w.started_at!, minutes: w.planned_minutes, sets: s.length, lastSet: s.map((x) => x.completed_at ?? '').sort().at(-1) || null }; }),
          lately: (done.data ?? []).filter((w) => w.title !== INTRO.title).map((w) => ({ day: isoDay(new Date(w.started_at ?? w.scheduled_at ?? 0)), title: w.title, kind: w.kind })).filter((w) => w.day >= isoDay(new Date(today.getTime() - 3 * 864e5))),
          history: doneRows.map((w) => w.day),
        }));
      } catch (e) {
        if (live) setError(friendly(e, tx('Your home screen could not be loaded.')));
      }
    })();
    return () => { live = false; };
  }, [v]);

  // in the phone app: the coming trainings become reminders of the phone itself
  useEffect(() => {
    if (!d) return;
    const now = isoDay(new Date());
    syncReminders({ checkin: !!d.coaches.length && !d.checkinSent && !!d.history?.length, list: [
      ...d.sessions.filter((s) => s.status === 'planned').map((s) => ({ day: isoDay(new Date(s.scheduled_at)), at: s.scheduled_at, title: s.title, minutes: s.planned_minutes })),
      ...d.programs.flatMap((p) => { const by = sessionFor(p.linked); return p.workouts.filter((w) => !by.get(w.id)).map((w) => ({ day: isoDay(suggestedDay(p.start_date, w)), at: null, title: w.title, minutes: w.est_minutes })); }),
    ].filter((x) => x.day >= now).sort((a, b) => a.day.localeCompare(b.day)).slice(0, 30) });
  }, [d]);

  if (error) return <p role="alert" className="text-danger">{tx(error)}</p>;
  if (!d) return <p className="text-muted">{tx('Loading your day…')}</p>;
  const coach = d.coaches[active];
  const todayKey = isoDay(new Date()), review = weekToReview();
  const today = d.sessions.filter((s) => isoDay(new Date(s.scheduled_at)) === todayKey);
  const fresh = (d.history?.length ?? 0) <= (d.intros ?? 0);   // nobody asks how the week went before the first training
  const newAlone = fresh && !coach && !d.withCoach && !d.programs.length && !d.sessions.length;
  const later = d.sessions.filter((s) => isoDay(new Date(s.scheduled_at)) !== todayKey).slice(0, 5);

  const nextWith = later.find((s) => s.format !== 'self' && s.status === 'planned');   // the next training with the coach
  const days = nextWith ? daysUntil(todayKey, isoDay(new Date(nextWith.scheduled_at))) : 0;

  // the next program workout to do, for the "Today" list when nothing is planned today
  const prog = d.programs.map((p) => {
    const by = sessionFor(p.linked);
    return { p, by, next: p.workouts.find((w) => !['completed', 'skipped'].includes(by.get(w.id)?.status ?? '')) };
  });
  // what the program asks to do at home on the other days
  const athome = prog.map((x) => noteParts(x.next?.notes).home).find((h) => h.length) ?? [];
  // only when its day has come: the next one waits for its own day, so a week is never done in one go
  const firstProg = prog.find((x) => x.next && !x.by.get(x.next.id) && isoDay(suggestedDay(x.p.start_date, x.next)) <= todayKey);

  // behind: program workouts whose day has passed that are not done, including ones planned in the past and not done
  const missed: Missed[] = prog.flatMap(({ p, by }) => p.workouts.filter((w) => {
    const s = by.get(w.id);
    if (s && s.status !== 'planned') return false;
    if (s) return !!s.scheduled_at && isoDay(new Date(s.scheduled_at)) < todayKey;
    return isoDay(suggestedDay(p.start_date, w)) < todayKey;
  }).map((w) => ({ a: p, w, existing: by.get(w.id), program: exText(p.plans?.title ?? 'your program') })));
  const showCatchUp = missed.length >= 2 || missed.some((m) => m.existing);
  // everything that is done, planned or coming up, with what it asks of the body; `but`: the training that looks for a day
  const busyBut = (but?: string | null): Busy[] => [
    ...(d.lately ?? []).map((s) => ({ day: s.day, title: s.title, load: loadOf(s) })),
    ...d.sessions.filter((s) => s.id !== but).map((s) => ({ day: isoDay(new Date(s.scheduled_at)), title: s.title, load: loadOf(s) })),
    ...prog.flatMap(({ p, by }) => p.workouts.filter((w) => w.id !== but && !by.get(w.id)).map((w) => ({ day: isoDay(suggestedDay(p.start_date, w)), title: w.title, load: loadOf(w) })).filter((x) => x.day >= todayKey)),
  ];

  // Coming up: planned sessions after today, plus program workouts without a time yet on their suggested day
  // (the same day the calendar shows them on), for the next 7 days
  const horizonDate = new Date(`${todayKey}T12:00`); horizonDate.setDate(horizonDate.getDate() + 7);
  const horizon = isoDay(horizonDate);
  type Up = { key: string; day: string; at: string | null; title: string; meta: string; bar: string; session?: Session; todo?: { p: Program; w: PlanWorkout; by: Map<string, Linked> } };
  const upcoming: Up[] = [
    ...later.map((s) => ({ key: s.id, day: isoDay(new Date(s.scheduled_at)), at: s.scheduled_at, title: s.title, meta: `${s.planned_minutes} min`, bar: kindBar[s.kind], session: s })),
    ...prog.flatMap(({ p, by }) => p.workouts
      .filter((w) => !by.get(w.id) && w.id !== firstProg?.next?.id)
      .map((w) => ({ w, dayKey: isoDay(suggestedDay(p.start_date, w)) }))
      .filter(({ dayKey }) => dayKey > todayKey && dayKey <= horizon)
      .map(({ w, dayKey }) => ({ key: `todo-${w.id}`, day: dayKey, at: null, title: w.title, meta: exText(p.plans?.title ?? 'Program'), bar: kindBar[w.kind as Kind] ?? 'bg-line', todo: { p, w, by } }))),
  ].sort((a, b) => a.day.localeCompare(b.day) || (a.at ?? '9').localeCompare(b.at ?? '9')).slice(0, 6);
  const dayOnly = (key: string) => new Date(`${key}T12:00`).toLocaleDateString(dateLocale(), { weekday: 'short', day: 'numeric', month: 'short' });
  async function start(p: Program, w: PlanWorkout, by: Map<string, Linked>) {
    setBusy(w.id); setStartErr('');
    try { router.push(`/app/workout?id=${await startProgramWorkout(p, w, by.get(w.id))}`); }
    catch (e) { setBusy(''); setStartErr(friendly(e)); }
  }

  // "Couldn't do it": marks it skipped and offers an undo for a moment
  async function skip(title: string, run: () => Promise<() => Promise<void>>) {
    if (!confirm(tx('Mark "{a}" as not done? It leaves your to-do list; your coach sees it was skipped.', { a: title }))) return;
    try { const undo = await run(); setSkipped({ title, undo }); setV((x) => x + 1); }
    catch (e) { setStartErr(friendly(e)); }
  }
  const skipBtn = (onClick: () => void) => (
    <button onClick={onClick} className="min-h-11 text-sm text-ground/80 underline underline-offset-4 hover:text-ground">{tx('Couldn\'t do it')}</button>
  );

  // started a program, never trained yet, and the first training is still to come (or today)
  const nextUp = fresh && !coach && !d.withCoach && !d.sessions.length ? prog.find((x) => x.next && !x.by.get(x.next.id)) : undefined;
  const upDay = nextUp ? isoDay(suggestedDay(nextUp.p.start_date, nextUp.next!)) : '';
  const firstUp = nextUp && upDay >= todayKey ? { p: nextUp.p, w: nextUp.next!, by: nextUp.by, day: upDay } : null;
  // the photo of the first training still to do today; nothing to do, no photo
  const first = today[0] ?? (firstProg?.next ? { ...firstProg.next, format: 'self' } : null);
  const of = today[0] ? d.programs.find((p) => p.linked.some((l) => l.id === today[0].id))?.plans : firstProg?.p.plans;

  // resting today: the own training goes to the first free day, at the same time
  const ownToday = today.find((s) => s.format === 'self' && s.status === 'planned') ?? (today.length ? null : firstProg?.next ?? null);
  const restTo = restDay(ownToday, busyBut(ownToday?.id));
  async function moveOwn() {
    const s = today.find((x) => x.format === 'self' && x.status === 'planned');
    if (s) {
      const t = new Date(s.scheduled_at); restTo.setHours(t.getHours(), t.getMinutes(), 0, 0);
      const { error } = await supabase.from('workouts').update({ scheduled_at: restTo.toISOString() }).eq('id', s.id);
      if (error) throw new Error(tr('The time could not be changed. Try again.'));
    } else if (firstProg?.next) await planProgramWorkout(firstProg.p, firstProg.next, restTo, firstProg.by.get(firstProg.next.id));
    setCaught(tx('Moved to {d} at {t}. Enjoy your rest day.', { d: dayOnly(isoDay(restTo)), t: time(restTo.toISOString()) })); setV((x) => x + 1);
  }

  // everything the athlete has to do today, in order
  type Todo = { key: string; when: string; title: string; meta: string; action: React.ReactNode; bar: string };
  const todos: Todo[] = [
    ...today.map((s) => ({
      key: s.id, when: time(s.scheduled_at), title: s.title, meta: s.hidden_content ? `${s.planned_minutes} min · ${tx('Your coach has it ready')}` : `${formatLabel(s.format)} · ${s.planned_minutes} min`, bar: kindBar[s.kind],
      action: <span className="flex flex-wrap items-center gap-x-5 gap-y-1 max-sm:w-full">
        {!s.hidden_content && <Link href={`/app/workout?id=${s.id}`} className="btn btn-volt max-sm:w-full">{s.status === 'in_progress' ? tx('Continue') : tx('Open')}</Link>}
        {s.format === 'self' && s.status === 'planned' && (
          <button onClick={() => setTiming({ title: s.title, load: loadOf(s), busy: busyBut(s.id), sub: tx('Your own training'), initial: new Date(s.scheduled_at), save: async (when) => {
            const { error } = await supabase.from('workouts').update({ scheduled_at: when.toISOString() }).eq('id', s.id);
            if (error) throw new Error(tr('The time could not be changed. Try again.'));
          } })} className="min-h-11 text-sm text-ground/80 underline underline-offset-4 hover:text-ground">{tx('Change time')}</button>
        )}
        {s.format === 'self' && skipBtn(() => skip(s.title, () => skipSession(s.id)))}
      </span>,
    })),
    ...(!today.length && firstProg?.next ? [{
      key: 'prog', when: isoDay(suggestedDay(firstProg.p.start_date, firstProg.next)) === todayKey ? tx('Today') : dayOnly(isoDay(suggestedDay(firstProg.p.start_date, firstProg.next))), title: firstProg.next.title, bar: kindBar[firstProg.next.kind],
      meta: `${exText(firstProg.p.plans?.title ?? 'Program')} · ${tx('week {n}', { n: firstProg.next.week })}${firstProg.next.est_minutes ? ` · ${firstProg.next.est_minutes} min` : ''}`,
      action: <span className="flex flex-wrap items-center gap-x-5 gap-y-1 max-sm:w-full">
        <button onClick={() => start(firstProg.p, firstProg.next!, firstProg.by)} disabled={!!busy} className="btn btn-volt max-sm:w-full">{busy ? tx('Starting…') : tx('Start')}</button>
        <button onClick={() => {
          const fp = firstProg, w = fp.next!, at = new Date(); at.setHours(Math.max(at.getHours() + 1, 18), 0, 0, 0);
          setTiming({ title: w.title, load: loadOf(w), busy: busyBut(w.id), sub: `${fp.p.plans?.title ? exText(fp.p.plans.title) : tx('Program')} · ${tx('week {n}', { n: w.week })}`, initial: at,
            save: async (when) => { await planProgramWorkout(fp.p, w, when, fp.by.get(w.id)); } });
        }} className="min-h-11 text-sm text-ground/80 underline underline-offset-4 hover:text-ground">{tx('Another day')}</button>
        {skipBtn(() => { const fp = firstProg, w = fp.next!; skip(w.title, () => skipProgramWorkout(fp.p, w, fp.by.get(w.id))); })}
      </span>,
    }] : []),
    ...(coach && !d.checkinSent && !fresh ? [{
      key: 'checkin', when: tx('This week'), title: tx('Weekly check-in'), meta: tx('{name} reads it to adjust your training', { name: d.coaches[0].name }), bar: 'bg-ember',
      action: <button onClick={() => { setCheckin(true); setTimeout(() => document.getElementById('checkin')?.scrollIntoView({ behavior: 'smooth' }), 50); }}
        className="btn border border-ground/30 text-ground hover:bg-ground/10">{tx('Fill in')}</button>,
    }] : []),
  ];

  return (
    <>
      <title>{tx('Trainbord')}</title>
      <p className="text-muted">{new Date().toLocaleDateString(dateLocale(), { weekday: 'long', day: 'numeric', month: 'long' })}</p>
      <h1 className="mt-1 text-[clamp(40px,5.5vw,64px)]">{tx('Hi')}{d.first ? `, ${d.first}` : ''}</h1>
      <p className="mt-2 text-muted">
        {coach ? tx('You train with {a}', { a: d.coaches.map((c) => c.name).join(' + ') }) : d.withCoach ? tx('Not connected to your coach yet') : <>{tx('You train on your own')} · <Link href="/join" className="underline underline-offset-4">{tx('Add a coach')}</Link></>}
      </p>
      {!coach && d.withCoach && (
        <section className="mt-6 rounded-lg border border-gold bg-surface p-5">
          <h2 className="text-[26px] leading-tight">{tx('Connect your coach')}</h2>
          <p className="mt-1 text-muted">{tx('Enter the code of your coach, or open the link they sent you. Your program and your messages then appear here.')}</p>
          <Link href="/join" className="btn btn-primary mt-4">{tx('Enter the code')}</Link>
        </section>
      )}

      <BreakCard onChange={() => setV((x) => x + 1)} />

      <OpenWorkouts list={(d.open ?? []).filter((w) => !d.sessions.some((s) => s.id === w.id))} onChange={() => setV((x) => x + 1)} />

      {/* someone new on their own: one thing to do. Otherwise today: everything to do, in one place */}
      {newAlone ? <StartPath athleteId={d.me} intro={!!d.intros} /> : firstUp ? <FirstUp athlete={d.me} intro={!d.intros} today={todayKey} first={{ title: firstUp.w.title, day: firstUp.day, minutes: firstUp.w.est_minutes }} busy={busy === firstUp.w.id} onStart={() => start(firstUp.p, firstUp.w, firstUp.by)}
        then={firstUp.p.workouts.filter((w) => w.id !== firstUp.w.id && w.week === firstUp.w.week).map((w) => ({ title: w.title, day: isoDay(suggestedDay(firstUp.p.start_date, w)) })).filter((x) => x.day > firstUp.day).slice(0, 3)}
        onOther={() => { const { p, w, by, day } = firstUp; setTiming({ title: w.title, load: loadOf(w), busy: busyBut(w.id), sub: exText(p.plans?.title ?? 'Program'), initial: new Date(`${day}T18:00`), save: async (when) => { await planProgramWorkout(p, w, when, by.get(w.id)); } }); }} /> : <section aria-labelledby="h-today" className="mt-6 overflow-hidden edge-light glow rounded-lg bg-ink p-5 text-ground sm:p-7">
        {first && (
          <div className="relative -mx-5 -mt-5 mb-4 sm:-mx-7 sm:-mt-7">
            <WorkoutStrip w={{ title: first.title, kind: first.kind, format: first.format, goal: of?.goal, program: of?.title }} className="aspect-[2/1] sm:aspect-[3/1]" eager />
            <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-ink to-transparent" />
          </div>
        )}
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="h-today" className="text-[clamp(28px,3vw,36px)]">{tx('Today')}</h2>
          <ReadinessBadge athleteId={d.me} />
        </div>
        {(first || today.length > 0) && !d.done.some((w) => w.day === todayKey) && !today.some((s) => s.status === 'in_progress') && (
          <Rest athleteId={d.me} done={d.done} day={todayKey} own={!!ownToday} moveTo={dayOnly(isoDay(restTo))} onMove={moveOwn} coach={today.some((s) => s.format !== 'self') ? coach?.name.split(' ')[0] : undefined} />
        )}
        {coach && !today.some((s) => s.format !== 'self') && nextWith && (
          <p className="mt-4">
            <span className="block font-display text-[clamp(26px,6vw,36px)] leading-tight">{days === 1 ? tx('Tomorrow you train with {n}', { n: coach.name.split(' ')[0] }) : tx('{d} days until your training with {n}', { d: days, n: coach.name.split(' ')[0] })}</span>
            <span className="mt-1 block text-ground/70">{day(nextWith.scheduled_at)} · {time(nextWith.scheduled_at)} · {tx(formatLabel(nextWith.format))}</span>
          </p>
        )}
        {todos.length ? (
          <ul className="mt-4 divide-y divide-ground/15">
            {todos.map((t) => (
              <li key={t.key} className="flex flex-wrap items-center gap-x-4 gap-y-3 py-4">
                {/* on the dark block black would vanish: strength and the like show in champagne */}
                <span className={`h-10 w-0.5 shrink-0 rounded-full ${t.bar === 'bg-ember' ? 'bg-gold' : t.bar}`} aria-hidden="true" />
                <span className="w-20 shrink-0 text-sm tabular-nums text-ground/70">{t.when}</span>
                <span className="min-w-0 flex-1 basis-48"><span className="block text-lg font-semibold">{exText(t.title)}</span><span className="block text-sm text-ground/70">{t.meta}</span></span>
                {t.action}
              </li>
            ))}
          </ul>
        ) : (coach || prog.length || d.history?.length) ? <p className="mt-3 text-lg">{tx('Nothing left for today. Rest well: recovery is part of training.')}</p> : <p className="mt-3 text-lg">{d.withCoach ? tx('Your training appears here once your coach plans it.') : tx('No training yet. Choose a program and your first training appears here.')}</p>}
        {showCatchUp && <CatchUp missed={missed} busy={busyBut()} dark onDone={(m) => { setCaught(m); setV((x) => x + 1); }} />}
        {caught && <p role="status" className="mt-2 text-sm text-ground/80">{caught}</p>}
        {startErr && <p role="alert" className="mt-2 text-sm text-volt">{startErr}</p>}
        {skipped && (
          <p role="status" className="mt-2 text-sm text-ground/80">
            &ldquo;{tx(skipped.title)}{tx('” is marked as not done.')}{' '}
            <button className="font-semibold text-volt underline underline-offset-4" onClick={async () => { await skipped.undo(); setSkipped(null); setV((x) => x + 1); }}>{tx('Undo')}</button>
          </p>
        )}
        {!today.length && upcoming[0] && upcoming[0].key !== nextWith?.id && <p className="mt-2 text-sm text-ground/70">{tx('Next up:')}{' '}{exText(upcoming[0].title)}, {upcoming[0].at ? tx('{d} at {t}', { d: day(upcoming[0].at), t: time(upcoming[0].at) }) : dayOnly(upcoming[0].day)}</p>}
        {!coach && !d.withCoach && !prog.length && !today.length && (
          <p className="mt-4 flex flex-wrap gap-2">
            <Link href="/app/programs" className="btn btn-volt">{tx('Choose a program')}</Link>
            <button type="button" onClick={() => setQuick(true)} className="btn border border-ground/30 text-ground hover:bg-ground/10">{tx('Quick workout')}</button>
          </p>
        )}
      </section>}

      {(d.sessions.length > 0 || prog.some((x) => x.next)) && <ReminderAsk />}

      {coach && <MyHomework athleteId={d.me} coach={coach.name.split(' ')[0]} />}

      {unread > 0 && coach && (
        <Link href="/app/messages" className="mt-4 flex min-h-14 items-center justify-between gap-4 rounded-lg border border-gold bg-surface px-5 py-3 hover:border-ink">
          <span><span className="block font-semibold">{unread === 1 ? tx('1 new message') : tx('{n} new messages', { n: unread })}</span><span className="block text-sm text-muted">{d.coaches.length === 1 ? coach.name : tx('From your coaches')}</span></span>
          <span aria-hidden="true" className="text-xl text-muted">›</span>
        </Link>
      )}

      {/* a program they follow on their own: a part is over, or all of it */}
      {(() => { const x = prog.find((q) => q.p.assigned_by === d.uid && q.p.plans && Math.max(0, ...q.p.workouts.map((w) => w.week)) >= (q.p.plans.duration_weeks ?? 1)); return x ? <CheckWaiting key={x.p.id} of={{ id: x.p.id, start: x.p.start_date, title: x.p.plans!.title, goal: x.p.plans!.goal ?? '', weeks: x.p.plans!.duration_weeks, phases: x.p.phases ?? [], work: x.p.workouts.map((w) => ({ week: w.week, state: x.by.get(w.id)?.status ?? '' })) }} /> : null; })()}

      {/* what comes after today's training: one next step for someone new; after 5 sessions the home is about progress */}
      {newAlone || (d.withCoach && !coach) ? null : (d.history?.length ?? 0) >= 5 ? <IntakeCard athleteId={d.me} /> : <GettingStarted role="athlete" athleteId={d.me} fallback={<IntakeCard athleteId={d.me} />} />}

      {!newAlone && <Link href="/app/progress#h-goals" className="block"><Goals athleteId={d.me} self home /></Link>}

      {athome.length > 0 && <HomeExercises list={athome} />}

      {/* counters and badges only once there is something to count */}
      {d.word && (
        <Link href={`/app/workout?id=${d.word.id}`} className="mt-4 block rounded-lg border border-gold bg-surface p-5 transition-colors hover:border-ink">
          <p className="font-display text-[24px] leading-snug">{d.word.text}</p>
          <p className="mt-2 text-sm text-muted">{d.word.from} · {tx('after your training of {d}', { d: day(d.word.at) })}</p>
        </Link>
      )}
      {coach && d.coached?.closed && <BigResult d={d} />}
      {coach && d.coached?.programs.map((p) => <CoachedCard key={p.id} p={p} coach={coach.name.split(' ')[0]} today={todayKey} />)}
      {!fresh && <YourProgress d={d} prog={prog} today={todayKey} />}
      <div className="grid gap-x-3 lg:grid-cols-2">{!newAlone && <BellaStrip />}{!fresh && <BadgeStrip />}</div>
      {!d.coaches.length && <AutoAdapt athleteId={d.me} />}
      {timing && <PlanTimeDialog title={tx(timing.title)} sub={timing.sub} load={timing.load} busy={timing.busy} initial={timing.initial} onClose={() => setTiming(null)}
        onSave={async (when) => { await timing.save(when); setTiming(null); setV((x) => x + 1); }} />}

      {d.coaches.length > 1 && (
        <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label={tx('Coach')}>
          {d.coaches.map((c, i) => (
            <button key={c.link} onClick={() => setActive(i)} aria-pressed={i === active}
              className="btn btn-quiet min-h-9 px-3 text-sm aria-pressed:border-ember aria-pressed:bg-ember-soft">{c.name}</button>
          ))}
        </div>
      )}

      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="min-w-0 space-y-10">
          {d.coached?.closed && !!d.last?.length && (
            <section aria-labelledby="h-last">
              <h2 id="h-last" className="text-[28px]">{tx('What you did')}</h2>
              <ul className="mt-4 divide-y divide-line rounded-lg border border-line bg-surface">
                {d.last.map((w) => (
                  <li key={w.id}><Link href={`/app/workout?id=${w.id}`} className="flex items-center gap-4 px-5 py-3 hover:bg-raised">
                    <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{exText(w.title)}</span><span className="block text-sm text-muted">{day(w.at)}</span></span>
                    <span className="shrink-0 text-sm font-semibold underline underline-offset-4">{w.rated ? tx('Look back') : tx('How was it?')}</span>
                  </Link></li>
                ))}
              </ul>
            </section>
          )}
          {!prog.length && coach && !d.coached?.closed && (
            <section aria-labelledby="h-programs" className="rounded-lg border border-line bg-surface p-5 sm:p-6">
              <h2 id="h-programs" className="text-[28px]">{tx('Start a program')}</h2>
              <p className="mt-2 max-w-[60ch] text-muted">{tx(allFree() ? 'Ready-made programs for running, strength, muscle, cycling, swimming, triathlon, Hyrox and more, from 2 to 6 times a week. All weeks are free until 28 February 2027.' : 'Ready-made programs for running, strength, muscle, cycling, swimming, triathlon, Hyrox and more, from 2 to 6 times a week. Week 1 is free.')}</p>
              <Link href="/app/programs" className="btn btn-primary mt-4">{tx('Choose a program')}</Link>
            </section>
          )}

          <MyPasses athleteId={d.me} />

          {d.noProfile && !d.coaches.length && (d.history?.length ?? 0) >= 5 && (
            <section className="rounded-lg border border-line bg-surface p-5">
              <h2 className="text-[28px]">{tx('Tell us how you train')}</h2>
              <p className="mt-2 text-muted">{tx('Your sport, goal, the days you can train and the equipment you have. Then we show the programs that fit you.')}</p>
              <Link href="/app/settings#sport" className="btn btn-primary mt-4">{tx('Fill in your sport profile')}</Link>
            </section>
          )}

          {!newAlone && <section aria-labelledby="h-sessions">
            <div className="flex items-baseline justify-between gap-4">
              <h2 id="h-sessions" className="text-[28px]">{tx('Coming up')}</h2>
              <Link href="/app/calendar" className="text-sm font-semibold underline underline-offset-4">{tx('Open my calendar')}</Link>
            </div>
            {!upcoming.length ? <p className="mt-3 text-muted">{tx('Nothing else planned for the coming days.')}</p> : (
              <ul className="mt-4 divide-y divide-line rounded-lg border border-line bg-surface">
                {upcoming.map((u, i) => {
                  const inner = (
                    <>
                      <span className={`h-8 w-1 shrink-0 rounded-full ${u.bar}`} aria-hidden="true" />
                      <span className="w-24 shrink-0 text-sm tabular-nums text-muted sm:w-28">{u.at ? `${day(u.at)} · ${time(u.at)}` : dayOnly(u.day)}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{exText(u.title)}</span>
                        {u.todo && <span className="block truncate text-sm text-muted"><span className="font-semibold text-ink underline underline-offset-4">{tx('Another day')}</span></span>}
                      </span>
                      {!u.todo && <span className="shrink-0 text-sm tabular-nums text-muted">{u.meta}</span>}
                    </>
                  );
                  const cls = 'flex w-full items-center gap-4 px-5 py-3 text-left hover:bg-raised';
                  return (
                    <li key={u.key} className={i > 2 ? 'max-lg:hidden' : ''}>
                      {u.session ? <Link href={`/app/workout?id=${u.session.id}`} className={cls}>{inner}</Link> : (
                        <button type="button" className={cls} onClick={() => {
                          const { p, w, by } = u.todo!;
                          setTiming({ title: w.title, load: loadOf(w), busy: busyBut(w.id), sub: `${exText(p.plans?.title ?? 'Program')} · ${tx('week {n}', { n: w.week })}`, initial: new Date(`${u.day}T18:00`),
                            save: async (when) => { await planProgramWorkout(p, w, when, by.get(w.id)); } });
                        }}>{inner}</button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>}

          {/* one program: its tile in Your progress is enough */}
          {(prog.length > 1 || (prog.length === 1 && programWeek(prog[0].p.start_date, todayKey, prog[0].p.plans?.duration_weeks ?? null) < 1)) && (
            <section aria-labelledby="h-program">
              <h2 id="h-program" className="text-[28px]">{tx('Program')}</h2>
              {prog.map(({ p, by, next }) => {
                const done = p.workouts.filter((w) => by.get(w.id)?.status === 'completed').length;
                // without access only week 1 comes back from the database: the rest is locked
                const lastOpen = Math.max(0, ...p.workouts.map((w) => w.week));
                const locked = !!p.plans?.duration_weeks && lastOpen < p.plans.duration_weeks;
                return (
                  <article key={p.id} className="mt-4 flex flex-wrap items-center gap-4 rounded-lg border border-line bg-surface p-5">
                    <ProgressRing value={done} max={p.workouts.length} label={tx("Workouts done")} size={64} />
                    <div className="min-w-0 flex-1">
                      <p className="text-lg font-semibold">{exText(p.plans?.title ?? 'Program')}</p>
                      <p className="text-sm text-muted">{done} {tx('of')}{' '}{p.workouts.length} {tx('done')}{next ? ` · ${tx('next: {w} (week {n})', { w: tx(next.title), n: next.week })}` : locked ? tx(' · week 1 done') : tx(' · finished, well done!')}</p>
                      {phaseNow(p, todayKey) && <p className="text-sm">{phaseNow(p, todayKey)}</p>}
                      {locked && <p className="text-sm text-muted">{tx('Week 1 is free. Weeks 2 to')}{' '}{p.plans!.duration_weeks} {tx('come with Trainbord Premium, coming soon.')}</p>}
                    </div>
                    <Link href={`/app/program?a=${p.id}`} className="btn btn-quiet">{tx('All weeks')}</Link>
                  </article>
                );
              })}
            </section>
          )}

          {/* everything that is not today's training */}
          <Fold id="more" inside={['recovery']} label={tx('More')} sub={tx('Recovery, meal of the day, train something else, news')}>
            <div className="space-y-6">
              <Recovery athleteId={d.me} done={d.done} />
          <section aria-labelledby="h-quick" className="rounded-lg border border-line bg-surface p-5">
            <h2 id="h-quick" className="text-[24px]">{tx('Train something else')}</h2>
            <p className="mt-1 text-sm text-muted">{tx('A workout made for you on the spot, or a ready-made one for at home, without a gym.')}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button onClick={() => setQuick(true)} className="btn btn-primary">{tx('Quick workout')}</button>
              <button onClick={() => setHome(true)} className="btn btn-quiet">{tx('Workouts at home')}</button>
            </div>
          </section>
          <RowLink href="/app/news" label={tx('News')} sub={tx('Articles and updates about training')} />
      {/* Sunday afternoon and Monday: the week at a glance */}
      {review && !fresh && (d.history ?? []).some((x) => x >= shiftWeek(review, -1)) && (
        <Link href={`/app/week?w=${review}`} className="mt-3 flex items-center justify-between gap-4 rounded-lg border border-line bg-surface px-5 py-4 hover:border-muted">
          <span><span className="block font-display text-[22px] leading-tight">{tx('Your week at a glance')}</span><span className="block text-sm text-muted">{tx('What you did, where you got better and what is coming')}</span></span>
          <span aria-hidden="true" className="text-xl text-muted">›</span>
        </Link>
      )}
      {/* the first week of a month: last month at a glance */}
      {new Date().getDate() <= 7 && (d.history ?? []).some((x) => x.slice(0, 7) === lastMonth()) && (
        <Link href={`/app/month?m=${lastMonth()}`} className="mt-3 flex items-center justify-between gap-4 rounded-lg border border-line bg-surface px-5 py-4 hover:border-muted">
          <span><span className="block font-display text-[22px] leading-tight">{tx('Your {m} at a glance', { m: monthName(lastMonth()) })}</span><span className="block text-sm text-muted">{tx('Trainings, records and progress of last month')}</span></span>
          <span aria-hidden="true" className="text-xl text-muted">›</span>
        </Link>
      )}
      {d.meal && (
        <Link href={`/app/nutrition/recipe?id=${d.meal.id}`} aria-label={tx('Meal of the day: {a}', { a: tx(d.meal.title) })}
          className="group mt-4 grid overflow-hidden rounded-lg border border-line bg-surface transition-colors hover:border-muted sm:grid-cols-[12rem_1fr]">
          {MEAL_PHOTO[d.meal.meal] && (
            <span className="block aspect-[2/1] overflow-hidden bg-raised sm:aspect-auto">
              <Photo name={MEAL_PHOTO[d.meal.meal].name} alt="" position={MEAL_PHOTO[d.meal.meal].position} sizes="(min-width: 640px) 192px, 100vw" />
            </span>
          )}
          <span className="flex flex-wrap items-center gap-x-6 gap-y-3 p-5">
          <span className="rounded-sm bg-volt px-2 py-1 text-sm font-semibold text-volt-ink">{tx('Meal of the day')}</span>
          <span className="min-w-0 flex-1 basis-56">
            <span className="block text-lg font-semibold group-hover:underline group-hover:underline-offset-4">{tx(d.meal.title)}</span>
            <span className="block text-sm text-muted">{tx(MEAL_LABEL[d.meal.meal])} · {d.meal.minutes} {tx('min ·')}{' '}{d.meal.tags.slice(0, 2).map((t) => TAG_LABEL[t]).join(' · ')}</span>
          </span>
          <span className="flex gap-5 text-right">
            <span><span className="figure block text-2xl">{d.meal.kcal}</span><span className="text-xs text-muted">{tx('kcal')}</span></span>
            <span><span className="figure block text-2xl">{Math.round(d.meal.protein_g)} g</span><span className="text-xs text-muted">{tx('protein')}</span></span>
          </span>
          <span className="text-sm font-semibold underline underline-offset-4">{tx('See the recipe')}</span>
          </span>
        </Link>
      )}
            </div>
          </Fold>
          {quick && <QuickWorkout athleteId={d.me} onClose={() => { setQuick(false); setV((x) => x + 1); }} />}

          {home && <OwnWorkoutsDialog title={tx('Workouts at home')} list={HOME_WORKOUTS} athleteId={d.me} onClose={() => setHome(false)}
            intro={tx("No gym needed. Start one and log it like any session.")} />}

        </div>

        <div className="min-w-0 space-y-10">
          {coach ? (
            <>
              {/* not sent yet: the reminder is in Today; the form shows here once opened (or to see what was sent) */}
              {(checkin || d.checkinSent) && (
                <section aria-labelledby="h-checkin" id="checkin" className="scroll-mt-6">
                  <h2 id="h-checkin" className="scroll-mt-6 text-[28px]">{tx('Weekly check-in')}</h2>
                  <CheckIn key={coach.link} link={coach.link} athlete={d.me} coach={coach.name} open={checkin} onOpen={() => setCheckin(true)} />
                </section>
              )}
              <RowLink href="/app/messages" label={tx('Messages')} sub={tx('Ask {name} anything', { name: coach.name.split(' ')[0] })} />
            </>
          ) : (
            <section className="rounded-lg border border-line bg-surface p-5 max-lg:hidden">
              <h2 className="text-[28px]">{tx('Your coach')}</h2>
              <p className="mt-2 text-muted">{tx('Training with a coach? Open the invite link they sent you, or enter their code: check-ins and messages then appear here, and every week of your program opens.')}</p>
              <Link href="/app/settings#gyms" className="btn btn-quiet mt-4">{tx('Enter a code from your coach')}</Link>
            </section>
          )}
          {d.records.length > 0 && (
            <section aria-labelledby="h-records" className="max-lg:hidden">
              <div className="flex items-baseline justify-between gap-4">
                <h2 id="h-records" className="text-[28px]">{tx('Records')}</h2>
                <Link href="/app/progress" className="text-sm font-semibold underline underline-offset-4">{tx('All progress')}</Link>
              </div>
              <ul className="mt-4 grid grid-cols-2 gap-3">
                {d.records.map((r) => (
                  <li key={`${r.exercise_name}${r.metric}${r.distance_m}`} className="rounded-lg border border-line bg-surface p-4">
                    <p className="figure text-3xl">{recordValue(r)}</p>
                    <p className="mt-1 text-sm font-semibold">{recordLabel(r)}</p>
                    {gainText(r) ? <p className="text-xs font-semibold text-turf">{gainText(r)}</p> : <p className="text-xs text-muted">{day(r.achieved_at)}</p>}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </>
  );
}

function RowLink({ href, label, sub }: { href: string; label: string; sub: string }) {
  return (
    <Link href={href} className="flex items-center justify-between gap-4 rounded-lg border border-line bg-surface px-5 py-4 hover:border-muted">
      <span className="min-w-0"><span className="block font-display text-[24px] leading-tight">{label}</span><span className="block text-sm text-muted">{sub}</span></span>
      <span aria-hidden="true" className="text-xl text-muted">›</span>
    </Link>
  );
}

/** The few minutes at home that go with the program; tap one to see how. */
function HomeExercises({ list }: { list: { name: string; amount: string }[] }) {
  const tx = useT();
  const [info, setInfo] = useState('');
  return (
    <section aria-labelledby="h-athome" className="mt-6 rounded-lg border border-line bg-surface p-5">
      <h2 id="h-athome" className="text-[24px] leading-tight">{tx('At home, on the other days')}</h2>
      <p className="mt-1 text-sm text-muted">{tx('About 5 minutes, 4 to 5 days a week. Tap an exercise to see how.')}</p>
      <ul className="mt-3 divide-y divide-line border-t border-line">
        {list.map((x) => (
          <li key={x.name}><button onClick={() => setInfo(x.name)} aria-haspopup="dialog" className="flex min-h-12 w-full items-center justify-between gap-4 py-2 text-left">
            <span className="font-semibold underline decoration-line underline-offset-4">{exName(x.name)}</span><span className="shrink-0 text-sm tabular-nums text-muted">{exText(x.amount)}</span>
          </button></li>
        ))}
      </ul>
      {info && <ExerciseInfo name={info} canSwap={false} preview onSwap={async () => null} onClose={() => setInfo('')} />}
    </section>
  );
}

/** "Phase 2 · Strength endurance", and what changes next week. */
function phaseNow(p: Pick<Program, 'start_date' | 'phases'> & { plans?: { duration_weeks: number | null } | null }, today: string): string | null {
  const week = programWeek(p.start_date, today, p.plans?.duration_weeks ?? null);
  const now = p.phases?.find((x) => x.week === week), next = p.phases?.find((x) => x.week === week + 1);
  if (!now) return null;
  const label = (n: number) => `${tr('Phase {n}', { n })} · ${tr(PHASE_SHORT[n as Phase])}`;
  return next && next.phase !== now.phase ? `${label(now.phase)} · ${tr('next week: {p}', { p: label(next.phase).toLowerCase() })}` : label(now.phase);
}

/** The record that grew the most, big: what training together brings. */
const bestGain = (records: Record[]) => [...records].filter((r) => recordGain(r)).sort((a, b) => (recordGain(b)! / Math.max(1, b.first!.value)) - (recordGain(a)! / Math.max(1, a.first!.value)))[0];
function BigResult({ d }: { d: Data }) {
  const tx = useT();
  const r = bestGain(d.records);
  if (!r?.first) return null;
  const g = recordGain(r)!;
  return (
    <Link href="/app/progress" className="mt-4 block rounded-lg border border-line bg-surface p-5 transition-colors hover:border-muted">
      <p className="figure text-[clamp(52px,15vw,84px)] leading-none text-turf">{r.metric === 'fastest_time' ? `−${duration(g)}` : `+${r.metric === 'max_reps' ? g : kg(g)}`}<span className="text-2xl">{r.metric === 'max_reps' ? ` ${tx('reps')}` : r.metric === 'fastest_time' ? '' : ' kg'}</span></p>
      <p className="mt-2 text-lg font-semibold">{recordLabel(r)}</p>
      <p className="text-sm text-muted">{recordValue({ metric: r.metric, value: r.first.value })} → {recordValue(r)} · {tx('since {d}', { d: new Date(r.first.at).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'long' }) })}</p>
    </Link>
  );
}

/** With a coach who keeps the program closed: that there is a plan and where they are, not what is in it. */
function CoachedCard({ p, coach, today }: { p: CoachedProgram; coach: string; today: string }) {
  const tx = useT();
  const week = programWeek(p.start_date, today, p.weeks), weeks = Math.max(1, p.weeks ?? 1);
  const phase = phaseNow({ start_date: p.start_date, phases: p.phases, plans: { duration_weeks: p.weeks } }, today);
  return (
    <section aria-label={tx('Your program')} className="mt-4 flex items-center gap-5 rounded-lg border border-line bg-surface p-5">
      <ProgressRing value={Math.max(0, Math.min(week, weeks))} max={weeks} label={tx('Weeks of your program')} size={72} />
      <div className="min-w-0">
        <p className="figure text-2xl">{week < 1 ? tx('Starts {d}', { d: new Date(`${p.start_date}T12:00`).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'long' }) }) : <>{tx('Week {n}', { n: Math.min(week, weeks) })} <span className="text-base text-muted">{tx('of {n}', { n: weeks })}</span></>}</p>
        {phase && <p className="font-semibold">{phase}</p>}
        <p className="text-sm text-muted">{p.done > 0 ? `${p.done === 1 ? tx('1 training done') : tx('{n} trainings done', { n: p.done })} · ` : ''}{tx('{n} guides you through it', { n: coach })}</p>
      </div>
    </section>
  );
}

const fourWeeksAgo = (today: string) => { const x = new Date(`${today}T12:00`); x.setDate(x.getDate() - 28); return isoDay(x); };

type Prog = { p: Program; by: Map<string, Linked>; next: PlanWorkout | undefined };

/**
 * How far they came, at a glance: the program week and phase, this week's trainings, weeks in a row and the
 * record that grew the most. Only once there is something to show.
 */
function YourProgress({ d, prog, today }: { d: Data; prog: Prog[]; today: string }) {
  const tx = useT();
  const history = d.history ?? [];
  const main = prog[0];
  const week = main ? programWeek(main.p.start_date, today, main.p.plans?.duration_weeks ?? null) : 0;
  const weeks = main?.p.plans?.duration_weeks ?? Math.max(0, ...(main?.p.workouts.map((w) => w.week) ?? [0]));
  const thisWeek = main && week >= 1 ? main.p.workouts.filter((w) => w.week === week) : [];
  const state = (w: PlanWorkout) => main!.by.get(w.id)?.status ?? '';
  const doneWeek = main ? thisWeek.filter((w) => state(w) === 'completed').length : history.filter((x) => mondayOf(x) === mondayOf(today)).length;
  const target = weekTarget(thisWeek.length || 1);
  const streak = weekStreak(history, target, today);
  const best = d.coached?.closed && d.coaches.length ? undefined : bestGain(d.records);   // with a coach it stands above, big
  if (!main && history.length < 2 && !best) return null;
  const allDone = main ? main.p.workouts.filter((w) => state(w) === 'completed').length : 0;
  const since = main ? new Date(`${main.p.start_date}T12:00`).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short' }) : '';
  const tile = 'rounded-lg border border-line bg-surface p-4 sm:p-5';
  return (
    <section aria-labelledby="h-progress" className="mt-8">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="h-progress" className="text-[28px]">{tx('Your progress')}</h2>
        <Link href="/app/progress" className="text-sm font-semibold underline underline-offset-4">{tx('All progress')}</Link>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-5">
        {main && week >= 1 && (
          <Link href={`/app/program?a=${main.p.id}`} className={`${tile} col-span-2 flex items-center gap-4 transition-colors hover:border-muted`}>
            <ProgressRing value={Math.min(week, weeks)} max={Math.max(1, weeks)} label={tx('Weeks of your program')} size={64} />
            <div className="min-w-0">
              <p className="figure whitespace-nowrap text-2xl">{tx('Week {n}', { n: Math.min(week, weeks) })} <span className="text-base text-muted">{tx('of {n}', { n: weeks })}</span></p>
              <p className="truncate text-sm font-semibold">{exText(main.p.plans?.title ?? 'Program')}</p>
              {phaseNow(main.p, today) && <p className="text-xs text-muted">{phaseNow(main.p, today)}</p>}
              <p className="mt-1 text-xs font-semibold underline underline-offset-4">{tx('All weeks')}</p>
            </div>
          </Link>
        )}
        <div className={tile}>
          <p className="figure text-3xl">{doneWeek}{thisWeek.length ? <span className="text-lg text-muted"> / {thisWeek.length}</span> : null}</p>
          <p className="text-sm font-semibold">{tx('trainings this week')}</p>
          {thisWeek.length > 0 && (
            <ul className="mt-2 flex gap-1.5" aria-label={tx('This week')}>
              {thisWeek.map((w) => {
                const st = state(w);
                return <li key={w.id} title={tx(w.title)} className={`size-3 rounded-full border ${st === 'completed' ? 'border-turf bg-turf' : st === 'skipped' ? 'border-muted bg-raised' : 'border-ink/40'}`}><span className="sr-only">{tx(w.title)}: {st === 'completed' ? tx('done') : st === 'skipped' ? tx('not done') : tx('to do')}</span></li>;
              })}
            </ul>
          )}
        </div>
        <div className={tile}>
          {streak >= 1 ? (
            <>
              <p className="figure text-3xl">{streak}</p>
              <p className="text-sm font-semibold">{streak === 1 ? tx('week on track') : tx('weeks in a row on track')}</p>
              <p className="text-xs text-muted">{tx('at least {n} trainings a week', { n: target })}</p>
            </>
          ) : (
            <>
              <p className="figure text-3xl">{main ? allDone : history.length}</p>
              <p className="text-sm font-semibold">{tx('trainings done')}</p>
              {since && <p className="text-xs text-muted">{tx('since {d}', { d: since })}</p>}
            </>
          )}
        </div>
        {best ? (
          <div className={`${tile} col-span-2 lg:col-span-1`}>
            <p className="figure text-3xl text-turf">{best.metric === 'fastest_time' ? `−${duration(recordGain(best)!)}` : `+${best.metric === 'max_reps' ? recordGain(best) : kg(recordGain(best)!)}`}<span className="text-lg">{best.metric === 'max_reps' ? ` ${tx('reps')}` : best.metric === 'fastest_time' ? '' : ' kg'}</span></p>
            <p className="truncate text-sm font-semibold">{recordLabel(best)}</p>
            <p className="text-xs text-muted">{recordValue({ metric: best.metric, value: best.first!.value })} → {recordValue(best)}</p>
          </div>
        ) : (
          <div className={`${tile} col-span-2 lg:col-span-1`}>
            <p className="figure text-3xl">{history.filter((x) => x >= fourWeeksAgo(today)).length}</p>
            <p className="text-sm font-semibold">{tx('trainings in 4 weeks')}</p>
          </div>
        )}
      </div>
    </section>
  );
}

type Row = Database['public']['Tables']['check_ins']['Row'];
const SCORES = [
  ['sleep_quality', 'Sleep', 'Bad', 'Great'], ['energy', 'Energy', 'Low', 'High'], ['stress', 'Stress', 'Low', 'High'],
  ['soreness', 'Soreness', 'None', 'A lot'], ['motivation', 'Motivation', 'Low', 'High'],
  ['training_adherence', 'Training as planned', 'Not at all', 'Fully'], ['nutrition_adherence', 'Eating as planned', 'Not at all', 'Fully'],
] as const;
type ScoreKey = (typeof SCORES)[number][0];

function CheckIn({ link, athlete, coach, open, onOpen }: { link: string; athlete: string; coach: string; open: boolean; onOpen: () => void }) {
  const tx = useT();
  const week = weekStart(new Date());
  const [row, setRow] = useState<Row | null | undefined>(undefined);
  const [editing, setEditing] = useState(false);
  const [msg, setMsg] = useState('');
  const [v, setV] = useState(0);

  useEffect(() => {
    let live = true;
    (async () => {
      const { data } = await supabase.from('check_ins').select('*').eq('coach_athlete_id', link).eq('week_start', week).maybeSingle();
      if (live) setRow(data);
    })();
    return () => { live = false; };
  }, [link, week, v]);

  async function submit(f: FormData) {
    setMsg('');
    const score = (k: ScoreKey) => (f.get(k) ? Number(f.get(k)) : null);
    const bw = String(f.get('bodyweight') ?? '').replace(',', '.').trim();
    const { error } = await supabase.from('check_ins').upsert({
      coach_athlete_id: link, athlete_id: athlete, week_start: week, submitted_at: new Date().toISOString(),
      sleep_quality: score('sleep_quality'), energy: score('energy'), stress: score('stress'), soreness: score('soreness'),
      motivation: score('motivation'), training_adherence: score('training_adherence'), nutrition_adherence: score('nutrition_adherence'),
      bodyweight_kg: bw ? Number(bw) : null,
      wins: String(f.get('wins') ?? ''), struggles: String(f.get('struggles') ?? ''), questions: String(f.get('questions') ?? ''),
    }, { onConflict: 'coach_athlete_id,week_start' });
    if (error && needsParent(error)) return setMsg(tx('A parent has to agree before this is kept. Ask them in Settings.'));
    if (error) return setMsg(error.message.includes('bodyweight') ? tx('Enter your bodyweight in kg, between 20 and 400.') : tx('Your check-in was not sent. Try again.'));
    setEditing(false); setV((x) => x + 1);
  }

  if (row === undefined) return <p className="mt-3 text-muted">{tx('Loading…')}</p>;

  // not sent yet and not opened: a short card instead of the whole form
  if (!row?.submitted_at && !open) return (
    <div className="mt-4 rounded-lg border border-line bg-surface p-5">
      <p className="font-semibold">{tx('Not sent yet for the week of')}{' '}{day(week)}</p>
      <p className="mt-1 text-sm text-muted">{tx('Seven quick scores and a few words. About 2 minutes.')}{' '}{coach.split(' ')[0]} {tx('uses it to adjust your training.')}</p>
      <button onClick={onOpen} className="btn btn-primary mt-4 w-full">{tx('Fill in my check-in')}</button>
    </div>
  );

  if (row?.submitted_at && !editing) return (
    <div className="mt-4 rounded-lg border border-line bg-surface p-5">
      <p className="font-semibold">{tx('Sent for the week of')}{' '}{day(week)}</p>
      <p className="mt-1 text-sm text-muted">{row.reviewed_at ? `${coach} replied.` : tx('{a} has not replied yet.', { a: coach })}</p>
      {row.coach_response && <p className="mt-4 whitespace-pre-wrap rounded-md bg-raised p-4">{row.coach_response}</p>}
      {!row.reviewed_at && <button onClick={() => setEditing(true)} className="btn btn-quiet mt-4">{tx('Change answers')}</button>}
    </div>
  );

  return (
    <form action={submit} className="mt-4 space-y-5 rounded-lg border border-line bg-surface p-5">
      <p className="text-sm text-muted">{tx('Week of')}{' '}{day(week)}{tx('. Score each from 1 to 5.')}{' '}{coach.split(' ')[0]} {tx('reads this to adjust your training.')}</p>
      {SCORES.map(([k, label, lo, hi]) => (
        <fieldset key={k}>
          <legend className="text-sm font-semibold">{tx(label)}</legend>
          <div className="mt-2 flex items-center gap-1.5">
            <span className="min-w-0 flex-1 text-xs text-muted">{tx(lo)}</span>
            {[1, 2, 3, 4, 5].map((n) => (
              <label key={n} className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-md border border-line bg-raised text-sm font-semibold has-checked:border-ember has-checked:bg-ember has-checked:text-surface has-focus-visible:ring-2 has-focus-visible:ring-ember">
                <input type="radio" name={k} value={n} defaultChecked={row?.[k] === n} className="sr-only" />{n}
              </label>
            ))}
            <span className="min-w-0 flex-1 text-right text-xs text-muted">{tx(hi)}</span>
          </div>
        </fieldset>
      ))}
      <label className="block">
        <span className="mb-2 block text-sm font-semibold">{tx('Bodyweight (kg, optional)')}</span>
        <input name="bodyweight" inputMode="decimal" defaultValue={row?.bodyweight_kg ?? ''} className="field w-32" />
      </label>
      {([['wins', tx('What went well?')], ['struggles', tx('What was hard?')], ['questions', tx('Questions for your coach')]] as const).map(([k, l]) => (
        <label key={k} className="block">
          <span className="mb-2 block text-sm font-semibold">{tx(l)}</span>
          <textarea name={k} rows={2} maxLength={2000} defaultValue={row?.[k] ?? ''} className="field py-2.5" />
        </label>
      ))}
      {msg && <p role="alert" className="text-sm text-danger">{msg}</p>}
      <SubmitButton className="btn btn-primary w-full">{tx('Send check-in')}</SubmitButton>
    </form>
  );
}

/** Bella's advice to rest, from the watch and the days trained in a row. */
function Rest({ athleteId, done, day, ...p }: { athleteId: string; done: { day: string; minutes: number }[]; day: string; own: boolean; moveTo: string; onMove: () => Promise<void>; coach?: string }) {
  const { loading, r } = useWatchReadiness(athleteId);
  return loading ? null : <BellaRest r={r} streak={load(done, day).streak} day={day} {...p} />;
}

/** The readiness score from the watch next to the greeting; nothing without watch data. */
function ReadinessBadge({ athleteId }: { athleteId: string }) {
  const tx = useT();
  const { r } = useWatchReadiness(athleteId);
  if (!r) return null;
  return <a href="#recovery" className="rounded-sm bg-volt px-2 py-1 text-sm font-semibold text-volt-ink">{tx('Readiness')}{' '}{r.score}/100</a>;
}

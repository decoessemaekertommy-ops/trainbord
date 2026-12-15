'use client';
import { t as tr, dateLocale, useT } from '@/lib/i18n';
import { MEAL_PHOTO, Photo } from '@/components/photo';
import { AutoAdapt } from '@/components/auto-adapt';
import { needsParent } from '@/lib/guardian';
import type { Database } from '@trainbord/db';
import { duration, kg, weekStart } from '@trainbord/core';
import Link from 'next/link';
import { byProgramOrder } from '@trainbord/core/progress';
import { ProgressRing } from '@/components/magic';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Thread } from '@/components/thread';
import { HOME_WORKOUTS } from '@trainbord/core/home-workouts';
import { OwnWorkoutsDialog } from './home-workouts';
import { Recovery, useWatchReadiness } from './recovery';
import { MEAL_LABEL, type Recipe, TAG_LABEL, loadRecipes, recipeOfDay } from '@/lib/recipes';
import { type Kind, formatLabel, isoDay, kindBar } from '@/lib/data';
import { myAthleteId } from '@/lib/nutrition';
import { type Linked, type PlanWorkout, planProgramWorkout, sessionFor, skipProgramWorkout, skipSession, startProgramWorkout, suggestedDay } from '@/lib/program';
import { PlanTimeDialog } from './plan-time';
import { readCache, writeCache } from '@/lib/cache';
import { supabase } from '@/lib/supabase';
import { IntakeCard } from '@/components/intake-card';
import { GettingStarted } from '@/components/getting-started';
import { MyPasses } from '@/components/session-passes';
import { CatchUp, type Missed } from '@/components/catch-up';
import { QuickWorkout } from '@/components/quick-workout';
import { IntakeReminder } from '@/components/intake-reminder';
import { SubmitButton } from '@/components/submit-button';
import { friendly } from '@/lib/errors';

type Coach = { link: string; name: string };
type Session = { id: string; title: string; format: string; kind: Kind; scheduled_at: string; planned_minutes: number; status: string };
type Program = { id: string; plan_id: string; start_date: string; assigned_by: string | null; plans: { title: string; description: string; duration_weeks: number | null } | null;
  workouts: PlanWorkout[]; linked: Linked[] };
type Record = { exercise_name: string; metric: string; distance_m: number | null; value: number; achieved_at: string };
type Data = { me: string; first: string; noProfile: boolean; coaches: Coach[]; sessions: Session[]; programs: Program[]; records: Record[];
  done: { day: string; minutes: number }[]; checkinSent: boolean; meal: Recipe | null };

const day = (iso: string) => new Date(iso).toLocaleDateString(dateLocale(), { weekday: 'short', day: 'numeric', month: 'short' });
const time = (iso: string) => new Date(iso).toLocaleTimeString(dateLocale(), { hour: '2-digit', minute: '2-digit' });
const DIST: { [m: number]: string } = { 1000: '1 km', 5000: '5 km', 10000: '10 km', 21097.5: 'Half marathon', 42195: 'Marathon' };

function recordValue(r: Record) {
  if (r.metric === 'max_reps') return `${r.value} reps`;
  if (r.metric === 'fastest_time') return duration(r.value);
  return `${kg(r.value)} kg`;
}
function recordLabel(r: Record) {
  if (r.metric === 'fastest_time') return DIST[r.distance_m ?? 0] ?? `${kg((r.distance_m ?? 0) / 1000)} km`;
  return `${r.exercise_name}${r.metric === 'e1rm' ? ', estimated 1RM' : r.metric === 'max_reps' ? ', most reps' : ''}`;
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
  const [timing, setTiming] = useState<{ title: string; sub: string; initial: Date; save: (d: Date) => Promise<void> } | null>(null);
  const [skipped, setSkipped] = useState<{ title: string; undo: () => Promise<void> } | null>(null);   // the last thing marked as not done
  const [v, setV] = useState(0);   // the weekly check-in form, opened from Today or its own card
  const [caught, setCaught] = useState('');   // what the catch-up did

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const me = await myAthleteId();
        const today = new Date(); today.setHours(0, 0, 0, 0);
        const twoWeeks = new Date(today.getTime() - 14 * 864e5);
        const [self, links, sessions, programs, records, done, recipes] = await Promise.all([
          supabase.from('athletes').select('first_name, sport').eq('id', me).single(),
          supabase.from('coach_athletes').select('id, coach_id').eq('athlete_id', me).neq('status', 'ended').order('created_at'),
          supabase.from('workouts').select('id, title, format, kind, scheduled_at, planned_minutes, status').eq('athlete_id', me).in('status', ['planned', 'in_progress'])
            .gte('scheduled_at', today.toISOString()).order('scheduled_at').limit(10),
          supabase.from('plan_assignments').select('id, plan_id, start_date, assigned_by, plans(title, description, duration_weeks)').eq('athlete_id', me).eq('status', 'active').order('start_date', { ascending: false }),
          supabase.from('personal_records').select('exercise_name, metric, distance_m, value, achieved_at').eq('athlete_id', me).order('achieved_at', { ascending: false }).limit(60),
          supabase.from('workouts').select('started_at, ended_at, scheduled_at, planned_minutes').eq('athlete_id', me).eq('status', 'completed').gte('scheduled_at', twoWeeks.toISOString()),
          loadRecipes().catch(() => [] as Recipe[]),   // the meal of the day is a bonus: no error if it fails
        ]);
        const assigns = programs.data ?? [];
        const [pws, linked] = assigns.length ? await Promise.all([
          supabase.from('plan_workouts').select('id, plan_id, week, day, position, title, kind, est_minutes, notes').in('plan_id', assigns.map((a) => a.plan_id)),
          supabase.from('workouts').select('id, plan_workout_id, status, scheduled_at, assignment_id').in('assignment_id', assigns.map((a) => a.id)),
        ]) : [{ data: [] }, { data: [] }];
        const coachIds = (links.data ?? []).map((l) => l.coach_id);
        const [names, sent] = coachIds.length ? await Promise.all([
          supabase.from('profiles').select('id, first_name, last_name').in('id', coachIds).then((r) => r.data ?? []),
          supabase.from('check_ins').select('id').eq('coach_athlete_id', links.data![0].id).eq('week_start', weekStart(new Date())).not('submitted_at', 'is', null).maybeSingle().then((r) => !!r.data),
        ]) : [[], false];
        // records are only written when beaten, so the newest per exercise and metric is the current best
        const seen = new Set<string>();
        const best = (records.data ?? []).filter((r) => { const k = `${r.exercise_name}|${r.metric}|${r.distance_m}`; return !seen.has(k) && !!seen.add(k); });
        if (!live) return;
        setD(cacheHome({
          me, first: self.data?.first_name ?? '', noProfile: !self.data?.sport,
          coaches: (links.data ?? []).map((l) => {
            const p = names.find((n) => n.id === l.coach_id);
            return { link: l.id, name: p ? `${p.first_name} ${p.last_name}`.trim() || 'Your coach' : 'Your coach' };
          }),
          sessions: (sessions.data ?? []) as Session[], records: best.slice(0, 4),
          programs: assigns.map((a) => ({ ...a, workouts: ((pws.data ?? []) as (PlanWorkout & { plan_id: string })[]).filter((w) => w.plan_id === a.plan_id).sort(byProgramOrder),
            linked: ((linked.data ?? []) as (Linked & { assignment_id: string })[]).filter((l) => l.assignment_id === a.id) })) as Program[],
          checkinSent: sent, meal: recipeOfDay(recipes),
          done: (done.data ?? []).map((w) => {
            const s = new Date(w.started_at ?? w.scheduled_at ?? Date.now());
            const min = w.started_at && w.ended_at ? Math.round((new Date(w.ended_at).getTime() - s.getTime()) / 60e3) : w.planned_minutes;
            return { day: isoDay(s), minutes: Math.max(0, Math.min(600, min)) };
          }),
        }));
      } catch (e) {
        if (live) setError(friendly(e, 'Your home screen could not be loaded.'));
      }
    })();
    return () => { live = false; };
  }, [v]);

  if (error) return <p role="alert" className="text-danger">{tx(error)}</p>;
  if (!d) return <p className="text-muted">{tx('Loading your day…')}</p>;
  const coach = d.coaches[active];
  const todayKey = isoDay(new Date());
  const today = d.sessions.filter((s) => isoDay(new Date(s.scheduled_at)) === todayKey);
  const later = d.sessions.filter((s) => isoDay(new Date(s.scheduled_at)) !== todayKey).slice(0, 5);

  // the next program workout to do, for the "Today" list when nothing is planned today
  const prog = d.programs.map((p) => {
    const by = sessionFor(p.linked);
    return { p, by, next: p.workouts.find((w) => !['completed', 'skipped'].includes(by.get(w.id)?.status ?? '')) };
  });
  const firstProg = prog.find((x) => x.next && !x.by.get(x.next.id));

  // behind: program workouts whose day has passed that are not done, including ones planned in the past and not done
  const missed: Missed[] = prog.flatMap(({ p, by }) => p.workouts.filter((w) => {
    const s = by.get(w.id);
    if (s && s.status !== 'planned') return false;
    if (s) return !!s.scheduled_at && isoDay(new Date(s.scheduled_at)) < todayKey;
    return isoDay(suggestedDay(p.start_date, w)) < todayKey;
  }).map((w) => ({ a: p, w, existing: by.get(w.id), program: p.plans?.title ?? 'your program' })));
  const showCatchUp = missed.length >= 2 || missed.some((m) => m.existing);
  const busyDays = new Set(d.sessions.map((s) => isoDay(new Date(s.scheduled_at))));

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
      .map(({ w, dayKey }) => ({ key: `todo-${w.id}`, day: dayKey, at: null, title: w.title, meta: p.plans?.title ?? 'Program', bar: kindBar[w.kind as Kind] ?? 'bg-line', todo: { p, w, by } }))),
  ].sort((a, b) => a.day.localeCompare(b.day) || (a.at ?? '9').localeCompare(b.at ?? '9')).slice(0, 6);
  const dayOnly = (key: string) => new Date(`${key}T12:00`).toLocaleDateString(dateLocale(), { weekday: 'short', day: 'numeric', month: 'short' });
  async function start(p: Program, w: PlanWorkout, by: Map<string, Linked>) {
    setBusy(w.id); setStartErr('');
    try { router.push(`/app/workout?id=${await startProgramWorkout(p, w, by.get(w.id))}`); }
    catch (e) { setBusy(''); setStartErr(friendly(e)); }
  }

  // "Couldn't do it": marks it skipped and offers an undo for a moment
  async function skip(title: string, run: () => Promise<() => Promise<void>>) {
    if (!confirm(`Mark "${title}" as not done? It leaves your to-do list; your coach sees it was skipped.`)) return;
    try { const undo = await run(); setSkipped({ title, undo }); setV((x) => x + 1); }
    catch (e) { setStartErr(friendly(e)); }
  }
  const skipBtn = (onClick: () => void) => (
    <button onClick={onClick} className="btn border border-ground/30 text-ground/80 hover:bg-ground/10">{tx('Couldn\'t do it')}</button>
  );

  // everything the athlete has to do today, in order
  type Todo = { key: string; when: string; title: string; meta: string; action: React.ReactNode; bar: string };
  const todos: Todo[] = [
    ...today.map((s) => ({
      key: s.id, when: time(s.scheduled_at), title: s.title, meta: `${formatLabel(s.format)} · ${s.planned_minutes} min`, bar: kindBar[s.kind],
      action: <span className="flex gap-2">
        {s.format === 'self' && s.status === 'planned' && (
          <button onClick={() => setTiming({ title: s.title, sub: 'Your own training', initial: new Date(s.scheduled_at), save: async (when) => {
            const { error } = await supabase.from('workouts').update({ scheduled_at: when.toISOString() }).eq('id', s.id);
            if (error) throw new Error(tr('The time could not be changed. Try again.'));
          } })} className="btn border border-ground/30 text-ground hover:bg-ground/10">{tx('Change time')}</button>
        )}
        <Link href={`/app/workout?id=${s.id}`} className="btn btn-volt">{s.status === 'in_progress' ? tx('Continue') : tx('Open')}</Link>
        {s.format === 'self' && skipBtn(() => skip(s.title, () => skipSession(s.id)))}
      </span>,
    })),
    ...(!today.length && firstProg?.next ? [{
      key: 'prog', when: 'Any time', title: firstProg.next.title, bar: kindBar[firstProg.next.kind],
      meta: `${firstProg.p.plans?.title ?? 'Program'} · week ${firstProg.next.week}${firstProg.next.est_minutes ? ` · ${firstProg.next.est_minutes} min` : ''}`,
      action: <span className="flex gap-2">
        <button onClick={() => start(firstProg.p, firstProg.next!, firstProg.by)} disabled={!!busy} className="btn btn-volt">{busy ? 'Starting…' : tx('Start')}</button>
        <button onClick={() => {
          const fp = firstProg, w = fp.next!, at = new Date(); at.setHours(Math.max(at.getHours() + 1, 18), 0, 0, 0);
          setTiming({ title: w.title, sub: `${fp.p.plans?.title ?? 'Program'} · week ${w.week}`, initial: at,
            save: async (when) => { await planProgramWorkout(fp.p, w, when, fp.by.get(w.id)); } });
        }} className="btn border border-ground/30 text-ground hover:bg-ground/10">{tx('Choose a time')}</button>
        {skipBtn(() => { const fp = firstProg, w = fp.next!; skip(w.title, () => skipProgramWorkout(fp.p, w, fp.by.get(w.id))); })}
      </span>,
    }] : []),
    ...(coach && !d.checkinSent ? [{
      key: 'checkin', when: 'This week', title: 'Weekly check-in', meta: `${d.coaches[0].name} reads it to adjust your training`, bar: 'bg-ember',
      action: <button onClick={() => { setCheckin(true); setTimeout(() => document.getElementById('checkin')?.scrollIntoView({ behavior: 'smooth' }), 50); }}
        className="btn border border-ground/30 text-ground hover:bg-ground/10">{tx('Fill in')}</button>,
    }] : []),
  ];

  return (
    <>
      <title>{tx('Trainbord')}</title>
      <p className="text-muted">{new Date().toLocaleDateString(dateLocale(), { weekday: 'long', day: 'numeric', month: 'long' })}</p>
      <h1 className="mt-1 text-[clamp(40px,5.5vw,64px)]">{tx('Hi')}{d.first ? `, ${d.first}` : ''}</h1>
      <GettingStarted role="athlete" athleteId={d.me} fallback={<IntakeCard athleteId={d.me} />} />

      {/* today: everything to do, in one place */}
      <section aria-labelledby="h-today" className="mt-6 rounded-lg bg-ink p-5 text-ground sm:p-7">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="h-today" className="text-[clamp(28px,3vw,36px)]">{tx('Today')}</h2>
          <ReadinessBadge athleteId={d.me} />
        </div>
        {todos.length ? (
          <ul className="mt-4 divide-y divide-ground/15">
            {todos.map((t) => (
              <li key={t.key} className="flex flex-wrap items-center gap-x-4 gap-y-3 py-4">
                {/* on the dark block black would vanish: strength and the like show in champagne */}
                <span className={`h-10 w-0.5 shrink-0 rounded-full ${t.bar === 'bg-ember' ? 'bg-gold' : t.bar}`} aria-hidden="true" />
                <span className="w-20 shrink-0 text-sm tabular-nums text-ground/70">{t.when}</span>
                <span className="min-w-0 flex-1 basis-48"><span className="block text-lg font-semibold">{tx(t.title)}</span><span className="block text-sm text-ground/70">{t.meta}</span></span>
                {t.action}
              </li>
            ))}
          </ul>
        ) : <p className="mt-3 text-lg">{tx('Nothing left for today. Rest well: recovery is part of training.')}</p>}
        {showCatchUp && <CatchUp missed={missed} busyDays={busyDays} dark onDone={(m) => { setCaught(m); setV((x) => x + 1); }} />}
        {caught && <p role="status" className="mt-2 text-sm text-ground/80">{caught}</p>}
        {startErr && <p role="alert" className="mt-2 text-sm text-volt">{startErr}</p>}
        {skipped && (
          <p role="status" className="mt-2 text-sm text-ground/80">
            &ldquo;{tx(skipped.title)}{tx('” is marked as not done.')}{' '}
            <button className="font-semibold text-volt underline underline-offset-4" onClick={async () => { await skipped.undo(); setSkipped(null); setV((x) => x + 1); }}>{tx('Undo')}</button>
          </p>
        )}
        {!today.length && upcoming[0] && <p className="mt-2 text-sm text-ground/70">{tx('Next up:')}{' '}{upcoming[0].title}, {upcoming[0].at ? `${day(upcoming[0].at)} at ${time(upcoming[0].at)}` : dayOnly(upcoming[0].day)}</p>}
        {!coach && !prog.length && <p className="mt-2 text-sm text-ground/70">{tx('No program yet.')}{' '}<Link href="/app/programs" className="font-semibold text-volt underline underline-offset-4">{tx('Choose a program')}</Link> {tx('to train on your own, or open the invite link from your coach.')}</p>}
      </section>

      {!d.coaches.length && <AutoAdapt athleteId={d.me} />}
      {!coach && !prog.length && (
        <Link href="/app/programs" className="group mt-6 grid overflow-hidden rounded-lg border border-line bg-surface transition-colors hover:border-muted sm:grid-cols-[2fr_3fr]">
          <span className="block aspect-[3/2] overflow-hidden bg-raised sm:aspect-auto"><Photo name="looking-ahead" alt="" position="30% center" sizes="(min-width: 640px) 40vw, 100vw" /></span>
          <span className="flex flex-col justify-center p-5 sm:p-6">
            <span className="text-[26px] leading-tight">{tx('Start a program')}</span>
            <span className="mt-1 text-muted">{tx('Strength, running, Hyrox, stretching and more, week by week. Week 1 is free.')}</span>
            <span className="mt-3 font-semibold underline-offset-4 group-hover:underline">{tx('Choose a program')}</span>
          </span>
        </Link>
      )}

      {timing && <PlanTimeDialog title={tx(timing.title)} sub={timing.sub} initial={timing.initial} onClose={() => setTiming(null)}
        onSave={async (when) => { await timing.save(when); setTiming(null); setV((x) => x + 1); }} />}

      {d.meal && (
        <Link href={`/app/nutrition/recipe?id=${d.meal.id}`} aria-label={`Meal of the day: ${tx(d.meal.title)}`}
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
          {!prog.length && (
            <section aria-labelledby="h-start" className="rounded-lg border border-line bg-surface p-5 sm:p-6">
              <h2 id="h-start" className="text-[28px]">{tx('Start a program')}</h2>
              <p className="mt-2 max-w-[60ch] text-muted">{tx('Ready-made programs for running, strength, muscle, cycling, swimming, triathlon, Hyrox and more, from 2 to 6 times a week. Week 1 is free.')}</p>
              <Link href="/app/programs" className="btn btn-primary mt-4">{tx('Choose a program')}</Link>
            </section>
          )}

          <Recovery athleteId={d.me} done={d.done} />
          <MyPasses athleteId={d.me} />
          <IntakeReminder athleteId={d.me} />

          {d.noProfile && (
            <section className="rounded-lg border border-line bg-surface p-5">
              <h2 className="text-[28px]">{tx('Tell us how you train')}</h2>
              <p className="mt-2 text-muted">{tx('Your sport, goal, the days you can train and the equipment you have. Your coach plans with it.')}</p>
              <Link href="/app/settings#sport" className="btn btn-primary mt-4">{tx('Fill in your sport profile')}</Link>
            </section>
          )}

          <section aria-labelledby="h-sessions">
            <div className="flex items-baseline justify-between gap-4">
              <h2 id="h-sessions" className="text-[28px]">{tx('Coming up')}</h2>
              <Link href="/app/calendar" className="text-sm font-semibold underline underline-offset-4">{tx('Open my calendar')}</Link>
            </div>
            {!upcoming.length ? <p className="mt-3 text-muted">{tx('Nothing else planned for the coming days.')}</p> : (
              <ul className="mt-4 divide-y divide-line rounded-lg border border-line bg-surface">
                {upcoming.map((u) => {
                  const inner = (
                    <>
                      <span className={`h-8 w-1 shrink-0 rounded-full ${u.bar}`} aria-hidden="true" />
                      <span className="w-24 shrink-0 text-sm tabular-nums text-muted sm:w-28">{u.at ? `${day(u.at)} · ${time(u.at)}` : dayOnly(u.day)}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{tx(u.title)}</span>
                        {u.todo && <span className="block truncate text-sm text-muted">{tx('No time yet ·')}{' '}<span className="font-semibold text-ink underline underline-offset-4">{tx('Choose a time')}</span></span>}
                      </span>
                      {!u.todo && <span className="shrink-0 text-sm tabular-nums text-muted">{u.meta}</span>}
                    </>
                  );
                  const cls = 'flex w-full items-center gap-4 px-5 py-3 text-left hover:bg-raised';
                  return (
                    <li key={u.key}>
                      {u.session ? <Link href={`/app/workout?id=${u.session.id}`} className={cls}>{inner}</Link> : (
                        <button type="button" className={cls} onClick={() => {
                          const { p, w, by } = u.todo!;
                          setTiming({ title: w.title, sub: `${p.plans?.title ?? 'Program'} · week ${w.week}`, initial: new Date(`${u.day}T18:00`),
                            save: async (when) => { await planProgramWorkout(p, w, when, by.get(w.id)); } });
                        }}>{inner}</button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {prog.length > 0 && (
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
                      <p className="text-lg font-semibold">{p.plans?.title ?? tx('Program')}</p>
                      <p className="text-sm text-muted">{done} {tx('of')}{' '}{p.workouts.length} {tx('done')}{next ? ` · next: ${tx(next.title)} (week ${next.week})` : locked ? tx(' · week 1 done') : tx(' · finished, well done!')}</p>
                      {locked && <p className="text-sm text-muted">{tx('Week 1 is free. Weeks 2 to')}{' '}{p.plans!.duration_weeks} {tx('come with Trainbord Premium, coming soon.')}</p>}
                    </div>
                    <Link href={`/app/program?a=${p.id}`} className="btn btn-quiet">{tx('All weeks')}</Link>
                  </article>
                );
              })}
            </section>
          )}

          <section aria-labelledby="h-quick" className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-line bg-surface p-5">
            <div>
              <h2 id="h-quick" className="text-[24px]">{tx('Quick workout')}</h2>
              <p className="mt-1 text-sm text-muted">{tx('Your time, your place, your focus: a workout made for you on the spot.')}</p>
            </div>
            <button onClick={() => setQuick(true)} className="btn btn-primary">{tx('Make one')}</button>
          </section>
          {quick && <QuickWorkout athleteId={d.me} onClose={() => { setQuick(false); setV((x) => x + 1); }} />}

          <section aria-labelledby="h-home" className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-line bg-surface p-5">
            <div>
              <h2 id="h-home" className="text-[24px]">{tx('Workouts at home')}</h2>
              <p className="mt-1 text-sm text-muted">{HOME_WORKOUTS.length} {tx('ready-made workouts, no gym needed,')}{' '}{Math.min(...HOME_WORKOUTS.map((w) => w.minutes))}–{Math.max(...HOME_WORKOUTS.map((w) => w.minutes))} {tx('min')}</p>
            </div>
            <button onClick={() => setHome(true)} className="btn btn-primary">{tx('Choose a workout')}</button>
          </section>
          {home && <OwnWorkoutsDialog title={tx('Workouts at home')} list={HOME_WORKOUTS} athleteId={d.me} onClose={() => setHome(false)}
            intro={tx("No gym needed. Start one and log it like any session.")} />}

          {d.records.length > 0 && (
            <section aria-labelledby="h-records">
              <div className="flex items-baseline justify-between gap-4">
                <h2 id="h-records" className="text-[28px]">{tx('Records')}</h2>
                <Link href="/app/progress" className="text-sm font-semibold underline underline-offset-4">{tx('All progress')}</Link>
              </div>
              <ul className="mt-4 grid grid-cols-2 gap-3">
                {d.records.map((r) => (
                  <li key={`${r.exercise_name}${r.metric}${r.distance_m}`} className="rounded-lg border border-line bg-surface p-4">
                    <p className="figure text-3xl">{recordValue(r)}</p>
                    <p className="mt-1 text-sm font-semibold">{recordLabel(r)}</p>
                    <p className="text-xs text-muted">{day(r.achieved_at)}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <div className="min-w-0 space-y-10">
          {coach ? (
            <>
              <section aria-labelledby="h-checkin" id="checkin" className="scroll-mt-6">
                <h2 id="h-checkin" className="scroll-mt-6 text-[28px]">{tx('Weekly check-in')}</h2>
                <CheckIn key={coach.link} link={coach.link} athlete={d.me} coach={coach.name} open={checkin} onOpen={() => setCheckin(true)} />
              </section>
              <section aria-labelledby="h-messages">
                <h2 id="h-messages" className="text-[28px]">{tx('Messages')}</h2>
                <div className="mt-4 overflow-hidden rounded-lg border border-line">
                  <Thread key={coach.link} link={coach.link} name={coach.name} empty={`No messages yet. Ask ${coach.name.split(' ')[0]} anything here.`} />
                </div>
              </section>
            </>
          ) : (
            <section className="rounded-lg border border-line bg-surface p-5">
              <h2 className="text-[28px]">{tx('Your coach')}</h2>
              <p className="mt-2 text-muted">{tx('Training with a coach? Open the invite link they sent you, or enter their code: check-ins and messages then appear here, and every week of your program opens.')}</p>
              <Link href="/app/settings#gyms" className="btn btn-quiet mt-4">{tx('Enter a code from your coach')}</Link>
            </section>
          )}
        </div>
      </div>
    </>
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
    if (error) return setMsg(error.message.includes('bodyweight') ? 'Enter your bodyweight in kg, between 20 and 400.' : 'Your check-in was not sent. Try again.');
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
      <p className="mt-1 text-sm text-muted">{row.reviewed_at ? `${coach} replied.` : `${coach} has not replied yet.`}</p>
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
      {([['wins', 'What went well?'], ['struggles', 'What was hard?'], ['questions', 'Questions for your coach']] as const).map(([k, l]) => (
        <label key={k} className="block">
          <span className="mb-2 block text-sm font-semibold">{l}</span>
          <textarea name={k} rows={2} maxLength={2000} defaultValue={row?.[k] ?? ''} className="field py-2.5" />
        </label>
      ))}
      {msg && <p role="alert" className="text-sm text-danger">{msg}</p>}
      <SubmitButton className="btn btn-primary w-full">{tx('Send check-in')}</SubmitButton>
    </form>
  );
}

/** The readiness score from the watch next to the greeting; nothing without watch data. */
function ReadinessBadge({ athleteId }: { athleteId: string }) {
  const tx = useT();
  const { r } = useWatchReadiness(athleteId);
  if (!r) return null;
  return <a href="#recovery" className="rounded-sm bg-volt px-2 py-1 text-sm font-semibold text-volt-ink">{tx('Readiness')}{' '}{r.score}/100</a>;
}

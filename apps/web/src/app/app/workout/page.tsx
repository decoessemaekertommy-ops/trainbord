'use client';
import { ShortToday } from '@/components/short-today';
import { Odometer, TextMorph } from '@/components/motion';
import { exName, exText } from '@/lib/i18n/exercises';
import { t as tr, dateLocale, useT } from '@/lib/i18n';
import { Photo, WorkoutStrip } from '@/components/photo';
import { ProgramStretchPart } from '@/components/program-stretch';
import { Explain, mentionsZones } from '@/components/explain';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';
import { isBodyweight, prescription, sections } from '@trainbord/core/workout';
import { effortSay, noteParts, tempoSay } from '@trainbord/core/plain';
import { formatLabel, kindBorder, kinds } from '@/lib/data';
import { useRole } from '@/lib/role';
import { blocks } from '@trainbord/core/lifting';
import { TALK } from '@/lib/talks';
import { useAlone } from '@/lib/my-coaches';
import { supabase } from '@/lib/supabase';
import { SessionFeedback } from '@/components/session-feedback';
import { TestResultField } from '@/components/test-results';
import { TechniqueVideos } from '@/components/technique-videos';
import { CoachMessage } from '@/components/coach-message';
import { ExerciseInfo } from '@/components/exercise-info';
import { PlacePick } from '@/components/places';
import { useMissing, usePlaces } from '@/lib/places';
import { FirstGuide, type Stage, useFirstGuide } from './first-guide';
import { FinishScreen } from '@/components/finish-screen';
import { WorkoutSummary } from '@/components/workout-summary';
import { keepAwake, restAlarm } from '@/lib/rest-alarm';
import { isOffline, loggedHere, savePatch, usePendingSets } from '@/lib/offline-sets';
import { type Ex, type Help, type W, keepWorkout, loadWorkout, storedWorkout, suggestions, withSets } from '@/lib/workout-load';
import { useOnline } from '@/lib/online';
import { testFor } from '@trainbord/core/tests';
import { isoDay } from '@/lib/data';
import { DoneToggle, SetLogger, moreBtn } from './logger';

// One session, readable at a glance: what, when, for whom, from which program, and per exercise the
// target as big figures. Opened from the calendar by coach and athlete; prints cleanly for the gym floor.

/** local time as 2026-12-01T18:05, for notes */
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const SECTION = { warmup: 'Warm-up', main: 'Main part', cooldown: 'Cool-down' } as const;
const STATUS: Record<string, string> = { planned: 'Planned', in_progress: 'In progress', completed: 'Done', skipped: 'Skipped' };

/** One exercise per screen, or the whole list: what this person chose last. */
const LIST = 'tb-workout-list';
const wantsList = () => { try { return localStorage.getItem(LIST) === '1'; } catch { return false; } };
const allDone = (e: Ex) => e.skipped || (e.workout_sets.some((s) => s.completed) && e.workout_sets.filter((s) => s.completed && s.kind !== 'warmup').length >= (e.target.reps_max ?? e.target.reps_min ? e.target.sets ?? 1 : 1));

export default function Page() {
  const tx = useT();
  return <Suspense fallback={<p className="text-muted">{tx('Loading workout…')}</p>}><Workout /></Suspense>;
}

function Workout() {
  const tx = useT();
  const id = useSearchParams().get('id') ?? '';
  const coach = useRole() === 'coach';
  const [w, setW] = useState<W | null>(null);
  const [people, setPeople] = useState<string[]>([]);
  const [sugg, setSugg] = useState<Map<string, Help>>(new Map());
  const [rest, setRest] = useState<{ end: number; total: number } | null>(null);
  const [v, setV] = useState(0);   // bumped after a 1RM is saved: reload and recompute the weights
  const [nextUp, setNextUp] = useState<{ name: string; set: number } | null>(null);   // superset: which exercise comes now
  const [opened] = useState(() => Date.now());
  const [finishing, setFinishing] = useState(false);
  const [focus, setFocus] = useState(false);   // one exercise on a dark screen, in large figures
  const [justDone, setJustDone] = useState(false);
  const [loads, setLoads] = useState(0);
  const [info, setInfo] = useState<Ex | null>(null);   // the exercise whose explanation is open
  const [list, setList] = useState(wantsList);
  const [at, setAt] = useState<number | null>(null);   // the step on screen; null: the first one not done yet
  const [ticked, setTicked] = useState<Record<string, boolean>>({});   // exercises finished (or reopened) since it loaded
  const top = useRef<HTMLDivElement>(null);
  const [swapping, setSwapping] = useState<Ex | null>(null);   // choosing another exercise for this one
  const pending = usePendingSets();   // sets saved on this phone, waiting for a connection   // set rows start over each time fresh data (and weights) arrive
  const [error, setError] = useState('');

  const online = useOnline();
  const [places, setPlaces] = usePlaces(w && w.status !== 'completed' && !w.group_id && !w.hidden_content && online ? w.athlete_id : null), place = places[0];
  const missing = useMissing(place, (w?.workout_exercises ?? []).filter((e) => (e.target.sets ?? 0) > 0 && !e.skipped && !e.workout_sets.some((s) => s.completed)).map((e) => ({ name: e.exercise_name, id: e.exercise_id })));
  const [guide, guideOff] = useFirstGuide(w && !coach && w.status !== 'completed' && !w.group_id && !w.hidden_content && online ? w.athlete_id : null, id);
  const [setsHere, setSetsHere] = useState<Record<string, number>>({});   // ticks since it opened, for that first explanation
  const [copy, setCopy] = useState(false);   // shown from the copy on this phone (no signal)

  useEffect(() => {
    let live = true;
    (async () => {
      const show = (x: { w: W; sugg: Map<string, Help>; people: string[] }, fromPhone: boolean) => {
        setSugg(x.sugg); setW(x.w); setPeople(x.people); setCopy(fromPhone); setLoads((n) => n + 1);
      };
      // the copy on this phone first: at once, also in a gym without signal; the fresh one replaces it
      const offline = typeof navigator !== 'undefined' && !navigator.onLine;
      const first = storedWorkout(id);
      if (first) show(first, offline);
      if (offline && first) return;
      const got = await loadWorkout(id);
      if (!live) return;
      if ('w' in got) {
        show(got, false);
        keepWorkout(got.w, got.sugg, got.people);
        return;
      }
      if (first && isOffline(got.error)) return setCopy(true);
      setError(isOffline(got.error)
        ? tx('No connection, and this workout is not saved on this phone yet. Open it once with a connection; the workouts of the coming week are kept automatically.')
        : tx('This workout could not be found. It may have been deleted.'));
    })();
    return () => { live = false; };
  }, [id, v]);

  // first logged set starts the workout; finishing it records PRs and feeds next time's weights
  async function started() {
    if (!w || w.status !== 'planned') return;
    const at = new Date().toISOString();
    const res = await savePatch('workouts', w.id, { status: 'in_progress', started_at: at });
    if (res === 'saved' || res === 'waiting') setW({ ...w, status: 'in_progress', started_at: at });
  }
  function logged(e: Ex, all: boolean) { setSetsHere((x) => ({ ...x, [e.id]: (x[e.id] ?? 0) + 1 })); setTicked((x) => ({ ...x, [e.id]: all })); started(); }
  async function finish() {
    if (!w) return;
    const here = withSets(w.workout_exercises, loggedHere(w.id));
    if (!w.hidden_content && here.length && !here.some((e) => e.skipped || e.workout_sets.some((s) => s.completed)) && !confirm(tx('You have not ticked off anything yet. Finish this workout anyway? It then counts as done.'))) return;
    setFinishing(true);
    const now = new Date();
    // started days ago and gone on with today: it did not last all those days
    const start = w.started_at && now.getTime() - new Date(w.started_at).getTime() < 6 * 36e5 ? w.started_at : new Date(now.getTime() - w.planned_minutes * 60e3).toISOString();
    // the sets logged without signal are sent first: the workout only counts as done once they are in
    const res = await savePatch('workouts', w.id, { status: 'completed', started_at: start, ended_at: now.toISOString() });
    setFinishing(false);
    if (res !== 'saved' && res !== 'waiting') return setError(tx('The workout could not be finished. Try again.'));
    const next = { ...w, status: 'completed', started_at: start, workout_exercises: withSets(w.workout_exercises, loggedHere(w.id)) };   // with what was logged just now
    setW(next);
    setJustDone(true); setRest(null); setNextUp(null);
    if (coach) setTimeout(() => document.getElementById('after')?.scrollIntoView({ block: 'start' }), 50);   // the client first gets the finish screen
    keepWorkout(next, sugg, people);
  }
  async function skip(e: Ex, on: boolean) {
    if (!w) return;
    const res = await savePatch('workout_exercises', e.id, { skipped: on });
    if (res !== 'saved' && res !== 'waiting') return setError(tx('The exercise could not be skipped. Try again.'));
    setW({ ...w, workout_exercises: w.workout_exercises.map((x) => (x.id === e.id ? { ...x, skipped: on } : x)) });
  }
  /** Swap an exercise for a similar one (the rack is taken): same sets and reps, the new name, a note for the coach. */
  async function swapExercise(e: Ex, to: string, exerciseId: string | null): Promise<string | null> {
    if (!w) return tx('Not saved.');
    if (!online) return tx('Swapping an exercise needs a connection. Skip it for now, or do it when you are online.');
    const note = [tx('Instead of {a}', { a: e.exercise_name }), e.notes].filter(Boolean).join('. ').slice(0, 2000);
    const { error } = await supabase.from('workout_exercises').update({ exercise_name: to, exercise_id: exerciseId, notes: note }).eq('id', e.id);
    if (error) return tx('The exercise could not be swapped. Try again.');
    // fresh from the server: with the sets logged since it was opened, and the weights for the new exercise
    const got = await loadWorkout(id);
    if ('w' in got) { setSugg(got.sugg); setW(got.w); setLoads((n) => n + 1); keepWorkout(got.w, got.sugg, got.people); return null; }
    const next = { ...w, workout_exercises: w.workout_exercises.map((x) => (x.id === e.id ? { ...x, exercise_name: to, notes: note } : x)) };
    setSugg(await suggestions(next));   // weights for the new exercise
    setW(next);
    setLoads((n) => n + 1);
    return null;
  }

  async function saveOneRm(exercise: string, kg: number) {
    if (!w) return tx('Not loaded.');
    if (!online) return tx('Saving a 1RM needs a connection. Fill in the weight yourself for now.');
    const { error } = await supabase.from('training_maxes').upsert({ athlete_id: w.athlete_id, exercise_name: exercise, kg }, { onConflict: 'athlete_id,exercise_key' });
    if (error) return tx('The 1RM could not be saved. Try again.');
    setV((x) => x + 1);
    return null;
  }

  if (error) return <p role="alert" className="text-danger">{tx(error)} <Link href="/app/calendar" className="underline">{tx('Back to the calendar')}</Link></p>;
  if (!w) return <p className="text-muted">{tx('Loading workout…')}</p>;

  const start = w.scheduled_at ? new Date(w.scheduled_at) : null;
  const end = start ? new Date(start.getTime() + w.planned_minutes * 60e3) : null;
  const t = (d: Date) => d.toLocaleTimeString(dateLocale(), { hour: '2-digit', minute: '2-digit' });
  const pw = w.plan_workouts;
  const ex = w.workout_exercises;
  const totalSets = ex.reduce((n, e) => n + (e.target.sets ?? 0), 0);
  const mark = new Map(sections(ex).flatMap((x) => x.items).map((e, i) => [e.id, String(i + 1).padStart(2, '0')]));

  // one exercise (or superset) per screen while training, for the client; the last screen rounds it off
  const secs = sections(ex);
  const steps = secs.flatMap((x) => blocks(x.items).map((b) => b.items));
  const isDone = (e: Ex) => e.skipped || (ticked[e.id] ?? allDone(e));
  const paged = !coach || !w.group_id;   // also for a coach with one client: together through the workout
  const one = paged && !list && w.status !== 'completed' && steps.length > 1;
  const firstOpen = steps.findIndex((b) => !b.every(allDone));
  const dark = focus && one;
  const step = Math.min(at ?? (firstOpen < 0 ? steps.length : firstOpen), steps.length);
  const last = step === steps.length;
  const stepOf = new Map(steps.flatMap((b, i) => b.map((e) => [e.id, i] as const)));
  const off = (hidden: boolean) => (one && hidden ? 'not-print:hidden' : '');   // hidden, not removed: a weight you typed stays, and it all prints
  const go = (n: number) => { if (n >= steps.length) setFocus(false); setAt(n); setNextUp(null); requestAnimationFrame(() => top.current?.scrollIntoView({ block: 'start' })); };
  const view = (asList: boolean) => { try { if (asList) localStorage.setItem(LIST, '1'); else localStorage.removeItem(LIST); } catch {} setList(asList); setAt(null); };
  const open = ex.filter((e) => !isDone(e));
  const note = noteParts(pw?.notes);
  const coming = steps[step + 1];

  /** In a superset: on to the next exercise, the same set, without a rest. */
  function goTo(e: Ex, set: number) {
    setNextUp({ name: e.exercise_name, set });
    document.getElementById(`ex-${e.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  // somebody's first training: the first lift is explained while it is done, and the warm-up before it
  const lift = guide && !dark ? ex.find((e) => !e.skipped && !!(e.target.reps_max ?? e.target.reps_min)) : undefined;
  const stageOf = (e: Ex): Stage | null => {
    if (!lift || (one && stepOf.get(e.id) !== step)) return null;
    if (e.id !== lift.id) return one && step < (stepOf.get(lift.id) ?? 0) && steps[step][0].id === e.id ? (isDone(e) ? null : 'warm') : null;
    const n = e.workout_sets.filter((x) => x.completed && x.kind !== 'warmup').length + (setsHere[e.id] ?? 0);
    return isDone(e) ? (one && steps[step].every(isDone) ? 'next' : null) : n === 0 ? 'set' : n === 1 ? 'rest' : null;
  };
  const exercise = (e: Ex, onNext?: (set: number) => void) => {
    const strength = !!(e.target.reps_max ?? e.target.reps_min), stage = stageOf(e);
    const options = w.status === 'completed' ? null : (
      <>
        {!e.workout_sets.some((x) => x.completed) && ticked[e.id] == null && <button onClick={() => setSwapping(e)} className={moreBtn}>{tx('Other exercise')}</button>}
        <button onClick={() => skip(e, true)} className={moreBtn}>{tx('Skip exercise')}</button>
      </>
    );
    return (
      <Row key={e.id} big={dark} mark={mark.get(e.id) ?? ''} e={e} rest={!onNext} plain={!coach} className={off(stepOf.get(e.id) !== step)} onInfo={() => setInfo(e)}>
        {missing.has(e.exercise_name) && !e.skipped && w.status !== 'completed' && (
          <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md border border-volt/60 bg-raised px-4 py-2.5 text-sm print:hidden"><span className="min-w-0 flex-1 basis-40">{tx('The material for this is not at {x}.', { x: place.name })}</span><button type="button" onClick={() => setSwapping(e)} className="btn btn-quiet min-h-10 shrink-0 px-3 text-sm">{tx('Other exercise')}</button></p>
        )}
        {stage && <FirstGuide stage={stage} weight={!isBodyweight(e.exercise_name)} filled={sugg.get(e.id)?.sug?.kg != null} superset={!!onNext} rest={!!e.target.rest_s} onOff={guideOff} />}
        {e.skipped ? null : strength
          ? <SetLogger focus={dark} workoutId={w.id} key={`${e.id}-${loads}`} exId={e.id} name={e.exercise_name} target={e.target} sets={e.workout_sets}
              suggestion={sugg.get(e.id)?.sug ?? null} last={sugg.get(e.id)?.last} onLogged={(all) => logged(e, all)} more={options} onOneRm={saveOneRm}
              onNext={onNext} onRest={(sec) => { setNextUp(null); if (sec) setRest({ end: Date.now() + sec * 1000, total: sec }); }} />
          : <DoneToggle workoutId={w.id} key={`${e.id}-${loads}`} exId={e.id} name={e.exercise_name} target={e.target} sets={e.workout_sets} onLogged={(all) => logged(e, all)} more={options} />}
        {!e.skipped && online && testFor(e.exercise_name) && (
          <TestResultField t={testFor(e.exercise_name)!} workoutId={w.id} athleteId={w.athlete_id} day={isoDay(new Date(w.started_at ?? w.scheduled_at ?? opened))} />
        )}
        {e.skipped && w.status !== 'completed' && (
          <button onClick={() => skip(e, false)} className="mt-3 text-sm text-muted underline underline-offset-4 hover:text-ink print:hidden">{tx('Undo skip')}</button>
        )}
      </Row>
    );
  };

  // the stretches that fit this training; a made workout that lists them in its cool-down already has them
  const stretches = !!w.plan_workout_id || (w.format === 'self' && !ex.some((e) => /^cool/i.test(e.exercise_name) && / · /.test(e.notes ?? '')));
  return (
    <article data-theme={dark ? 'dark' : undefined} className={dark ? 'focus-mode fixed inset-0 z-[60] overflow-y-auto bg-ground px-5 pb-10 pt-[calc(env(safe-area-inset-top)+1rem)] text-ink' : 'max-w-[860px] pb-24'}>
      {dark && <FocusBar step={step} steps={steps.length} onClose={() => setFocus(false)} />}
      <div className="flex items-center justify-between gap-4 print:hidden">
        <Link href={start ? `/app/calendar?w=${mondayKey(start)}` : '/app/calendar'} className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline">{tx('← Calendar')}</Link>
        <span className="flex flex-wrap items-center justify-end gap-2">
          {!w.hidden_content && <button onClick={() => window.print()} className="btn btn-quiet min-h-9 px-3 text-sm">{tx('Print')}</button>}
        </span>
      </div>

      {/* for whoever trains: what is coming. Gone from the second part on, and after the training there is another photo */}
      {!coach && w.status !== 'completed' && (
        <WorkoutStrip w={{ title: w.title, kind: w.kind, format: w.format, goal: pw?.plans?.goal, program: pw?.plans?.title, purpose: w.purpose }} className={`mt-3 aspect-[4/1] rounded-lg ${off(step > 0)}`} eager />
      )}
      <header className={`mt-4 border-l-4 pl-5 ${kindBorder[w.kind]}`}>
        <p className={`text-sm text-muted ${off(step > 0)}`}>
          {tx(kinds.find((k) => k.v === w.kind)?.l ?? '')} · {tx(formatLabel(w.format))} · <span className={w.status === 'completed' ? 'text-turf' : ''}>{tx(STATUS[w.status] ?? w.status)}</span>
        </p>
        <h1 className={one && step > 0 ? 'text-2xl' : 'mt-1 text-[clamp(2rem,6vw,3.75rem)]'}>{exText(w.title)}</h1>
        {w.purpose && (
          <div className="mt-4 rounded-md border border-line bg-surface p-4">
            <p>{tx(coach ? TALK[w.purpose].coach : TALK[w.purpose].athlete)}</p>
            {coach && <Link href={`/app/athletes/assess?athlete=${w.athlete_id}&w=${w.id}&kind=${w.purpose}`} className="btn btn-primary mt-3">{tx(TALK[w.purpose].fill)}</Link>}
          </div>
        )}
        {(w.kind === 'run' || mentionsZones(w.title) || mentionsZones(pw?.notes) || ex.some((e) => mentionsZones(e.notes) || mentionsZones(e.exercise_name))) && (
          <p className="mt-2 text-sm text-muted print:hidden">{tx('How fast is easy, zone 2 or threshold pace?')}<Explain term="zones" /></p>
        )}
        {start && end && (
          <p className={`mt-3 text-lg ${off(step > 0)}`}>
            {start.toLocaleDateString(dateLocale(), { weekday: 'long', day: 'numeric', month: 'long' })} · {t(start)}–{t(end)}
            <span className="text-muted"> · {w.planned_minutes} {tx('min')}</span>
          </p>
        )}
        {(!coach || w.format === 'self') && !w.hidden_content && !w.group_id && <ShortToday w={w} onChange={(n) => { setW(n); setAt(null); setLoads((x) => x + 1); keepWorkout(n, sugg, people); }} className={`mt-4 print:hidden ${off(step > 0)}`} />}
        <PlacePick list={places} setList={setPlaces} missing={missing.size} className={`mt-4 print:hidden ${off(step > 0)}`} />
        {(coach || people.length > 1) && <p className="mt-1 text-muted">{people.join(', ')}</p>}
        {pw?.plans && (
          <p className={`mt-3 text-sm ${off(step > 0)}`}>
            {coach ? <Link href={`/app/programs/edit?id=${pw.plan_id}`} className="font-semibold underline-offset-4 hover:underline">{exText(pw.plans.title)}</Link> : <span className="font-semibold">{exText(pw.plans.title)}</span>}
            <span className="text-muted"> {tx('· Week')}{' '}{pw.week}{pw.plans.duration_weeks ? ` ${tx('of {n}', { n: pw.plans.duration_weeks })}` : ''}{pw.day ? ` · ${tx(DAYS[pw.day - 1])}` : ''}</span>
          </p>
        )}
      </header>

      {w.coach_feedback && (
        <div className="mt-6 rounded-md border-l-4 border-ember bg-surface px-5 py-4">
          <p className="text-sm font-semibold">{coach ? tx('Your message on this workout') : tx('From your coach')}</p>
          <p className="mt-1 whitespace-pre-wrap">{w.coach_feedback}</p>
        </div>
      )}

      {!coach && w.coach_message && (
        <div className="mt-6 rounded-md border-l-4 border-gold bg-surface px-5 py-4">
          <p className="text-sm font-semibold">{tx('From your coach')}</p>
          <p className="mt-1 whitespace-pre-wrap text-lg">{w.coach_message}</p>
        </div>
      )}

      {note.text && (
        <div className={`mt-6 rounded-md bg-raised px-5 py-4 ${off(step > 0)}`}><p>{exText(note.text)}{mentionsZones(note.text) && <Explain term="zones" />}</p></div>
      )}
      <div ref={top} className="scroll-mt-20" />
      {note.cue && (
        <div className="mt-6 border-l-2 border-gold pl-4">
          <p className="text-sm text-muted">{tx('Watch this in every exercise')}</p>
          <p className="mt-0.5 text-lg">{exText(note.cue)}</p>
        </div>
      )}

      {ex.length > 0 && (
        <dl className={`mt-8 flex flex-wrap gap-x-10 gap-y-3 ${one ? 'not-print:hidden' : ''}`}>
          <Stat value={ex.length} label={ex.length === 1 ? tx('exercise') : tx('exercises')} />
          {totalSets > 0 && <Stat value={totalSets} label={tx("sets")} />}
          <Stat value={w.planned_minutes} label={tx("minutes")} />
        </dl>
      )}
      {paged && steps.length > 1 && w.status !== 'completed' && (
        <div className="mt-6 print:hidden">
          <div className="flex items-baseline justify-between gap-4">
            <p className="font-semibold" aria-live="polite">{!one ? tx('All exercises') : last ? tx('Rounding off') : tx('Part {a} of {b}', { a: step + 1, b: steps.length })}</p>
            <span className="flex gap-5">
              {one && !last && <button onClick={() => { setFocus(true); setAt(step); }} className="min-h-10 text-sm font-semibold underline underline-offset-4">{tx('Focus')}</button>}
              <button onClick={() => view(one)} className="min-h-10 text-sm underline underline-offset-4">{one ? tx('Show everything') : tx('One at a time')}</button>
            </span>
          </div>
          {one && (
            <ol className="flex gap-1">
              {steps.map((b, i) => (
                <li key={b[0].id} className="flex-1">
                  <button onClick={() => go(i)} aria-current={i === step ? 'step' : undefined} aria-label={`${b.map((e) => exName(e.exercise_name)).join(' + ')}${b.every(isDone) ? `, ${tx('done')}` : ''}`}
                    className="flex h-6 w-full items-center"><span className={`block w-full rounded-full ${i === step ? 'h-1.5 bg-ink' : `h-1 ${b.every(isDone) ? 'bg-turf' : 'bg-line'}`}`} /></button>
                </li>
              ))}
            </ol>
          )}
        </div>
      )}

      {w.hidden_content ? (
        <p className="mt-10 max-w-[60ch] rounded-md bg-raised px-5 py-6 text-lg">{tx('Your coach has this training ready. Afterwards you see here what you did.')}</p>
      ) : !ex.length ? (
        <p className="mt-10 rounded-md border border-dashed border-line px-5 py-8 text-center text-muted">
          {coach ? tx('This session has no exercises. Plan it from a program to fill it in.') : tx('Your coach has not added exercises to this session yet.')}
        </p>
      ) : <>
      {stretches && <ProgramStretchPart part="before" fold={!coach} className={`mt-6 ${off(step > 0)}`} title={tx(w.title)} names={ex.map((e) => e.exercise_name)} />}
      {secs.map((s) => (
        <section key={s.key} data-focus className={`break-inside-avoid ${one ? 'mt-2 print:mt-10' : 'mt-10'} ${off(!s.items.some((e) => stepOf.get(e.id) === step))}`}>
          <h2 className={`border-b border-line pb-2 text-xl text-muted ${one ? 'not-print:sr-only' : ''}`}>{tx(SECTION[s.key])}</h2>
          <ol>
            {blocks(s.items).map((b) => {
              if (!b.superset) return exercise(b.items[0]);
              return (
                <li key={b.items[0].id} className={`break-inside-avoid border-b border-line py-5 ${off(stepOf.get(b.items[0].id) !== step)}`}>
                  <div className="rounded-lg border border-line bg-surface px-4 pt-4 sm:px-5">
                    <p className="font-semibold">{tx('Superset')}</p>
                    <p className="text-sm text-muted">{tx('One set of each, straight after each other. Rest after the last one.')}</p>
                    <ol className="[&>li:last-child]:border-b-0">
                      {b.items.map((e, i) => {
                        const next = b.items.slice(i + 1).find((x) => !x.skipped);
                        return exercise(e, next && ((set) => goTo(next, set)));
                      })}
                    </ol>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
      {stretches && <ProgramStretchPart part="after" className={`mt-10 ${off(!last)}`} title={tx(w.title)} names={ex.map((e) => e.exercise_name)} />}
      </>}

      {w.status === 'completed' && !coach && (
        <div className="mt-10 aspect-[3/1] overflow-hidden rounded-lg bg-raised print:hidden sm:aspect-[4/1]">
          <Photo name="after-workout" alt={tx('Two athletes laughing after a training, towels around the neck')} position="center 40%" sizes="(min-width: 1024px) 900px, 100vw" />
        </div>
      )}
      {w.status === 'completed' && online && !copy && pending === 0 && ex.some((e) => e.workout_sets.some((x) => x.completed)) && (
        <WorkoutSummary key={`sum-${w.id}-${loads}`} name={w.title} kind={w.kind} id={w.id} athleteId={w.athlete_id} title={tx(w.title)} planWorkoutId={w.plan_workout_id} startedAt={w.started_at}
          exercises={ex} coach={coach} />
      )}
      {justDone && !coach && (
        <FinishScreen key={`fin-${loads}`} name={w.title} kind={w.kind} id={w.id} athleteId={w.athlete_id} title={exText(w.title)} planWorkoutId={w.plan_workout_id} startedAt={w.started_at} exercises={ex}
          onClose={() => { setJustDone(false); setTimeout(() => document.getElementById('after')?.scrollIntoView({ block: 'start' }), 50); }} />
      )}
      <div id="after" className="scroll-mt-20" />
      {w.status === 'completed' && coach && w.format !== 'self' && !w.purpose && <CoachMessage key={`cm-${w.id}-${loads}`} id={w.id} athleteId={w.athlete_id} name={w.athletes?.first_name ?? ''} initial={w.coach_message ?? ''} />}
      {w.status === 'completed' && (
        <SessionFeedback key={`fb-${w.id}-${loads}`} id={w.id} canEdit={!coach} asked
          initial={{ rpe: w.rpe == null ? null : Number(w.rpe), feeling: w.feeling, pain_area: w.pain_area, pain_level: w.pain_level }} />
      )}

      {one && !last && (
        <div data-focus className="mt-6 flex gap-3 print:hidden">
          {step > 0 && <button onClick={() => go(step - 1)} className="btn btn-quiet min-h-14 px-5">{tx('Back')}</button>}
          <button onClick={() => go(step + 1)} className={`btn ${dark && !steps[step].every(isDone) ? 'btn-quiet' : 'btn-primary'} min-h-14 min-w-0 flex-1 justify-start px-5 text-left`}>
            <span className="min-w-0"><span className="block">{coming ? tx('Next') : tx('Round off')}</span>{coming && <span className="block truncate text-sm font-normal opacity-80">{coming.map((e) => exName(e.exercise_name)).join(' + ')}</span>}</span>
          </button>
        </div>
      )}
      {one && last && open.length > 0 && (
        <div className="mt-8 print:hidden">
          <p className="font-semibold">{tx('Not ticked off yet')}</p>
          <p className="text-sm text-muted">{tx('Tap one to go back to it, or finish the workout without it.')}</p>
          <ul className="mt-3 divide-y divide-line border-y border-line">
            {open.map((e) => <li key={e.id}><button onClick={() => go(stepOf.get(e.id) ?? 0)} className="min-h-12 w-full py-2 text-left underline-offset-4 hover:underline">{exName(e.exercise_name)}</button></li>)}
          </ul>
        </div>
      )}
      {!w.hidden_content && <div className={off(!last)}>
      {online && !copy && <TechniqueVideos workoutId={w.id} athleteId={w.athlete_id} coach={coach} exercises={[...new Set(ex.filter((e) => !e.skipped).map((e) => e.exercise_name))]} />}

      <Notes key={`${w.id}-${loads}`} id={w.id} initial={w.notes} />

      </div>}

      {(pending > 0 || !online || copy) && (
        <p role="status" data-focus className="sticky top-2 z-20 mt-6 rounded-md border border-line bg-surface px-4 py-3 text-sm shadow-sm print:hidden">
          {!online || copy ? <><span className="font-semibold">{tx('No connection.')}</span> {tx('This workout is saved on your phone.')}{' '}</> : <span className="font-semibold">{tx('Sending…')}{' '}</span>}
          {pending > 0 ? <>{pending === 1 ? tx('1 change waits on this phone and is sent as soon as you are online.') : tx('{n} changes wait on this phone and are sent as soon as you are online.', { n: pending })}{' '}</> : null}
          {tx('Keep training: nothing is lost.')}
        </p>
      )}

      {ex.length > 0 && (
        <div className={`mt-10 flex flex-wrap items-center gap-4 print:hidden ${off(!last)}`}>
          {one && <button onClick={() => go(step - 1)} className="btn btn-quiet">{tx('Back')}</button>}
          {w.status === 'completed'
            ? <p className="text-turf">{tx('Workout finished.')}{pending > 0 ? tx(' It is sent to the app as soon as you have a connection.') : ` ${tx(coach ? 'The weights for next time are worked out from what was logged.' : 'The weights for next time are worked out from what you logged and how hard it felt.')}`}</p>
            : <button onClick={finish} disabled={finishing} className="btn btn-primary"><TextMorph>{finishing ? tx('Saving…') : tx('Finish workout')}</TextMorph></button>}
        </div>
      )}
      {info && (
        <ExerciseInfo place={place} name={info.exercise_name} onClose={() => setInfo(null)}
          canSwap={w.status !== 'completed' && !info.workout_sets.some((x) => x.completed)} onSwap={(to, id) => swapExercise(info, to, id)} />
      )}
      {swapping && (
        <ExerciseInfo place={place} name={swapping.exercise_name} swapOnly canSwap onClose={() => setSwapping(null)} onSwap={(to, id) => swapExercise(swapping, to, id)} />
      )}
      {nextUp && !rest && (
        <div role="status" data-focus className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 px-4 py-3 backdrop-blur max-md:bottom-[calc(4rem+1px+env(safe-area-inset-bottom))] print:hidden">
          <div className="mx-auto flex max-w-[860px] items-center justify-between gap-4">
            <p className="min-w-0"><span className="block text-xs text-muted">{tx('Now, without rest')}</span><span className="block truncate font-semibold">{exName(nextUp.name)} · {tx('set {n}', { n: nextUp.set })}</span></p>
            <button onClick={() => setNextUp(null)} className="btn btn-quiet min-h-10 px-3 text-sm">{tx('Close')}</button>
          </div>
        </div>
      )}
      {rest && <RestTimer key={rest.end} big={dark} name={w.title} end={rest.end} total={rest.total} onDone={() => setRest(null)} onAdd={(s) => setRest({ end: rest.end + s * 1000, total: rest.total + s })} />}
    </article>
  );
}

function Row({ mark, e, big = false, rest = true, plain = false, className = '', onInfo, children }: { mark: string; e: Ex; big?: boolean; rest?: boolean; plain?: boolean; className?: string; onInfo: () => void; children?: React.ReactNode }) {
  const tx = useT();
  // for the client no RPE or tempo figures, but the same in words
  const figs = prescription(e.target).filter((f) => (rest || f.label !== 'rest') && !(plain && (f.label === 'effort' || f.label === 'tempo')));
  const words = (x: { k: string; v?: Record<string, string | number> }[]) => x.map((y) => tx(y.k, y.v)).join(', ');
  const { rpe, tempo } = e.target;
  if (big) return (
    <li id={`ex-${e.id}`} className={`py-6 ${className}`}>
      <h3 className="font-display text-[clamp(38px,10vw,56px)] font-normal leading-[1.05]"><button onClick={onInfo} aria-haspopup="dialog" className="text-left">{exName(e.exercise_name)}<span className="sr-only">{tx(': how to, and similar exercises')}</span></button></h3>
      {figs.length > 0 && <p className="mt-3 flex flex-wrap items-baseline gap-x-5 gap-y-1">{figs.map((f, i) => <span key={f.label}><span className={`figure ${i ? 'text-xl' : 'text-3xl text-gold'}`}>{f.value}</span> <span className="text-sm text-muted">{tx(f.label)}</span></span>)}</p>}
      {e.notes && <p className="mt-3 text-muted">{exText(e.notes)}</p>}
      {e.skipped ? <p className="mt-3 text-muted">{tx('Skipped')}</p> : children}
      <button onClick={onInfo} aria-haspopup="dialog" className="mt-4 min-h-11 text-sm underline underline-offset-4">{tx('How do I do this?')}</button>
    </li>
  );
  return (
    <li id={`ex-${e.id}`} className={`grid grid-cols-[2.5rem_1fr] gap-x-3 border-b border-line py-5 break-inside-avoid sm:grid-cols-[3rem_1fr_auto] sm:gap-x-5 ${className}`}>
      <span className="figure pt-0.5 text-3xl text-muted" aria-hidden>{mark}</span>
      <div className="min-w-0">
        <h3 className={`font-sans text-lg leading-snug font-semibold tracking-normal ${e.skipped ? 'text-muted line-through' : ''}`}>
          <button onClick={onInfo} className="text-left underline decoration-line decoration-1 underline-offset-4 hover:decoration-ink print:no-underline" aria-haspopup="dialog">
            {exName(e.exercise_name)}<span className="sr-only">{tx(': how to, and similar exercises')}</span>
          </button>
        </h3>
        {e.skipped && <p className="mt-1 text-sm text-muted">{tx('Skipped')}</p>}
        {e.notes && <p className="mt-1 max-w-[60ch] text-sm text-muted">{exText(e.notes)}{mentionsZones(e.notes) && <Explain term="zones" />}</p>}
        {!e.skipped && <button onClick={onInfo} aria-haspopup="dialog" className="mt-2 inline-flex min-h-9 items-center rounded-md border border-line px-3 text-sm font-semibold hover:border-ink print:hidden">{tx('How do I do this?')}</button>}
      </div>
      {figs.length > 0 && (
        <dl className="col-start-2 mt-3 flex flex-wrap gap-x-6 gap-y-2 sm:col-start-3 sm:mt-0 sm:justify-end sm:text-right">
          {figs.map((f, i) => (
            <div key={tx(f.label)}>
              <dt className="sr-only">{tx(f.label)}</dt>
              <dd className={`figure whitespace-nowrap ${i === 0 ? 'text-3xl text-ember' : 'text-2xl'}`}>{f.value}</dd>
              <dd className="mt-1 text-xs text-muted"><span aria-hidden>{tx(f.label)}</span>{f.label === 'effort' && <Explain term="rpe" />}{f.label === 'tempo' && <Explain term="tempo" />}</dd>
            </div>
          ))}
        </dl>
      )}
      {plain && !e.skipped && (rpe || tempo) ? (
        <div className="col-start-2 mt-3 space-y-0.5 text-sm">
          {rpe ? <p><span className="text-muted">{tx('Effort:')}</span> {words(effortSay(rpe, !!(e.target.reps_max ?? e.target.reps_min)))}<Explain term="rpe" /></p> : null}
          {tempo ? <p><span className="text-muted">{tx('Tempo:')}</span> {words(tempoSay(tempo))}<Explain term="tempo" /></p> : null}
        </div>
      ) : null}
      {/* the target comes first, then what to fill in */}
      <div className="col-start-2 min-w-0">{children}</div>
    </li>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex items-baseline gap-2">
      <dt className="sr-only">{tr(label)}</dt>
      <dd className="figure text-4xl"><Odometer>{value}</Odometer></dd>
      <dd aria-hidden className="text-sm text-muted">{tr(label)}</dd>
    </div>
  );
}

const mondayKey = (d: Date) => {
  const m = new Date(d); m.setDate(m.getDate() - ((m.getDay() + 6) % 7));
  return `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}-${String(m.getDate()).padStart(2, '0')}`;
};


/** Workout notes for athlete and coach, saved when the field is left. */
function Notes({ id, initial }: { id: string; initial: string }) {
  const tx = useT(), alone = useAlone();
  const [text, setText] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [state, setState] = useState('');
  async function save() {
    if (text === saved) return;
    setState(tx('Saving…'));
    const res = await savePatch('workouts', id, { notes: text.slice(0, 2000) });
    if (res !== 'saved' && res !== 'waiting') return setState(tx('Not saved. Try again.'));
    setSaved(text); setState(res === 'waiting' ? tx('Saved on this phone') : tx('Saved'));
  }
  return (
    <label className="mt-10 block print:hidden">
      <span className="mb-2 flex justify-between text-sm font-semibold">{tx('Notes')}{' '}<span className="font-normal text-muted" aria-live="polite">{tx(state)}</span></span>
      <textarea value={text} onChange={(e) => { setText(e.target.value); setState(''); }} onBlur={save} rows={3} maxLength={2000}
        placeholder={alone ? tx('How did it go? Anything to remember for next time?') : tx('How did it go? Anything your coach should know?')} className="field min-h-24 py-3" />
    </label>
  );
}

/** The line at the top of the focus screen: how far you are, and the way out (also with Escape). */
function FocusBar({ step, steps, onClose }: { step: number; steps: number; onClose: () => void }) {
  const tx = useT();
  useEffect(() => {
    let release: (() => void) | null = null, dead = false;
    keepAwake().then((r) => { if (dead) r(); else release = r; });
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('dialog[open]')) onClose(); };
    window.addEventListener('keydown', key);
    const was = document.documentElement.style.overflow; document.documentElement.style.overflow = 'hidden';
    return () => { dead = true; release?.(); window.removeEventListener('keydown', key); document.documentElement.style.overflow = was; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- for as long as the screen is open
  }, []);
  return (
    <div data-focus className="flex items-center gap-4">
      <span className="flex flex-1 gap-1" aria-hidden="true">{Array.from({ length: steps }, (_, i) => <span key={i} className={`h-1 flex-1 rounded-full ${i < step ? 'bg-gold/60' : i === step ? 'bg-gold' : 'bg-line'}`} />)}</span>
      <button onClick={onClose} className="min-h-11 text-sm underline underline-offset-4">{tx('Close focus')}</button>
    </div>
  );
}

/** Counts the rest down after a set, at the bottom of the screen; vibrates at zero where the phone allows. */
function RestTimer({ end, total, big = false, name, onDone, onAdd }: { end: number; total: number; big?: boolean; name: string; onDone: () => void; onAdd: (s: number) => void }) {
  const tx = useT();
  const [now, setNow] = useState(() => Date.now());
  const left = Math.max(0, Math.ceil((end - now) / 1000));
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 250);
    let release: (() => void) | null = null, dead = false;
    keepAwake().then((r) => { if (dead) r(); else release = r; });
    return () => { dead = true; clearInterval(t); release?.(); };
  }, []);
  useEffect(() => {   // the phone app: a notification at the end of the rest, also with the screen off
    let cancel: (() => void) | null = null, dead = false;
    restAlarm(end, total, exText(name)).then((c) => { if (dead) c(); else cancel = c; });
    return () => { dead = true; cancel?.(); };
  }, [end, total, name]);
  useEffect(() => {
    if (left > 0) return;
    try { navigator.vibrate?.([200, 100, 200]); } catch {}
    const t = setTimeout(onDone, 1500);
    return () => clearTimeout(t);
  }, [left, onDone]);
  const R = 130, round = 2 * Math.PI * R;
  if (big) return (
    <div role="timer" data-focus className="fixed inset-0 z-40 grid place-items-center bg-ground px-6 text-center">
      <div className="w-full max-w-[420px]">
        <p className="text-lg text-muted">{tx('Rest')}</p>
        <div className="relative mx-auto mt-4 aspect-square w-[min(78vw,320px)]">
          <svg viewBox="0 0 280 280" className="size-full -rotate-90" aria-hidden="true"><circle cx="140" cy="140" r={R} fill="none" stroke="var(--line)" strokeWidth="6" />
            <circle cx="140" cy="140" r={R} fill="none" stroke="var(--gold)" strokeWidth="6" strokeLinecap="round" strokeDasharray={round} strokeDashoffset={round * (1 - left / Math.max(1, total))} className="transition-[stroke-dashoffset] duration-300 ease-linear" /></svg>
          <p className="figure absolute inset-0 grid place-items-center text-[clamp(64px,20vw,88px)]"><Odometer still>{left > 0 ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : tx('Go')}</Odometer></p>
        </div>
        <div className="mt-8 grid grid-cols-2 gap-3"><button onClick={() => onAdd(15)} className="btn btn-quiet min-h-14">+15 s</button><button onClick={onDone} className="btn btn-primary min-h-14">{tx('Skip rest')}</button></div>
      </div>
    </div>
  );
  return (
    <div role="timer" aria-live="polite" className="fixed inset-x-0 bottom-0 z-30 border-t max-md:bottom-[calc(4rem+1px+env(safe-area-inset-bottom))] border-line bg-surface/95 px-4 py-3 backdrop-blur print:hidden">
      <div className="mx-auto flex max-w-[860px] items-center gap-4">
        <p className="figure w-20 text-3xl tabular-nums"><Odometer still>{left > 0 ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : tx('Go')}</Odometer></p>
        <div className="h-1.5 flex-1 rounded-full bg-raised" aria-hidden="true">
          <div className="h-full rounded-full bg-ember transition-[width] duration-200" style={{ width: `${(1 - left / total) * 100}%` }} />
        </div>
        <button onClick={() => onAdd(15)} className="btn btn-quiet min-h-10 px-3 text-sm">+15 s</button>
        <button onClick={onDone} className="btn btn-quiet min-h-10 px-3 text-sm">{tx('Skip rest')}</button>
      </div>
    </div>
  );
}

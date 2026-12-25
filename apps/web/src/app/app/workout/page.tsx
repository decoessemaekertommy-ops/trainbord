'use client';
import { exName, exText } from '@/lib/i18n/exercises';
import { t as tr, dateLocale, useT } from '@/lib/i18n';
import { Photo } from '@/components/photo';
import { ProgramStretchPart } from '@/components/program-stretch';
import { Explain, mentionsZones } from '@/components/explain';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { prescription, sections } from '@trainbord/core/workout';
import { formatLabel, kindBorder, kinds } from '@/lib/data';
import { useRole } from '@/lib/role';
import { blocks } from '@trainbord/core/lifting';
import { TALK } from '@/lib/talks';
import { supabase } from '@/lib/supabase';
import { SessionFeedback } from '@/components/session-feedback';
import { TestResultField } from '@/components/test-results';
import { TechniqueVideos } from '@/components/technique-videos';
import { ExerciseInfo } from '@/components/exercise-info';
import { WorkoutSummary } from '@/components/workout-summary';
import { keepAwake, restAlarm } from '@/lib/rest-alarm';
import { isOffline, savePatch, usePendingSets } from '@/lib/offline-sets';
import { type Ex, type Help, type W, keepWorkout, loadWorkout, storedWorkout, suggestions } from '@/lib/workout-load';
import { useOnline } from '@/lib/online';
import { testFor } from '@trainbord/core/tests';
import { isoDay } from '@/lib/data';
import { DoneToggle, SetLogger } from './logger';

// One session, readable at a glance: what, when, for whom, from which program, and per exercise the
// target as big figures. Opened from the calendar by coach and athlete; prints cleanly for the gym floor.

/** local time as 2026-12-01T18:05, for notes */
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const SECTION = { warmup: 'Warm-up', main: 'Main part', cooldown: 'Cool-down' } as const;
const STATUS: Record<string, string> = { planned: 'Planned', in_progress: 'In progress', completed: 'Done', skipped: 'Skipped' };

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
  const [justDone, setJustDone] = useState(false);
  const [loads, setLoads] = useState(0);
  const [info, setInfo] = useState<Ex | null>(null);   // the exercise whose explanation is open
  const [swapping, setSwapping] = useState<Ex | null>(null);   // choosing another exercise for this one
  const pending = usePendingSets();   // sets saved on this phone, waiting for a connection   // set rows start over each time fresh data (and weights) arrive
  const [error, setError] = useState('');

  const online = useOnline();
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
  async function finish() {
    if (!w) return;
    setFinishing(true);
    const now = new Date();
    const start = w.started_at ?? new Date(now.getTime() - w.planned_minutes * 60e3).toISOString();
    // the sets logged without signal are sent first: the workout only counts as done once they are in
    const res = await savePatch('workouts', w.id, { status: 'completed', started_at: start, ended_at: now.toISOString() });
    setFinishing(false);
    if (res !== 'saved' && res !== 'waiting') return setError(tx('The workout could not be finished. Try again.'));
    const next = { ...w, status: 'completed', started_at: start };
    setW(next);
    setJustDone(true);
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

  /** In a superset: on to the next exercise, the same set, without a rest. */
  function goTo(e: Ex, set: number) {
    setNextUp({ name: e.exercise_name, set });
    document.getElementById(`ex-${e.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  const exercise = (e: Ex, onNext?: (set: number) => void) => {
    const strength = !!(e.target.reps_max ?? e.target.reps_min);
    return (
      <Row key={e.id} mark={mark.get(e.id) ?? ''} e={e} rest={!onNext} onInfo={() => setInfo(e)}>
        {e.skipped ? null : strength
          ? <SetLogger workoutId={w.id} key={`${e.id}-${loads}`} exId={e.id} name={e.exercise_name} target={e.target} sets={e.workout_sets}
              suggestion={sugg.get(e.id)?.sug ?? null} last={sugg.get(e.id)?.last} onLogged={started} onOneRm={saveOneRm}
              onNext={onNext} onRest={(sec) => { setNextUp(null); if (sec) setRest({ end: Date.now() + sec * 1000, total: sec }); }} />
          : <DoneToggle workoutId={w.id} key={`${e.id}-${loads}`} exId={e.id} name={e.exercise_name} target={e.target} sets={e.workout_sets} onLogged={started} />}
        {!e.skipped && online && testFor(e.exercise_name) && (
          <TestResultField t={testFor(e.exercise_name)!} workoutId={w.id} athleteId={w.athlete_id} day={isoDay(new Date(w.started_at ?? w.scheduled_at ?? opened))} />
        )}
        {w.status !== 'completed' && (
          <span className="mt-3 flex flex-wrap gap-x-6 gap-y-2 print:hidden">
            {!e.skipped && !e.workout_sets.some((x) => x.completed) && (
              <button onClick={() => setSwapping(e)} className="text-sm text-muted underline underline-offset-4 hover:text-ink">{tx('Other exercise')}</button>
            )}
            <button onClick={() => skip(e, !e.skipped)} className="text-sm text-muted underline underline-offset-4 hover:text-ink">
              {e.skipped ? tx('Undo skip') : tx('Skip exercise')}
            </button>
          </span>
        )}
      </Row>
    );
  };

  return (
    <article className="max-w-[860px] pb-24">
      <div className="flex items-center justify-between gap-4 print:hidden">
        <Link href={start ? `/app/calendar?w=${mondayKey(start)}` : '/app/calendar'} className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline">{tx('← Calendar')}</Link>
        <span className="flex flex-wrap items-center justify-end gap-2">
          <button onClick={() => window.print()} className="btn btn-quiet min-h-9 px-3 text-sm">{tx('Print')}</button>
        </span>
      </div>

      <header className={`mt-6 border-l-4 pl-5 ${kindBorder[w.kind]}`}>
        <p className="text-sm text-muted">
          {tx(kinds.find((k) => k.v === w.kind)?.l ?? '')} · {tx(formatLabel(w.format))} · <span className={w.status === 'completed' ? 'text-turf' : ''}>{tx(STATUS[w.status] ?? w.status)}</span>
        </p>
        <h1 className="mt-2 text-[clamp(2.25rem,6vw,3.75rem)]">{exText(w.title)}</h1>
        {w.purpose && (
          <div className="mt-4 rounded-md border border-line bg-surface p-4">
            <p>{tx(coach ? TALK[w.purpose].coach : TALK[w.purpose].athlete)}</p>
            {coach && <Link href={`/app/athletes/assess?athlete=${w.athlete_id}&w=${w.id}&kind=${w.purpose}`} className="btn btn-primary mt-3">{tx(TALK[w.purpose].fill)}</Link>}
          </div>
        )}
        {(w.kind === 'run' || mentionsZones(w.title) || mentionsZones(pw?.notes) || ex.some((e) => mentionsZones(e.notes) || mentionsZones(e.exercise_name))) && (
          <p className="mt-2 text-sm text-muted print:hidden">{tx('How fast is rustig, zone 2 or drempeltempo?')}<Explain term="zones" /></p>
        )}
        {start && end && (
          <p className="mt-3 text-lg">
            {start.toLocaleDateString(dateLocale(), { weekday: 'long', day: 'numeric', month: 'long' })} · {t(start)}–{t(end)}
            <span className="text-muted"> · {w.planned_minutes} {tx('min')}</span>
          </p>
        )}
        <p className="mt-1 text-muted">{people.join(', ')}</p>
        {pw?.plans && (
          <p className="mt-3 text-sm">
            {coach ? <Link href={`/app/programs/edit?id=${pw.plan_id}`} className="font-semibold underline-offset-4 hover:underline">{tx(pw.plans.title)}</Link> : <span className="font-semibold">{tx(pw.plans.title)}</span>}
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

      {pw?.notes && (
        <div className="mt-6 space-y-2 rounded-md bg-raised px-5 py-4">
          {pw?.notes && <p>{exText(pw.notes)}{mentionsZones(pw.notes) && <Explain term="zones" />}</p>}
        </div>
      )}

      {ex.length > 0 && (
        <dl className="mt-8 flex flex-wrap gap-x-10 gap-y-3">
          <Stat value={ex.length} label={ex.length === 1 ? tx('exercise') : tx('exercises')} />
          {totalSets > 0 && <Stat value={totalSets} label={tx("sets")} />}
          <Stat value={w.planned_minutes} label={tx("minutes")} />
        </dl>
      )}

      {!ex.length ? (
        <p className="mt-10 rounded-md border border-dashed border-line px-5 py-8 text-center text-muted">
          {coach ? tx('This session has no exercises. Plan it from a program to fill it in.') : tx('Your coach has not added exercises to this session yet.')}
        </p>
      ) : <>
      {w.plan_workout_id && <ProgramStretchPart part="before" className="mt-10" title={tx(w.title)} names={ex.map((e) => e.exercise_name)} />}
      {sections(ex).map((s) => (
        <section key={s.key} className="mt-10 break-inside-avoid">
          <h2 className="border-b border-line pb-2 text-xl text-muted">{tx(SECTION[s.key])}</h2>
          <ol>
            {blocks(s.items).map((b) => {
              if (!b.superset) return exercise(b.items[0]);
              return (
                <li key={b.items[0].id} className="break-inside-avoid border-b border-line py-5">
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
      {w.plan_workout_id && <ProgramStretchPart part="after" className="mt-10" title={tx(w.title)} names={ex.map((e) => e.exercise_name)} />}
      </>}

      {w.status === 'completed' && !coach && (
        <div className="mt-10 aspect-[3/1] overflow-hidden rounded-lg bg-raised print:hidden sm:aspect-[4/1]">
          <Photo name="after-workout" alt={tx('Two athletes laughing after a training, towels around the neck')} position="center 40%" sizes="(min-width: 1024px) 900px, 100vw" />
        </div>
      )}
      {w.status === 'completed' && online && !copy && pending === 0 && ex.some((e) => e.workout_sets.some((x) => x.completed)) && (
        <WorkoutSummary key={`sum-${w.id}-${loads}`} id={w.id} athleteId={w.athlete_id} title={tx(w.title)} planWorkoutId={w.plan_workout_id} startedAt={w.started_at}
          exercises={ex} coach={coach} show={justDone} />
      )}
      {w.status === 'completed' && (
        <SessionFeedback key={`fb-${w.id}-${loads}`} id={w.id} canEdit={!coach} asked
          initial={{ rpe: w.rpe == null ? null : Number(w.rpe), feeling: w.feeling, pain_area: w.pain_area, pain_level: w.pain_level }} />
      )}

      {online && !copy && <TechniqueVideos workoutId={w.id} athleteId={w.athlete_id} coach={coach} exercises={[...new Set(ex.filter((e) => !e.skipped).map((e) => e.exercise_name))]} />}

      <Notes key={`${w.id}-${loads}`} id={w.id} initial={w.notes} />

      {(pending > 0 || !online || copy) && (
        <p role="status" className="sticky top-2 z-20 mt-6 rounded-md border border-line bg-surface px-4 py-3 text-sm shadow-sm print:hidden">
          {!online || copy ? <><span className="font-semibold">{tx('No connection.')}</span> {tx('This workout is saved on your phone.')}{' '}</> : <span className="font-semibold">{tx('Sending…')}{' '}</span>}
          {pending > 0 ? <>{pending === 1 ? tx('1 change waits on this phone and is sent as soon as you are online.') : tx('{n} changes wait on this phone and are sent as soon as you are online.', { n: pending })}{' '}</> : null}
          {tx('Keep training: nothing is lost.')}
        </p>
      )}

      {ex.length > 0 && (
        <div className="mt-10 flex flex-wrap items-center gap-4 print:hidden">
          {w.status === 'completed'
            ? <p className="text-turf">{tx('Workout finished.')}{pending > 0 ? tx(' It is sent to the app as soon as you have a connection.') : ` ${tx(coach ? 'The weights for next time are worked out from what was logged.' : 'The weights for next time are worked out from what you logged and how hard it felt.')}`}</p>
            : <button onClick={finish} disabled={finishing} className="btn btn-primary">{finishing ? tx('Saving…') : tx('Finish workout')}</button>}
        </div>
      )}
      {info && (
        <ExerciseInfo name={info.exercise_name} onClose={() => setInfo(null)}
          canSwap={w.status !== 'completed' && !info.workout_sets.some((x) => x.completed)} onSwap={(to, id) => swapExercise(info, to, id)} />
      )}
      {swapping && (
        <ExerciseInfo name={swapping.exercise_name} swapOnly canSwap onClose={() => setSwapping(null)} onSwap={(to, id) => swapExercise(swapping, to, id)} />
      )}
      {nextUp && !rest && (
        <div role="status" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 px-4 py-3 backdrop-blur max-md:bottom-[calc(4rem+1px+env(safe-area-inset-bottom))] print:hidden">
          <div className="mx-auto flex max-w-[860px] items-center justify-between gap-4">
            <p className="min-w-0"><span className="block text-xs text-muted">{tx('Now, without rest')}</span><span className="block truncate font-semibold">{exName(nextUp.name)} · {tx('set {n}', { n: nextUp.set })}</span></p>
            <button onClick={() => setNextUp(null)} className="btn btn-quiet min-h-10 px-3 text-sm">{tx('Close')}</button>
          </div>
        </div>
      )}
      {rest && <RestTimer key={rest.end} end={rest.end} total={rest.total} onDone={() => setRest(null)} onAdd={(s) => setRest({ end: rest.end + s * 1000, total: rest.total + s })} />}
    </article>
  );
}

function Row({ mark, e, rest = true, onInfo, children }: { mark: string; e: Ex; rest?: boolean; onInfo: () => void; children?: React.ReactNode }) {
  const tx = useT();
  const figs = prescription(e.target).filter((f) => rest || f.label !== 'rest');
  return (
    <li id={`ex-${e.id}`} className="grid grid-cols-[2.5rem_1fr] gap-x-3 border-b border-line py-5 break-inside-avoid sm:grid-cols-[3rem_1fr_auto] sm:gap-x-5">
      <span className="figure pt-0.5 text-3xl text-muted" aria-hidden>{mark}</span>
      <div className="min-w-0">
        <h3 className={`font-sans text-lg leading-snug font-semibold tracking-normal ${e.skipped ? 'text-muted line-through' : ''}`}>
          <button onClick={onInfo} className="text-left underline decoration-line decoration-1 underline-offset-4 hover:decoration-ink print:no-underline" aria-haspopup="dialog">
            {exName(e.exercise_name)}<span className="sr-only">{tx(': how to, and similar exercises')}</span>
          </button>
        </h3>
        {e.skipped && <p className="mt-1 text-sm text-muted">{tx('Skipped')}</p>}
        {e.notes && <p className="mt-1 max-w-[60ch] text-sm text-muted">{exText(e.notes)}{mentionsZones(e.notes) && <Explain term="zones" />}</p>}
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
      {/* the target comes first, then what to fill in */}
      <div className="col-start-2 min-w-0">{children}</div>
    </li>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex items-baseline gap-2">
      <dt className="sr-only">{tr(label)}</dt>
      <dd className="figure text-4xl">{value}</dd>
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
  const tx = useT();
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
        placeholder={tx('How did it go? Anything your coach should know?')} className="field min-h-24 py-3" />
    </label>
  );
}

/** Counts the rest down after a set, at the bottom of the screen; vibrates at zero where the phone allows. */
function RestTimer({ end, total, onDone, onAdd }: { end: number; total: number; onDone: () => void; onAdd: (s: number) => void }) {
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
    restAlarm(end).then((c) => { if (dead) c(); else cancel = c; });
    return () => { dead = true; cancel?.(); };
  }, [end]);
  useEffect(() => {
    if (left > 0) return;
    try { navigator.vibrate?.([200, 100, 200]); } catch {}
    const t = setTimeout(onDone, 1500);
    return () => clearTimeout(t);
  }, [left, onDone]);
  return (
    <div role="timer" aria-live="polite" className="fixed inset-x-0 bottom-0 z-30 border-t max-md:bottom-[calc(4rem+1px+env(safe-area-inset-bottom))] border-line bg-surface/95 px-4 py-3 backdrop-blur print:hidden">
      <div className="mx-auto flex max-w-[860px] items-center gap-4">
        <p className="figure w-20 text-3xl tabular-nums">{left > 0 ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : tx('Go')}</p>
        <div className="h-1.5 flex-1 rounded-full bg-raised" aria-hidden="true">
          <div className="h-full rounded-full bg-ember transition-[width] duration-200" style={{ width: `${(1 - left / total) * 100}%` }} />
        </div>
        <button onClick={() => onAdd(15)} className="btn btn-quiet min-h-10 px-3 text-sm">+15 s</button>
        <button onClick={onDone} className="btn btn-quiet min-h-10 px-3 text-sm">{tx('Skip rest')}</button>
      </div>
    </div>
  );
}

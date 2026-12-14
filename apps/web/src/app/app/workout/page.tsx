'use client';
import { Photo } from '@/components/photo';
import { ProgramStretchPart } from '@/components/program-stretch';
import { Explain, mentionsZones } from '@/components/explain';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { exerciseKey, sameExercise } from '@trainbord/core/exercise-key';
import { type LastTime, type Suggestion, describeLast, suggestLoad } from '@trainbord/core/progression';
import { type Target, prescription, sections } from '@trainbord/core/workout';
import { type Kind, formatLabel, fullName, kindBorder, kinds } from '@/lib/data';
import { useRole } from '@/lib/role';
import { TALK } from '@/lib/talks';
import { supabase } from '@/lib/supabase';
import { SessionFeedback } from '@/components/session-feedback';
import { TestResultField } from '@/components/test-results';
import { TechniqueVideos } from '@/components/technique-videos';
import { ExerciseInfo } from '@/components/exercise-info';
import { WorkoutSummary } from '@/components/workout-summary';
import { keepAwake, restAlarm } from '@/lib/rest-alarm';
import { flush, isOffline, usePendingSets } from '@/lib/offline-sets';
import { testFor } from '@trainbord/core/tests';
import { isoDay } from '@/lib/data';
import { DoneToggle, type LoggedSet, SetLogger } from './logger';

// One session, readable at a glance: what, when, for whom, from which program, and per exercise the
// target as big figures. Opened from the calendar by coach and athlete; prints cleanly for the gym floor.

type Ex = { id: string; position: number; exercise_name: string; exercise_id?: string | null; notes: string; skipped: boolean; target: Target; workout_sets: LoggedSet[] };
type Help = { sug: Suggestion | null; last: string };
type Person = { first_name: string; last_name: string };
type W = {
  id: string; athlete_id: string; plan_workout_id: string | null; purpose: 'intake' | 'review' | 'nutrition' | null; title: string; kind: Kind; format: string; status: string; scheduled_at: string | null; started_at: string | null; planned_minutes: number;
  group_id: string | null; notes: string; coach_feedback: string; athletes: Person | null; workout_exercises: Ex[];
  rpe: number | null; feeling: number | null; pain_area: string; pain_level: number | null;
  plan_workouts: { plan_id: string; week: number; day: number | null; title: string; notes: string; plans: { title: string; duration_weeks: number | null } | null } | null;
};

/** local time as 2026-12-01T18:05, for notes */
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const SECTION = { warmup: 'Warm-up', main: 'Main part', cooldown: 'Cool-down' } as const;
const STATUS: Record<string, string> = { planned: 'Planned', in_progress: 'In progress', completed: 'Done', skipped: 'Skipped' };

export default function Page() {
  return <Suspense fallback={<p className="text-muted">Loading workout…</p>}><Workout /></Suspense>;
}

function Workout() {
  const id = useSearchParams().get('id') ?? '';
  const coach = useRole() === 'coach';
  const [w, setW] = useState<W | null>(null);
  const [people, setPeople] = useState<string[]>([]);
  const [sugg, setSugg] = useState<Map<string, Help>>(new Map());
  const [rest, setRest] = useState<{ end: number; total: number } | null>(null);
  const [v, setV] = useState(0);   // bumped after a 1RM is saved: reload and recompute the weights
  const [finishing, setFinishing] = useState(false);
  const [loads, setLoads] = useState(0);
  const [info, setInfo] = useState<Ex | null>(null);   // the exercise whose explanation is open
  const [swapping, setSwapping] = useState<Ex | null>(null);   // choosing another exercise for this one
  const pending = usePendingSets();   // sets saved on this phone, waiting for a connection   // set rows start over each time fresh data (and weights) arrive
  const [error, setError] = useState('');

  useEffect(() => {
    let live = true;
    (async () => {
      const { data, error } = await supabase.from('workouts')
        .select('id, athlete_id, plan_workout_id, purpose, title, kind, format, status, scheduled_at, started_at, planned_minutes, group_id, notes, coach_feedback, rpe, feeling, pain_area, pain_level, athletes(first_name, last_name), '
          + 'workout_exercises(id, position, exercise_name, exercise_id, notes, skipped, target, workout_sets(id, position, kind, reps, load_kg, duration_s, distance_m, completed)), '
          + 'plan_workouts(plan_id, week, day, title, notes, plans(title, duration_weeks))')
        .eq('id', id).maybeSingle();
      if (!live) return;
      if (error || !data) return setError('This workout could not be found. It may have been deleted.');
      const wo = data as unknown as W;
      const sug = await suggestions(wo);
      if (!live) return;
      setSugg(sug);
      setW(wo);
      setLoads((n) => n + 1);
      if (wo.group_id) {
        const { data: all } = await supabase.from('workouts').select('athletes(first_name, last_name)').eq('group_id', wo.group_id);
        if (live) setPeople(((all ?? []) as unknown as { athletes: Person | null }[]).map((x) => fullName(x.athletes)).sort());
      } else setPeople([fullName(wo.athletes)]);
    })();
    return () => { live = false; };
  }, [id, v]);

  // first logged set starts the workout; finishing it records PRs and feeds next time's weights
  async function started() {
    if (!w || w.status !== 'planned') return;
    const at = new Date().toISOString();
    const { error } = await supabase.from('workouts').update({ status: 'in_progress', started_at: at }).eq('id', w.id);
    if (!error) setW({ ...w, status: 'in_progress', started_at: at });
  }
  async function finish() {
    if (!w) return;
    setFinishing(true);
    await flush();   // the sets first: what was logged without signal must be in before the workout counts as done
    if (typeof localStorage !== 'undefined' && localStorage.getItem('tb-pending-sets') && localStorage.getItem('tb-pending-sets') !== '{}') {
      setFinishing(false);
      return setError('Some sets are still on your phone. Finish the workout when you have a connection again: nothing is lost.');
    }
    const now = new Date();
    const start = w.started_at ?? new Date(now.getTime() - w.planned_minutes * 60e3).toISOString();
    const { error } = await supabase.from('workouts').update({ status: 'completed', started_at: start, ended_at: now.toISOString() }).eq('id', w.id);
    setFinishing(false);
    if (error) return setError(isOffline(error) ? 'No connection. Your sets are safe; finish the workout when you are online again.' : 'The workout could not be finished. Try again.');
    setW({ ...w, status: 'completed', started_at: start });
  }
  async function skip(e: Ex, on: boolean) {
    if (!w) return;
    const { error } = await supabase.from('workout_exercises').update({ skipped: on }).eq('id', e.id);
    if (error) return setError('The exercise could not be skipped. Try again.');
    setW({ ...w, workout_exercises: w.workout_exercises.map((x) => (x.id === e.id ? { ...x, skipped: on } : x)) });
  }
  /** Swap an exercise for a similar one (the rack is taken): same sets and reps, the new name, a note for the coach. */
  async function swapExercise(e: Ex, to: string, exerciseId: string | null): Promise<string | null> {
    if (!w) return 'Not saved.';
    const note = [`Instead of ${e.exercise_name}`, e.notes].filter(Boolean).join('. ').slice(0, 2000);
    const { error } = await supabase.from('workout_exercises').update({ exercise_name: to, exercise_id: exerciseId, notes: note }).eq('id', e.id);
    if (error) return 'The exercise could not be swapped. Try again.';
    const next = { ...w, workout_exercises: w.workout_exercises.map((x) => (x.id === e.id ? { ...x, exercise_name: to, notes: note } : x)) };
    setSugg(await suggestions(next));   // weights for the new exercise
    setW(next);
    setLoads((n) => n + 1);
    return null;
  }

  async function saveOneRm(exercise: string, kg: number) {
    if (!w) return 'Not loaded.';
    const { error } = await supabase.from('training_maxes').upsert({ athlete_id: w.athlete_id, exercise_name: exercise, kg }, { onConflict: 'athlete_id,exercise_key' });
    if (error) return 'The 1RM could not be saved. Try again.';
    setV((x) => x + 1);
    return null;
  }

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
    <article className="max-w-[860px] pb-24">
      <div className="flex items-center justify-between gap-4 print:hidden">
        <Link href={start ? `/app/calendar?w=${mondayKey(start)}` : '/app/calendar'} className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline">← Calendar</Link>
        <span className="flex flex-wrap items-center justify-end gap-2">
          <button onClick={() => window.print()} className="btn btn-quiet min-h-9 px-3 text-sm">Print</button>
        </span>
      </div>

      <header className={`mt-6 border-l-4 pl-5 ${kindBorder[w.kind]}`}>
        <p className="text-sm text-muted">
          {kinds.find((k) => k.v === w.kind)?.l} · {formatLabel(w.format)} · <span className={w.status === 'completed' ? 'text-turf' : ''}>{STATUS[w.status] ?? w.status}</span>
        </p>
        <h1 className="mt-2 text-[clamp(2.25rem,6vw,3.75rem)]">{w.title}</h1>
        {w.purpose && (
          <div className="mt-4 rounded-md border border-line bg-surface p-4">
            <p>{coach ? TALK[w.purpose].coach : TALK[w.purpose].athlete}</p>
            {coach && <Link href={`/app/athletes/assess?athlete=${w.athlete_id}&w=${w.id}&kind=${w.purpose}`} className="btn btn-primary mt-3">{TALK[w.purpose].fill}</Link>}
          </div>
        )}
        {(w.kind === 'run' || mentionsZones(w.title) || mentionsZones(pw?.notes) || ex.some((e) => mentionsZones(e.notes) || mentionsZones(e.exercise_name))) && (
          <p className="mt-2 text-sm text-muted print:hidden">How fast is rustig, zone 2 or drempeltempo?<Explain term="zones" /></p>
        )}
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

      {w.coach_feedback && (
        <div className="mt-6 rounded-md border-l-4 border-ember bg-surface px-5 py-4">
          <p className="text-sm font-semibold">{coach ? 'Your message on this workout' : 'From your coach'}</p>
          <p className="mt-1 whitespace-pre-wrap">{w.coach_feedback}</p>
        </div>
      )}

      {pw?.notes && (
        <div className="mt-6 space-y-2 rounded-md bg-raised px-5 py-4">
          {pw?.notes && <p>{pw.notes}{mentionsZones(pw.notes) && <Explain term="zones" />}</p>}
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
      ) : <>
      {w.plan_workout_id && <ProgramStretchPart part="before" className="mt-10" title={w.title} names={ex.map((e) => e.exercise_name)} />}
      {sections(ex).map((s) => (
        <section key={s.key} className="mt-10 break-inside-avoid">
          <h2 className="border-b border-line pb-2 text-xl text-muted">{SECTION[s.key]}</h2>
          <ol>
            {s.items.map((e) => {
              no++;
              const strength = !!(e.target.reps_max ?? e.target.reps_min);
              return (
                <Row key={e.id} n={no} e={e} onInfo={() => setInfo(e)}>
                  {e.skipped ? null : strength
                    ? <SetLogger workoutId={w.id} key={`${e.id}-${loads}`} exId={e.id} name={e.exercise_name} target={e.target} sets={e.workout_sets}
                        suggestion={sugg.get(e.id)?.sug ?? null} last={sugg.get(e.id)?.last} onLogged={started} onOneRm={saveOneRm}
                        onRest={(sec) => setRest({ end: Date.now() + sec * 1000, total: sec })} />
                    : <DoneToggle workoutId={w.id} exId={e.id} target={e.target} sets={e.workout_sets} onLogged={started} />}
                  {!e.skipped && testFor(e.exercise_name) && (
                    <TestResultField t={testFor(e.exercise_name)!} workoutId={w.id} athleteId={w.athlete_id} day={isoDay(new Date(w.started_at ?? w.scheduled_at ?? Date.now()))} />
                  )}
                  {w.status !== 'completed' && (
                    <span className="mt-3 flex flex-wrap gap-x-6 gap-y-2 print:hidden">
                      {!e.skipped && !e.workout_sets.some((x) => x.completed) && (
                        <button onClick={() => setSwapping(e)} className="text-sm text-muted underline underline-offset-4 hover:text-ink">Other exercise</button>
                      )}
                      <button onClick={() => skip(e, !e.skipped)} className="text-sm text-muted underline underline-offset-4 hover:text-ink">
                        {e.skipped ? 'Undo skip' : 'Skip exercise'}
                      </button>
                    </span>
                  )}
                </Row>
              );
            })}
          </ol>
        </section>
      ))}
      {w.plan_workout_id && <ProgramStretchPart part="after" className="mt-10" title={w.title} names={ex.map((e) => e.exercise_name)} />}
      </>}

      {w.status === 'completed' && !coach && (
        <div className="mt-10 aspect-[3/1] overflow-hidden rounded-lg bg-raised print:hidden sm:aspect-[4/1]">
          <Photo name="after-workout" alt="Two athletes laughing after a training, towels around the neck" position="center 40%" sizes="(min-width: 1024px) 900px, 100vw" />
        </div>
      )}
      {w.status === 'completed' && ex.some((e) => e.workout_sets.some((x) => x.completed)) && (
        <WorkoutSummary key={`sum-${w.id}-${loads}`} id={w.id} athleteId={w.athlete_id} title={w.title} planWorkoutId={w.plan_workout_id} startedAt={w.started_at}
          exercises={ex} coach={coach} />
      )}
      {w.status === 'completed' && (
        <SessionFeedback key={`fb-${w.id}-${loads}`} id={w.id} canEdit={!coach} asked
          initial={{ rpe: w.rpe == null ? null : Number(w.rpe), feeling: w.feeling, pain_area: w.pain_area, pain_level: w.pain_level }} />
      )}

      <TechniqueVideos workoutId={w.id} athleteId={w.athlete_id} coach={coach} exercises={[...new Set(ex.filter((e) => !e.skipped).map((e) => e.exercise_name))]} />

      <Notes key={`${w.id}-${loads}`} id={w.id} initial={w.notes} />

      {pending > 0 && (
        <p role="status" className="sticky top-2 z-20 mt-6 rounded-md border border-line bg-surface px-4 py-3 text-sm shadow-sm print:hidden">
          <span className="font-semibold">No connection.</span> {pending} {pending === 1 ? 'set is' : 'sets are'} saved on this phone and will be sent as soon as you are online. Keep training.
        </p>
      )}

      {ex.length > 0 && (
        <div className="mt-10 flex flex-wrap items-center gap-4 print:hidden">
          {w.status === 'completed'
            ? <p className="text-turf">Workout finished. The weights for next time are worked out from what was logged{coach ? '' : ' and from how hard it felt'}.</p>
            : <button onClick={finish} disabled={finishing} className="btn btn-primary">{finishing ? 'Saving…' : 'Finish workout'}</button>}
        </div>
      )}
      {info && (
        <ExerciseInfo name={info.exercise_name} onClose={() => setInfo(null)}
          canSwap={w.status !== 'completed' && !info.workout_sets.some((x) => x.completed)} onSwap={(to, id) => swapExercise(info, to, id)} />
      )}
      {swapping && (
        <ExerciseInfo name={swapping.exercise_name} swapOnly canSwap onClose={() => setSwapping(null)} onSwap={(to, id) => swapExercise(swapping, to, id)} />
      )}
      {rest && <RestTimer key={rest.end} end={rest.end} total={rest.total} onDone={() => setRest(null)} onAdd={(s) => setRest({ end: rest.end + s * 1000, total: rest.total + s })} />}
    </article>
  );
}

function Row({ n, e, onInfo, children }: { n: number; e: Ex; onInfo: () => void; children?: React.ReactNode }) {
  const figs = prescription(e.target);
  return (
    <li className="grid grid-cols-[2.5rem_1fr] gap-x-3 border-b border-line py-5 break-inside-avoid sm:grid-cols-[3rem_1fr_auto] sm:gap-x-5">
      <span className="figure pt-0.5 text-3xl text-muted" aria-hidden>{String(n).padStart(2, '0')}</span>
      <div className="min-w-0">
        <h3 className={`font-sans text-lg leading-snug font-semibold tracking-normal ${e.skipped ? 'text-muted line-through' : ''}`}>
          <button onClick={onInfo} className="text-left underline decoration-line decoration-1 underline-offset-4 hover:decoration-ink print:no-underline" aria-haspopup="dialog">
            {e.exercise_name}<span className="sr-only">: how to, and similar exercises</span>
          </button>
        </h3>
        {e.skipped && <p className="mt-1 text-sm text-muted">Skipped</p>}
        {e.notes && <p className="mt-1 max-w-[60ch] text-sm text-muted">{e.notes}{mentionsZones(e.notes) && <Explain term="zones" />}</p>}
        {children}
      </div>
      {figs.length > 0 && (
        <dl className="col-start-2 mt-3 flex flex-wrap gap-x-6 gap-y-2 sm:col-start-3 sm:mt-0 sm:justify-end sm:text-right">
          {figs.map((f, i) => (
            <div key={f.label}>
              <dt className="sr-only">{f.label}</dt>
              <dd className={`figure whitespace-nowrap ${i === 0 ? 'text-3xl text-ember' : 'text-2xl'}`}>{f.value}</dd>
              <dd className="mt-1 text-xs text-muted"><span aria-hidden>{f.label}</span>{f.label === 'effort' && <Explain term="rpe" />}</dd>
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


/** Suggested weight per strength exercise, from the last time this athlete did it and their 1RM. */
async function suggestions(w: W): Promise<Map<string, Help>> {
  const out = new Map<string, Help>();
  const strength = w.workout_exercises.filter((e) => e.target.reps_max ?? e.target.reps_min);
  if (!strength.length) return out;
  // the last time of the same lift, whatever the program called it ("Squat" in this one, "Back squat" in the last)
  const before = w.started_at ?? w.scheduled_at ?? new Date().toISOString();
  // the last 150 sessions they finished before this one, in two batches of ids (keeps the request short)
  const { data: recent } = await supabase.from('workouts').select('id').eq('athlete_id', w.athlete_id).eq('status', 'completed').neq('id', w.id)
    .order('scheduled_at', { ascending: false, nullsFirst: false }).limit(150);
  const ids = (recent ?? []).map((r) => r.id);
  const cols = 'exercise_name, exercise_id, target, workouts!inner(id, athlete_id, started_at, scheduled_at, rpe), workout_sets(load_kg, reps, completed, kind)';
  const [h1, h2, maxes, prs] = await Promise.all([
    ids.length ? supabase.from('workout_exercises').select(cols).in('workout_id', ids.slice(0, 75)) : Promise.resolve({ data: [] }),
    ids.length > 75 ? supabase.from('workout_exercises').select(cols).in('workout_id', ids.slice(75)) : Promise.resolve({ data: [] }),
    supabase.from('training_maxes').select('exercise_name, kg').eq('athlete_id', w.athlete_id),
    supabase.from('personal_records').select('exercise_name, value').eq('athlete_id', w.athlete_id).eq('metric', 'e1rm').limit(1000),
  ]);
  const hist = { data: [...(h1.data ?? []), ...(h2.data ?? [])] };
  type H = { exercise_name: string; exercise_id: string | null; target: Target; workouts: { started_at: string | null; scheduled_at: string | null; rpe: number | null }; workout_sets: LastTime['sets'] };
  const done = ((hist.data ?? []) as unknown as H[]).filter((h) => {
    const at = h.workouts.started_at ?? h.workouts.scheduled_at ?? '';
    return at && at < before && h.workout_sets.some((s) => s.completed);
  });
  const lastOf = (e: Ex) => {
    let best: { at: string; t: LastTime } | null = null;
    for (const h of done) {
      if (!sameExercise({ name: e.exercise_name, id: e.exercise_id }, { name: h.exercise_name, id: h.exercise_id })) continue;
      const at = h.workouts.started_at ?? h.workouts.scheduled_at ?? '';
      if (!best || at > best.at) best = { at, t: { target: h.target, sets: h.workout_sets, sessionRpe: h.workouts.rpe == null ? null : Number(h.workouts.rpe) } };
    }
    return best?.t ?? null;
  };
  const oneRm = (name: string) => {
    const k = exerciseKey(name);
    const tm = (maxes.data ?? []).find((m) => exerciseKey(m.exercise_name) === k)?.kg;
    if (tm) return Number(tm);
    const best = Math.max(0, ...(prs.data ?? []).filter((p) => exerciseKey(p.exercise_name) === k).map((p) => Number(p.value)));
    return best || null;
  };
  for (const e of strength) {
    const prev = lastOf(e);
    out.set(e.id, { sug: suggestLoad(e.exercise_name, e.target, prev, oneRm(e.exercise_name)), last: prev ? describeLast(prev.sets) : '' });
  }
  return out;
}

/** Workout notes for athlete and coach, saved when the field is left. */
function Notes({ id, initial }: { id: string; initial: string }) {
  const [text, setText] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [state, setState] = useState('');
  async function save() {
    if (text === saved) return;
    setState('Saving…');
    const { error } = await supabase.from('workouts').update({ notes: text.slice(0, 2000) }).eq('id', id);
    if (error) return setState('Not saved. Try again.');
    setSaved(text); setState('Saved');
  }
  return (
    <label className="mt-10 block print:hidden">
      <span className="mb-2 flex justify-between text-sm font-semibold">Notes <span className="font-normal text-muted" aria-live="polite">{state}</span></span>
      <textarea value={text} onChange={(e) => { setText(e.target.value); setState(''); }} onBlur={save} rows={3} maxLength={2000}
        placeholder="How did it go? Anything your coach should know?" className="field min-h-24 py-3" />
    </label>
  );
}

/** Counts the rest down after a set, at the bottom of the screen; vibrates at zero where the phone allows. */
function RestTimer({ end, total, onDone, onAdd }: { end: number; total: number; onDone: () => void; onAdd: (s: number) => void }) {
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
    <div role="timer" aria-live="polite" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 px-4 py-3 backdrop-blur print:hidden">
      <div className="mx-auto flex max-w-[860px] items-center gap-4">
        <p className="figure w-20 text-3xl tabular-nums">{left > 0 ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : 'Go'}</p>
        <div className="h-1.5 flex-1 rounded-full bg-raised" aria-hidden="true">
          <div className="h-full rounded-full bg-ember transition-[width] duration-200" style={{ width: `${(1 - left / total) * 100}%` }} />
        </div>
        <button onClick={() => onAdd(15)} className="btn btn-quiet min-h-10 px-3 text-sm">+15 s</button>
        <button onClick={onDone} className="btn btn-quiet min-h-10 px-3 text-sm">Skip rest</button>
      </div>
    </div>
  );
}

'use client';
import type { Database } from '@trainbord/db';
import { duration, kg, weekStart } from '@trainbord/core';
import Link from 'next/link';
import { byProgramOrder } from '@trainbord/core/progress';
import { ProgressRing } from '@/components/magic';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Thread } from '@/components/thread';
import { HomeWorkouts } from './home-workouts';
import { type Kind, formatLabel, kindBar } from '@/lib/data';
import { myAthleteId } from '@/lib/nutrition';
import { type Linked, type PlanWorkout, sessionFor, startProgramWorkout } from '@/lib/program';
import { supabase } from '@/lib/supabase';

type Coach = { link: string; name: string };
type Session = { id: string; title: string; format: string; kind: Kind; scheduled_at: string; planned_minutes: number };
type Program = { id: string; plan_id: string; start_date: string; assigned_by: string | null; plans: { title: string; description: string; duration_weeks: number | null } | null;
  workouts: PlanWorkout[]; linked: Linked[] };
type Record = { exercise_name: string; metric: string; distance_m: number | null; value: number; achieved_at: string };
type Data = { now: number; me: string; first: string; noProfile: boolean; coaches: Coach[]; sessions: Session[]; programs: Program[]; records: Record[] };

const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
const time = (iso: string) => new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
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

export function AthleteHome() {
  const router = useRouter();
  const [busy, setBusy] = useState('');
  const [startErr, setStartErr] = useState('');
  const [d, setD] = useState<Data | null>(null);
  const [error, setError] = useState('');
  const [active, setActive] = useState(0);

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const me = await myAthleteId();
        const today = new Date(); today.setHours(0, 0, 0, 0);
        const [self, links, sessions, programs, records] = await Promise.all([
          supabase.from('athletes').select('first_name, sport').eq('id', me).single(),
          supabase.from('coach_athletes').select('id, coach_id').eq('athlete_id', me).neq('status', 'ended').order('created_at'),
          supabase.from('workouts').select('id, title, format, kind, scheduled_at, planned_minutes').eq('athlete_id', me).eq('status', 'planned')
            .gte('scheduled_at', today.toISOString()).order('scheduled_at').limit(8),
          supabase.from('plan_assignments').select('id, plan_id, start_date, assigned_by, plans(title, description, duration_weeks)').eq('athlete_id', me).eq('status', 'active').order('start_date', { ascending: false }),
          supabase.from('personal_records').select('exercise_name, metric, distance_m, value, achieved_at').eq('athlete_id', me).order('achieved_at', { ascending: false }).limit(60),
        ]);
        const assigns = programs.data ?? [];
        const [pws, linked] = assigns.length ? await Promise.all([
          supabase.from('plan_workouts').select('id, plan_id, week, day, position, title, kind, est_minutes, notes').in('plan_id', assigns.map((a) => a.plan_id)),
          supabase.from('workouts').select('id, plan_workout_id, status, scheduled_at, assignment_id').in('assignment_id', assigns.map((a) => a.id)),
        ]) : [{ data: [] }, { data: [] }];
        const coachIds = (links.data ?? []).map((l) => l.coach_id);
        const names = coachIds.length ? (await supabase.from('profiles').select('id, first_name, last_name').in('id', coachIds)).data ?? [] : [];
        // records are only written when beaten, so the newest per exercise and metric is the current best
        const seen = new Set<string>();
        const best = (records.data ?? []).filter((r) => { const k = `${r.exercise_name}|${r.metric}|${r.distance_m}`; return !seen.has(k) && !!seen.add(k); });
        if (!live) return;
        setD({
          now: Date.now(), me, first: self.data?.first_name ?? '', noProfile: !self.data?.sport,
          coaches: (links.data ?? []).map((l) => {
            const p = names.find((n) => n.id === l.coach_id);
            return { link: l.id, name: p ? `${p.first_name} ${p.last_name}`.trim() || 'Your coach' : 'Your coach' };
          }),
          sessions: (sessions.data ?? []) as Session[], records: best.slice(0, 6),
          programs: assigns.map((a) => ({ ...a, workouts: ((pws.data ?? []) as (PlanWorkout & { plan_id: string })[]).filter((w) => w.plan_id === a.plan_id).sort(byProgramOrder),
            linked: ((linked.data ?? []) as (Linked & { assignment_id: string })[]).filter((l) => l.assignment_id === a.id) })) as Program[],
        });
      } catch (e) {
        if (live) setError(e instanceof Error ? e.message : 'Your home screen could not be loaded.');
      }
    })();
    return () => { live = false; };
  }, []);

  if (error) return <p role="alert" className="text-danger">{error}</p>;
  if (!d) return <p className="text-muted">Loading your training…</p>;
  const coach = d.coaches[active];
  const next = d.sessions[0];

  return (
    <>
      <title>Trainbord</title>
      <p className="text-muted">{new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
      <h1 className="mt-1 text-[clamp(44px,6vw,72px)]">Hi{d.first ? `, ${d.first}` : ''}</h1>

      <div className="mt-8 rounded-lg bg-ink px-6 py-5 text-lg text-ground">
        {next ? <p><span className="font-semibold">Next session:</span> {next.title}, {day(next.scheduled_at)} at {time(next.scheduled_at)}, {next.planned_minutes} min</p>
          : <p>{coach ? 'No sessions planned yet. Your coach will add them here.' : 'You are not connected to a coach yet. Open the invite link your coach sent you.'}</p>}
      </div>

      {d.coaches.length > 1 && (
        <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Coach">
          {d.coaches.map((c, i) => (
            <button key={c.link} onClick={() => setActive(i)} aria-pressed={i === active}
              className="btn btn-quiet min-h-9 px-3 text-sm aria-pressed:border-ember aria-pressed:bg-ember-soft">{c.name}</button>
          ))}
        </div>
      )}

      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="min-w-0 space-y-10">
          <section aria-labelledby="h-sessions">
            <div className="flex items-baseline justify-between gap-4">
              <h2 id="h-sessions" className="text-[28px]">Planned sessions</h2>
              <Link href="/app/calendar" className="text-sm font-semibold underline underline-offset-4">Open my calendar</Link>
            </div>
            {!d.sessions.length ? <p className="mt-3 text-muted">Nothing planned for the coming days.</p> : (
              <ul className="mt-4 divide-y divide-line rounded-lg border border-line bg-surface">
                {d.sessions.map((s) => (
                  <li key={s.id}>
                    <Link href={`/app/workout?id=${s.id}`} className="flex items-center gap-4 px-5 py-4 hover:bg-raised">
                      <span className={`h-10 w-1 shrink-0 rounded-full ${kindBar[s.kind]}`} aria-hidden="true" />
                      <span className="w-24 shrink-0 text-sm tabular-nums text-muted">{day(s.scheduled_at)}<br />{time(s.scheduled_at)}</span>
                      <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{s.title}</span><span className="block text-sm text-muted">{formatLabel(s.format)}</span></span>
                      <span className="text-sm tabular-nums text-muted">{s.planned_minutes} min</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {d.noProfile && (
            <section className="rounded-lg border border-line bg-surface p-5">
              <h2 className="text-[28px]">Tell us how you train</h2>
              <p className="mt-2 text-muted">Your sport, goal, the days you can train and the equipment you have. Your coach plans with it.</p>
              <Link href="/app/settings#sport" className="btn btn-primary mt-4">Fill in your sport profile</Link>
            </section>
          )}

          <HomeWorkouts athleteId={d.me} />

          <section aria-labelledby="h-program">
            <h2 id="h-program" className="text-[28px]">Program</h2>
            {!d.programs.length ? <p className="mt-3 text-muted">No program assigned right now.</p> : d.programs.map((p) => {
              const by = sessionFor(p.linked);
              const done = p.workouts.filter((w) => by.get(w.id)?.status === 'completed').length;
              const next = p.workouts.find((w) => !['completed', 'skipped'].includes(by.get(w.id)?.status ?? ''));
              const perWeek = p.workouts.filter((w) => w.week === p.workouts[0]?.week).length;
              async function start(w: PlanWorkout) {
                setBusy(w.id); setStartErr('');
                try { router.push(`/app/workout?id=${await startProgramWorkout(p, w, by.get(w.id))}`); }
                catch (e) { setBusy(''); setStartErr((e as Error).message); }
              }
              return (
                <article key={p.id} className="mt-4 rounded-lg border border-line bg-surface p-5">
                  <div className="flex items-center gap-4">
                    <ProgressRing value={done} max={p.workouts.length} label="Workouts done" />
                    <div>
                      <p className="text-xl font-semibold">{p.plans?.title ?? 'Program'}</p>
                      <p className="mt-1 text-sm text-muted">
                        {[p.plans?.duration_weeks && `${p.plans.duration_weeks} weeks`, perWeek && `${perWeek}× per week`, `${done} of ${p.workouts.length} done`].filter(Boolean).join(' · ')}
                      </p>
                    </div>
                  </div>
                  {next ? (
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-md bg-raised px-4 py-3">
                      <p><span className="text-sm text-muted">Next · week {next.week}</span><br /><span className="font-semibold">{next.title}</span>{next.est_minutes ? <span className="text-muted"> · {next.est_minutes} min</span> : null}</p>
                      <button onClick={() => start(next)} disabled={!!busy} className="btn btn-primary">{busy === next.id ? 'Starting…' : by.get(next.id) ? 'Continue' : 'Start workout'}</button>
                    </div>
                  ) : <p className="mt-4 font-semibold">Program finished. Well done!</p>}
                  {startErr && <p role="alert" className="mt-2 text-sm text-danger">{startErr}</p>}
                  <Link href={`/app/program?a=${p.id}`} className="mt-3 inline-block text-sm font-semibold underline underline-offset-4">See all weeks and workouts</Link>
                </article>
              );
            })}
          </section>

          <section aria-labelledby="h-records">
            <h2 id="h-records" className="text-[28px]">Records</h2>
            {!d.records.length ? <p className="mt-3 text-muted">Your records appear here as soon as you log sets or runs.</p> : (
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {d.records.map((r) => (
                  <li key={`${r.exercise_name}${r.metric}${r.distance_m}`} className="rounded-lg border border-line bg-surface p-5">
                    <p className="figure text-4xl">{recordValue(r)}</p>
                    <p className="mt-1 font-semibold">{recordLabel(r)}</p>
                    <p className="text-sm text-muted">{day(r.achieved_at)}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="min-w-0 space-y-10">
          {coach ? (
            <>
              <section aria-labelledby="h-checkin">
                <h2 id="h-checkin" className="text-[28px]">Weekly check-in</h2>
                <CheckIn key={coach.link} link={coach.link} athlete={d.me} coach={coach.name} />
              </section>
              <section aria-labelledby="h-messages">
                <h2 id="h-messages" className="text-[28px]">Messages</h2>
                <div className="mt-4 overflow-hidden rounded-lg border border-line">
                  <Thread key={coach.link} link={coach.link} name={coach.name} empty={`No messages yet. Ask ${coach.name.split(' ')[0]} anything here.`} />
                </div>
              </section>
            </>
          ) : (
            <section className="rounded-lg border border-line bg-surface p-5">
              <h2 className="text-[28px]">Your coach</h2>
              <p className="mt-2 text-muted">Check-ins and messages appear here once you are connected. Ask your coach for an invite link.</p>
              <Link href="/app/nutrition" className="btn btn-quiet mt-4">Open your food diary</Link>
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

function CheckIn({ link, athlete, coach }: { link: string; athlete: string; coach: string }) {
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
    if (error) return setMsg(error.message.includes('bodyweight') ? 'Enter your bodyweight in kg, between 20 and 400.' : 'Your check-in was not sent. Try again.');
    setEditing(false); setV((x) => x + 1);
  }

  if (row === undefined) return <p className="mt-3 text-muted">Loading…</p>;

  if (row?.submitted_at && !editing) return (
    <div className="mt-4 rounded-lg border border-line bg-surface p-5">
      <p className="font-semibold">Sent for the week of {day(week)}</p>
      <p className="mt-1 text-sm text-muted">{row.reviewed_at ? `${coach} replied.` : `${coach} has not replied yet.`}</p>
      {row.coach_response && <p className="mt-4 whitespace-pre-wrap rounded-md bg-raised p-4">{row.coach_response}</p>}
      {!row.reviewed_at && <button onClick={() => setEditing(true)} className="btn btn-quiet mt-4">Change answers</button>}
    </div>
  );

  return (
    <form action={submit} className="mt-4 space-y-5 rounded-lg border border-line bg-surface p-5">
      <p className="text-sm text-muted">Week of {day(week)}. Score each from 1 to 5. {coach.split(' ')[0]} reads this to adjust your training.</p>
      {SCORES.map(([k, label, lo, hi]) => (
        <fieldset key={k}>
          <legend className="text-sm font-semibold">{label}</legend>
          <div className="mt-2 flex items-center gap-1.5">
            <span className="min-w-0 flex-1 text-xs text-muted">{lo}</span>
            {[1, 2, 3, 4, 5].map((n) => (
              <label key={n} className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-md border border-line bg-raised text-sm font-semibold has-checked:border-ember has-checked:bg-ember has-checked:text-white has-focus-visible:ring-2 has-focus-visible:ring-ember">
                <input type="radio" name={k} value={n} defaultChecked={row?.[k] === n} className="sr-only" />{n}
              </label>
            ))}
            <span className="min-w-0 flex-1 text-right text-xs text-muted">{hi}</span>
          </div>
        </fieldset>
      ))}
      <label className="block">
        <span className="mb-2 block text-sm font-semibold">Bodyweight (kg, optional)</span>
        <input name="bodyweight" inputMode="decimal" defaultValue={row?.bodyweight_kg ?? ''} className="field w-32" />
      </label>
      {([['wins', 'What went well?'], ['struggles', 'What was hard?'], ['questions', 'Questions for your coach']] as const).map(([k, l]) => (
        <label key={k} className="block">
          <span className="mb-2 block text-sm font-semibold">{l}</span>
          <textarea name={k} rows={2} maxLength={2000} defaultValue={row?.[k] ?? ''} className="field py-2.5" />
        </label>
      ))}
      {msg && <p role="alert" className="text-sm text-danger">{msg}</p>}
      <button className="btn btn-primary w-full">Send check-in</button>
    </form>
  );
}

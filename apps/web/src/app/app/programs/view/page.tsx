'use client';
import { type Person, forPerson } from '@trainbord/core/for-person';
import { healthFirst } from '@/lib/health-first';
import { useRole } from '@/lib/role';
import { InviteBuddy } from '@/components/buddies';
import { ExerciseInfo } from '@/components/exercise-info';
import { exName, exProgram, exText } from '@/lib/i18n/exercises';
import { t as tr, useT } from '@/lib/i18n';
import { DeleteProgram } from '@/components/delete-program';
import { DownloadProgram } from '@/components/download-program';
import { DateField } from '@/components/date-field';
import { byProgramOrder } from '@trainbord/core/progress';
import { prescription } from '@trainbord/core/workout';
import { KeepProgram } from '@/components/keep-program';
import { PhasePlan } from '@/components/phase-plan';
import { DayChips, FirstWeek, TimeChips } from '@/components/program-days';
import { bareTitle, categoryOf, familyKey } from '@trainbord/core/program-family';
import { fitDays, programStart } from '@trainbord/core/schedule';
import { fitTime, isLift, followsTime, shownMinutes, timeOption } from '@trainbord/core/session-time';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { LockIcon, LockedWeek, type LockedWorkout } from '@/components/locked-week';
import { programPhoto, Photo } from '@/components/photo';
import { ProgramStretch } from '@/components/program-stretch';
import { type Kind, goalLabel, isoDay, kindBar, levelLabel } from '@/lib/data';
import { myAthleteId } from '@/lib/nutrition';
import { supabase, userId } from '@/lib/supabase';
import { friendly } from '@/lib/errors';

// One program from the catalogue, before starting it: week 1 in full, later weeks blurred unless the athlete has access,
// and a Start button. Starting stops another program the athlete started themselves (programs from a coach stay).

type Item = { position: number; exercise_name: string; notes: string; sets: number | null; reps_min: number | null; reps_max: number | null; load_kg: number | null;
  load_pct_1rm: number | null; rpe: number | null; rest_s: number | null; duration_s: number | null; distance_m: number | null; pace_s_per_km: number | null; tempo: string | null };
type Workout = { id: string; week: number; day: number | null; position: number; title: string; kind: Kind; est_minutes: number | null; notes: string; plan_items: Item[] };
type Plan = { id: string; title: string; description: string; goal: string; level: number | null; sessions_per_week: number; duration_weeks: number | null; owner_id: string; is_public: boolean };
type Mine = { id: string; plan_id: string; assigned_by: string | null; plans: { title: string } | null };
type Data = { person: Person | null; training: number[]; minutes: number | null; plan: Plan; open: Workout[]; locked: LockedWorkout[]; me: string; athlete: string; mine: Mine[]; phases: { week: number; phase: number }[] };
const DAY = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function Page() {
  const tx = useT();
  return <Suspense fallback={<p className="text-muted">{tx('Loading program…')}</p>}><View /></Suspense>;
}

function View() {
  const tx = useT();
  const params = useSearchParams(), id = params.get('id') ?? '', fresh = params.get('saved') === '1';
  const router = useRouter();
  const coach = useRole() === 'coach';
  const [d, setD] = useState<Data | null>(null);
  const [info, setInfo] = useState('');   // the exercise that was tapped: how to, easier and harder
  const [error, setError] = useState('');
  const [week, setWeek] = useState(1);
  const [start, setStart] = useState(isoDay(new Date()));
  const [days, setDays] = useState<number[] | null>(null);   // null: the days of the profile
  const [time, setTime] = useState<number | null>(null);   // null: the time of the profile
  const [busy, setBusy] = useState(false);
  const [others, setOthers] = useState<{ id: string; sessions_per_week: number; level: number | null }[]>([]);   // the same program with another number of days
  const goal = d?.plan.goal, title = d?.plan.title;
  useEffect(() => {
    if (!goal || !title) return;
    let live = true;
    supabase.from('plans').select('id, title, goal, sessions_per_week, level').eq('is_public', true).is('archived_at', null).eq('goal', goal).then(({ data }) => {
      const key = familyKey({ goal, title }), same = (data ?? []).filter((p) => familyKey(p) === key).sort((a, b) => a.sessions_per_week - b.sessions_per_week || (a.level ?? 9) - (b.level ?? 9));
      if (live) setOthers(same.length > 1 && same.some((p) => p.id === id) ? same : []);
    });
    return () => { live = false; };
  }, [goal, title, id]);

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const [me, athlete] = await Promise.all([userId(), myAthleteId()]);
        const [p, w, l, m, ph, self] = await Promise.all([
          supabase.from('plans').select('id, title, description, goal, level, sessions_per_week, duration_weeks, owner_id, is_public').eq('id', id).maybeSingle(),
          supabase.from('plan_workouts').select('id, week, day, position, title, kind, est_minutes, notes, plan_items(position, exercise_name, notes, sets, reps_min, reps_max, load_kg, load_pct_1rm, rpe, rest_s, duration_s, distance_m, pace_s_per_km, tempo)').eq('plan_id', id),
          supabase.rpc('locked_preview', { p_plan: id }),
          supabase.from('plan_assignments').select('id, plan_id, assigned_by, plans(title)').eq('athlete_id', athlete).eq('status', 'active'),
          supabase.rpc('plan_phases', { p_plan: id }),
          supabase.from('athletes').select('training_days, session_minutes, sex, level').eq('id', athlete).single(),
        ]);
        if (!live) return;
        if (!p.data) return setError(tr('This program was not found.'));
        setD({ person: self.data ? { sex: self.data.sex, level: self.data.level } : null, training: self.data?.training_days ?? [], minutes: self.data?.session_minutes ?? null, plan: p.data as Plan, open: ((w.data ?? []) as Workout[]).sort(byProgramOrder), locked: (l.data ?? []) as LockedWorkout[], me, athlete, mine: (m.data ?? []) as Mine[], phases: ph.data ?? [] });
      } catch (e) {
        if (live) setError(friendly(e));
      }
    })();
    return () => { live = false; };
  }, [id]);

  if (error) return <p role="alert" className="text-danger">{error} <Link href="/app/programs" className="underline">{tx('All programs')}</Link></p>;
  if (!d) return <p className="text-muted">{tx('Loading program…')}</p>;

  const weeks = [...new Set([...d.open.map((w) => w.week), ...d.locked.map((w) => w.week)])].sort((a, b) => a - b);
  const lockedWeeks = new Set(d.locked.map((w) => w.week).filter((wk) => !d.open.some((o) => o.week === wk)));
  const lastWeek = weeks[weeks.length - 1] ?? 1;
  const following = d.mine.find((a) => a.plan_id === d.plan.id);
  const replaces = d.mine.filter((a) => a.plan_id !== d.plan.id && a.assigned_by === d.me);   // programs they started themselves

  const slots = [...d.open, ...d.locked].map((w, i) => ({ id: 'id' in w ? String(w.id) : `l${i}`, week: w.week, day: w.day, position: w.position, title: w.title, kind: 'kind' in w ? String(w.kind) : null }));
  const chosen = days ?? (d.training.length ? d.training : [...fitDays(slots.filter((s) => s.week === (weeks[0] ?? 1)).map((s) => s.day ?? 1)).values()]);

  const mins = time ?? d.minutes, timed = d.open.some(followsTime);
  const open = d.open.map((w) => ({ ...w, est_minutes: shownMinutes(w, mins), plan_items: forPerson(fitTime(w.plan_items, w, mins), d.person) }));

  async function begin() {
    setBusy(true); setError('');
    try { if (!(await healthFirst())) return setBusy(false); } catch { setBusy(false); return setError(tx('The program could not be started. Check your connection and try again.')); }
    // the first time the days are chosen here, they become the training days of the profile
    if (!d!.training.length && chosen.length) await supabase.from('athletes').update({ training_days: chosen }).eq('id', d!.athlete);
    for (const a of replaces) await supabase.from('plan_assignments').update({ status: 'cancelled' }).eq('id', a.id);
    const { data, error } = await supabase.from('plan_assignments').insert({ plan_id: d!.plan.id, athlete_id: d!.athlete, start_date: programStart(start, slots, chosen), days: chosen.length ? chosen : null, minutes: mins }).select('id').single();
    if (error || !data) { setBusy(false); return setError(tx('The program could not be started. Check your connection and try again.')); }
    router.push(`/app/program?a=${data.id}`);
  }

  const ph = programPhoto(d.plan);
  return (
    <div className="max-w-4xl">
      <title>{`${exText(d.plan.title)} · ${tx('Trainbord')}`}</title>
      <Link href="/app/programs" className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline">{tx('← All programs')}</Link>
      {ph && (
        <div className="mt-4 aspect-[2/1] max-h-80 w-full overflow-hidden rounded-lg bg-raised sm:aspect-[3/1]">
          <Photo name={ph.name} alt={tx(ph.alt)} position={ph.position} sizes="(min-width: 1024px) 900px, 100vw" eager />
        </div>
      )}
      <h1 className="mt-4 text-[clamp(32px,4.5vw,52px)]">{others.length ? bareTitle(exText(d.plan.title)) : exText(d.plan.title)}</h1>
      <p className="mt-1 text-muted">
        {[tx(goalLabel(d.plan.goal)), levelLabel(d.plan.level) && tx(levelLabel(d.plan.level)), d.plan.sessions_per_week > 0 && tx('{n}× per week', { n: d.plan.sessions_per_week }), d.plan.duration_weeks && tx('{n} weeks', { n: d.plan.duration_weeks })].filter(Boolean).join(' · ')}
      </p>

      {fresh && <p role="status" className="mt-4 rounded-md border border-line bg-surface px-4 py-3 text-sm">{tx('Saved. You find it under Programs, at My programs. Start whenever you like.')}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        {d.plan.owner_id === d.me ? <Link href={`/app/programs/edit?id=${d.plan.id}`} className="btn btn-quiet min-h-9 px-3 text-sm">{tx('Change this program')}</Link> : <KeepProgram key={d.plan.id} planId={d.plan.id} />}
        {d.plan.owner_id === d.me && !d.plan.is_public && <DeleteProgram solo planId={d.plan.id} title={exText(d.plan.title)} onDone={() => router.push('/app/programs')} />}
      </div>
      <section aria-label={tx('Start')} className="mt-6 edge-light glow rounded-lg bg-ink p-5 text-ground sm:p-6">
        {following ? (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-lg">{tx('You are following this program.')}</p>
            <Link href={`/app/program?a=${following.id}`} className="btn btn-volt">{tx('Open my program')}</Link>
          </div>
        ) : (
          <div className="flex flex-wrap items-end gap-4">
            {others.length > 0 && (
              <div className="w-full">
                <p className="mb-1.5 text-sm">{tx('Days a week')}</p>
                <div role="group" aria-label={tx('Days a week')} className="flex flex-wrap gap-1">
                  {others.map((p) => <button key={p.id} type="button" aria-pressed={p.id === id} onClick={() => { setDays(null); setWeek(1); router.replace(`/app/programs/view?id=${p.id}`, { scroll: false }); }}
                    className="min-h-11 min-w-12 rounded-md border border-ground/30 px-3 text-sm font-semibold text-ground hover:border-ground aria-pressed:border-ground aria-pressed:bg-ground aria-pressed:text-ink">{p.sessions_per_week}</button>)}
                </div>
              </div>
            )}
            <div className="w-full"><DateField label={tx('Start on')} value={start} min={isoDay(new Date())} onChange={setStart} dark /></div>
            <div className="w-full">
              <p className="mb-1.5 text-sm">{tx('On these days')}</p>
              <DayChips dark value={chosen} onChange={setDays} />
              <FirstWeek start={start} slots={slots} days={chosen} className="mt-3" />
            </div>
            {timed && <div className="w-full">
              <p className="mb-1.5 text-sm">{tx('Time per workout')}</p>
              <TimeChips dark value={timeOption(mins)} onChange={setTime} />
              <p className="mt-2 text-sm text-ground/70">{tx('Less time: fewer small exercises, the main lifts stay. More time: extra sets. This is for strength workouts; runs and rides keep their own length.')}</p>
            </div>}
            <button onClick={begin} disabled={busy} className="btn btn-volt">{busy ? tx('Starting…') : tx('Start this program')}</button>
            <p className="w-full text-sm text-ground/70">
              {lockedWeeks.size ? tx('Week 1 is free. ') : ''}
              {replaces.length ? `${tx('This replaces {a}.', { a: replaces.map((a) => exText(a.plans?.title ?? 'your program')).join(' + ') })} ` : ''}
              {tx('Every workout is put on its own day in your calendar. You can move one to another day yourself.')}
            </p>
          </div>
        )}
        {error && <p role="alert" className="mt-2 text-sm text-volt">{error}</p>}
      </section>

      {d.plan.description && <p className="mt-6 max-w-[70ch] whitespace-pre-wrap text-muted">{exProgram(d.plan.description)}</p>}

      <PhasePlan weeks={d.phases} week={week} onWeek={setWeek} />

      <div className="mt-10 flex flex-wrap items-center justify-between gap-3"><h2 className="text-[28px]">{tx('Weeks')}</h2><span className="flex flex-wrap gap-2">{d.plan.is_public && !coach && <InviteBuddy plan={{ id: d.plan.id, title: exText(d.plan.title) }} label={tx('Do this together')} />}<DownloadProgram key={d.plan.id} planId={d.plan.id} minutes={mins} /></span></div>
      <div className="mt-4 flex flex-wrap gap-1.5" role="tablist" aria-label={tx('Week')}>
        {weeks.map((wk) => (
          <button key={wk} role="tab" aria-selected={wk === week} onClick={() => setWeek(wk)}
            className={`min-h-10 min-w-10 rounded-md border px-3 text-sm tabular-nums ${wk === week ? 'border-ink bg-ink text-surface' : 'border-line bg-surface hover:border-muted'} ${lockedWeeks.has(wk) && wk !== week ? 'text-muted' : ''}`}>
            {wk}{lockedWeeks.has(wk) && <LockIcon />}
          </button>
        ))}
      </div>

      {lockedWeeks.has(week) ? <LockedWeek week={week} lastWeek={lastWeek} list={d.locked.filter((w) => w.week === week)} /> : (
        <ul className="mt-4 space-y-3" role="tabpanel" aria-label={tx('Week {a}', { a: week })}>
          {open.filter((w) => w.week === week).map((w) => (
            <li key={w.id} className="rounded-lg border border-line bg-surface">
              <details>
                <summary className="flex cursor-pointer list-none items-center gap-4 px-5 py-4 [&::-webkit-details-marker]:hidden">
                  <span className={`h-10 w-1 shrink-0 rounded-full ${kindBar[w.kind]}`} aria-hidden="true" />
                  <span className="w-10 shrink-0 text-sm text-muted">{w.day ? tx(DAY[w.day - 1]) : ''}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{exText(w.title)}</span>
                    <span className="block text-sm text-muted">{[w.est_minutes && `${w.est_minutes} min`, tr('{n} exercises', { n: w.plan_items.filter(isLift).length || w.plan_items.length })].filter(Boolean).join(' · ')}</span>
                  </span>
                  <span className="text-sm font-semibold underline underline-offset-4">{tx('Show')}</span>
                </summary>
                <ol className="divide-y divide-line border-t border-line">
                  {[...w.plan_items].sort((a, b) => a.position - b.position).map((it) => (
                    <li key={it.position} className="px-5 py-3">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                        <button type="button" onClick={() => setInfo(it.exercise_name)} className="text-left font-medium underline decoration-line underline-offset-4 hover:decoration-ink">{exName(it.exercise_name)}</button>
                        <span className="text-sm tabular-nums text-muted">{prescription(it).map((f) => f.value).join(' · ')}</span>
                      </div>
                      {it.notes && <p className="mt-1 text-sm text-muted">{exText(it.notes)}</p>}
                    </li>
                  ))}
                </ol>
                <div className="border-t border-line px-5 py-3"><ProgramStretch names={w.plan_items.map((i) => i.exercise_name)} title={tx(w.title)} /></div>
              </details>
            </li>
          ))}
        </ul>
      )}
      {info && <ExerciseInfo name={info} canSwap={false} preview onSwap={async () => null} onClose={() => setInfo('')} />}
    </div>
  );
}

'use client';
import { Goals } from '@/components/goals';
import { exName, exText } from '@/lib/i18n/exercises';
import { type FeedbackValues, feedbackLine } from '@/components/session-feedback';
import { byProgramOrder, programProgress, programWeek } from '@trainbord/core/progress';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { SportProfileForm } from '@/components/sport-profile';
import { Places } from '@/components/places';
import { CoachHealthCheck, SCREENING_COLUMNS, type Screening } from '@/components/health-screening';
import { ShowProgramSwitch, TodayWorkout } from '@/components/today-workout';
import { CoachHomework } from '@/components/homework';
import { AthleteProgram } from '@/components/athlete-program';
import { ProgramSuggestions } from '@/components/program-suggestions';
import { CoachPasses } from '@/components/session-passes';
import { CoachNotes, LightenNext, ShiftProgram } from '@/components/coach-actions';
import { Assessments } from '@/components/assessments';
import { IntakeAnswers } from '@/components/intake-answers';
import { ClientCoaches } from '@/components/client-coaches';
import { type Kind, kindBar, isoDay } from '@/lib/data';
import { SPORT_COLUMNS, type SportProfile, daysLabel, equipmentLabel, levelLabel, sportsLabel } from '@/lib/sport';
import { supabase } from '@/lib/supabase';
import { comma, t as tr, useT, dateLocale } from '@/lib/i18n';

// One athlete through the coach's eyes: who they are, what they train for, where they are in their
// program, what is planned and done, their records and their latest check-in.

type Athlete = SportProfile & { id: string; user_id: string | null; first_name: string; last_name: string; email: string; phone: string; birth_date: string | null; height_cm: number | null };
type Link_ = { id: string; status: string; started_on: string; goals: string[]; athletes: Athlete };
type Session = { id: string; title: string; kind: Kind; status: string; scheduled_at: string | null; planned_minutes: number } & Partial<FeedbackValues>;
type Assign = { minutes: number | null; id: string; plan_id: string; start_date: string; next_adjust: { lighter?: boolean; note?: string } | null; plans: { title: string; duration_weeks: number | null } | null };
type PW = { id: string; plan_id: string; week: number; day: number | null; position: number; title: string };
type CheckIn = { week_start: string; submitted_at: string | null; sleep_quality: number | null; energy: number | null; stress: number | null; soreness: number | null; motivation: number | null; struggles: string };
type Rec = { exercise_name: string; metric: string; value: number; achieved_at: string };
type Data = { now: number; link: Link_; upcoming: Session[]; recent: Session[]; assigns: Assign[]; pws: PW[]; links: { id: string; plan_workout_id: string | null; status: string }[]; checkin: CheckIn | null; records: Rec[]; screening: Screening };

export default function Page() {
  const tx = useT();
  return <Suspense fallback={<p className="text-muted">{tx('Loading athlete…')}</p>}><AthleteView /></Suspense>;
}

function AthleteView() {
  const tx = useT();
  const id = useSearchParams().get('id') ?? '';
  const [d, setD] = useState<Data | null>(null);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [v, setV] = useState(0);
  const [openPlan, setOpenPlan] = useState<string | null>(null);   // the program whose workouts are shown
  const asked = useSearchParams().get('tab');
  const [tab, setTab] = useState<TabId>(TABS.some(([k]) => k === asked) ? (asked as TabId) : 'overview');
  // the tab goes into the address, so a link or a reload opens the same tab
  const pick = (t: TabId) => {
    setTab(t);
    const u = new URL(window.location.href); u.searchParams.set('tab', t);
    window.history.replaceState(window.history.state, '', u);
  };

  useEffect(() => {
    let live = true;
    (async () => {
      const { data: link, error } = await supabase.from('coach_athletes')
        .select(`id, status, started_on, goals, athletes(id, user_id, first_name, last_name, email, phone, birth_date, height_cm, ${SPORT_COLUMNS})`)
        .eq('id', id).maybeSingle();
      if (!live) return;
      if (error || !link?.athletes) return setError(tr('This athlete could not be found.'));
      const a = (link as unknown as Link_).athletes.id;
      const now = new Date().toISOString();
      const [up, rec, as, ci, pr, ln, hs] = await Promise.all([
        supabase.from('workouts').select('id, title, kind, status, scheduled_at, planned_minutes').eq('athlete_id', a).eq('status', 'planned').gte('scheduled_at', now).order('scheduled_at').limit(5),
        supabase.from('workouts').select('id, title, kind, status, scheduled_at, planned_minutes, rpe, feeling, pain_area, pain_level').eq('athlete_id', a).in('status', ['completed', 'skipped']).order('scheduled_at', { ascending: false }).limit(6),
        supabase.from('plan_assignments').select('id, plan_id, start_date, minutes, next_adjust, plans(title, duration_weeks)').eq('athlete_id', a).eq('status', 'active'),
        supabase.from('check_ins').select('week_start, submitted_at, sleep_quality, energy, stress, soreness, motivation, struggles').eq('coach_athlete_id', id).order('week_start', { ascending: false }).limit(1).maybeSingle(),
        supabase.from('personal_records').select('exercise_name, metric, value, achieved_at').eq('athlete_id', a).eq('metric', 'e1rm').order('achieved_at', { ascending: false }).limit(40),
        supabase.from('workouts').select('id, plan_workout_id, status').eq('athlete_id', a).not('plan_workout_id', 'is', null).order('scheduled_at'),
        supabase.from('health_screenings').select(SCREENING_COLUMNS).eq('athlete_id', a).maybeSingle(),
      ]);
      const assigns = (as.data ?? []) as unknown as Assign[];
      const pws = assigns.length ? ((await supabase.from('plan_workouts').select('id, plan_id, week, day, position, title').in('plan_id', assigns.map((x) => x.plan_id))).data ?? []) as PW[] : [];
      const seen = new Set<string>();
      const records = ((pr.data ?? []) as Rec[]).filter((r) => !seen.has(r.exercise_name) && !!seen.add(r.exercise_name)).slice(0, 6);
      if (live) setD({ now: Date.now(), link: link as unknown as Link_, upcoming: (up.data ?? []) as Session[], recent: (rec.data ?? []) as Session[], assigns, pws: pws.sort(byProgramOrder), links: ln.data ?? [], checkin: (ci.data as CheckIn | null) ?? null, records, screening: (hs.data as unknown as Screening) ?? null });
    })();
    return () => { live = false; };
  }, [id, v]);

  if (error) return <p role="alert" className="text-danger">{error} <Link href="/app/athletes" className="underline">{tx('Back to athletes')}</Link></p>;
  if (!d) return <p className="text-muted">{tx('Loading athlete…')}</p>;
  const a = d.link.athletes;
  const name = `${a.first_name} ${a.last_name}`.trim();
  const age = a.birth_date ? Math.floor((d.now - Date.parse(a.birth_date)) / (365.25 * 864e5)) : null;
  const today = isoDay(new Date(d.now));

  return (
    <>
      <title>{`${name} · ${tx('Trainbord')}`}</title>
      <Link href="/app/athletes" className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline">{tx('← Athletes')}</Link>
      <header className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[clamp(40px,5vw,56px)]">{name}</h1>
          <p className="mt-1 text-muted">
            {[a.sport && sportsLabel(a), a.level && levelLabel(a.level), age != null && tr('{n} years', { n: age }), a.height_cm && `${a.height_cm} cm`].filter(Boolean).join(' · ') || tx('No sport profile yet')}
          </p>
          <p className="mt-1 text-sm text-muted">{[a.email, a.phone, !a.user_id && tx('not connected yet')].filter(Boolean).join(' · ')}</p>
          <ClientCoaches link={d.link.id} athleteId={a.id} />
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/app/calendar" className="btn btn-primary">{tx('Plan a session')}</Link>
          <Link href={`/app/progress?c=${d.link.id}`} className="btn btn-quiet">{tx('Progress')}</Link>
          <Link href={`/app/month?c=${d.link.id}`} className="btn btn-quiet">{tx('Monthly overview')}</Link>
          <Link href={`/app/week?c=${d.link.id}`} className="btn btn-quiet">{tx('Week overview')}</Link>
          {a.user_id && <Link href={`/app/messages?c=${d.link.id}`} className="btn btn-quiet">{tx('Message')}</Link>}
        </div>
      </header>

      <Tabs tab={tab} onTab={pick} />

      {/* every panel stays mounted, so a half-written note or profile is still there after switching tabs */}
      <div role="tabpanel" id="p-overview" aria-labelledby="t-overview" hidden={tab !== 'overview'} className="mt-8">
        <TodayWorkout athleteId={a.id} name={a.first_name} onOther={() => { pick('training'); setOpenPlan(d.assigns[0]?.id ?? null); }}
          next={(() => { const as = d.assigns.find((x) => x.start_date <= today) ?? d.assigns[0]; const n = as && programProgress(d.pws.filter((w) => w.plan_id === as.plan_id), d.links).next; return as && n ? { assignment: as, program: as.plans?.title ?? '', workout: n, weeks: as.plans?.duration_weeks ?? null } : null; })()} />
        <Overview d={d} today={today} first={a.first_name} onTab={pick} />
      </div>

      <div role="tabpanel" id="p-training" aria-labelledby="t-training" hidden={tab !== 'training'} className="mt-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_380px]">
          <div className="min-w-0 space-y-10">
          <section aria-labelledby="h-prog">
            <h2 id="h-prog" className="text-[28px]">{tx('Program')}</h2>
            {msg && <p role="status" className="mt-2 text-sm text-turf">{msg}</p>}
            {!d.assigns.length ? <p className="mt-3 text-muted">{tx('No program assigned. Assign one from Programs.')}</p> : d.assigns.map((as) => {
              const pr = programProgress(d.pws.filter((w) => w.plan_id === as.plan_id), d.links);
              const wk = programWeek(as.start_date, today, as.plans?.duration_weeks ?? null);
              const pct = pr.total ? Math.round((pr.done / pr.total) * 100) : 0;
              return (
                <article key={as.id} className="mt-4 rounded-lg border border-line bg-surface p-5">
                  <button type="button" aria-expanded={openPlan === as.id} aria-controls={`prog-${as.id}`} onClick={() => setOpenPlan(openPlan === as.id ? null : as.id)}
                    className="flex w-full items-baseline justify-between gap-4 text-left text-xl font-semibold underline-offset-4 hover:underline">{exText(as.plans?.title)}
                    <span aria-hidden="true" className={`text-muted transition-transform ${openPlan === as.id ? 'rotate-90' : ''}`}>›</span></button>
                  <p className="mt-1 text-sm text-muted">
                    {wk === 0 ? tr('Starts {d}', { d: fmt(as.start_date) }) : as.plans?.duration_weeks ? tr('Week {w} of {n}', { w: Math.min(wk, as.plans.duration_weeks), n: as.plans.duration_weeks }) : tr('Week {w}', { w: wk })} · {pr.done} {tx('of')}{' '}{pr.total} {tx('done')}{pr.planned ? `, ${tr('{n} planned', { n: pr.planned })}` : ''}
                  </p>
                  <div className="mt-3 h-1.5 rounded-full bg-raised" aria-hidden="true"><div className="h-full rounded-full bg-turf" style={{ width: `${pct}%` }} /></div>
                  <p className="mt-3 text-sm">{pr.next ? <>{tx('Next:')}{' '}<span className="font-semibold">{[`${tx('Week')} ${pr.next.week}`, pr.next.day && tx(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][pr.next.day - 1]), exText(pr.next.title)].filter(Boolean).join(' · ')}</span></> : tx('All workouts are done or planned.')}</p>
                  {as.next_adjust?.lighter && <p className="mt-2 text-sm text-muted">{tx('The next workout')}{' '}{a.first_name} {tx('plans will be lighter.')}</p>}
                  <button type="button" aria-expanded={openPlan === as.id} aria-controls={`prog-${as.id}`} onClick={() => setOpenPlan(openPlan === as.id ? null : as.id)}
                    className="btn btn-quiet mt-4 min-h-10">{openPlan === as.id ? tx('Hide the workouts') : tx('View the workouts')}</button>
                  <div id={`prog-${as.id}`}>
                    {openPlan === as.id && <AthleteProgram client={{ assignment: as.id, athlete: a.id, name: a.first_name }} onChange={() => setV((x) => x + 1)} planId={as.plan_id} minutes={as.minutes} startWeek={pr.next?.week ?? 1} state={pr.state}
                      sessions={new Map(d.links.filter((l) => l.plan_workout_id).map((l) => [l.plan_workout_id!, l.id]))} />}
                  </div>
                  <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line pt-3">
                    <ShiftProgram assignmentId={as.id} startDate={as.start_date} onDone={() => setV((x) => x + 1)} />
                    <LightenNext athleteId={a.id} name={a.first_name} className="text-sm underline underline-offset-4" onDone={(m) => { setMsg(m); setV((x) => x + 1); }} />
                  </div>
                </article>
              );
            })}
            <ShowProgramSwitch athleteId={a.id} name={a.first_name} />
          </section>

          <Sessions title={tx('Coming up')} empty={tx('Nothing planned.')} list={d.upcoming} />
          <Sessions title={tx('Recently')} empty={tx('No finished sessions yet.')} list={d.recent} />
          </div>
          <div className="min-w-0 space-y-10">
          <CoachHomework athleteId={a.id} name={a.first_name} />
          <section aria-labelledby="h-passes">
            <h2 id="h-passes" className="text-[28px]">{tx('Session passes')}</h2>
            <div className="mt-4"><CoachPasses athleteId={a.id} name={a.first_name} /></div>
          </section>

          <section aria-labelledby="h-sug">
            <h2 id="h-sug" className="text-[28px]">{tx('Programs that fit')}</h2>
            <p className="mt-1 mb-4 text-sm text-muted">{tx('From the catalogue, by sport, goal, level and training days.')}</p>
            <ProgramSuggestions profile={a} coach />
          </section>
          </div>
        </div>
      </div>

      <div role="tabpanel" id="p-progress" aria-labelledby="t-progress" hidden={tab !== 'progress'} className="mt-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_380px]">
          <div className="min-w-0 space-y-10 [&>section:first-child]:mt-0">
          <Goals athleteId={a.id} self={false} name={a.first_name} />
          <section aria-labelledby="h-rec">
            <h2 id="h-rec" className="text-[28px]">{tx('Strength records')}</h2>
            {!d.records.length ? <p className="mt-3 text-muted">{tx('Records appear once sets are logged.')}</p> : (
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {d.records.map((r) => (
                  <li key={r.exercise_name} className="rounded-lg border border-line bg-surface p-4">
                    <p className="figure text-3xl">{comma(r.value)} {tx('kg')}</p>
                    <p className="mt-1 font-semibold">{exName(r.exercise_name)}</p>
                    <p className="text-sm text-muted">{tx('Estimated 1RM ·')}{' '}{fmt(r.achieved_at)}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <Link href={`/app/progress?c=${d.link.id}`} className="btn btn-quiet">{tx('Open the full progress page')}</Link>
          </div>
          <div className="min-w-0 space-y-10">
          <Assessments link={id} athleteId={a.id} name={a.first_name} />
          </div>
        </div>
      </div>

      <div role="tabpanel" id="p-checkins" aria-labelledby="t-checkins" hidden={tab !== 'checkins'} className="mt-8 max-w-2xl">
          <section aria-labelledby="h-ci">
            <h2 id="h-ci" className="text-[28px]">{tx('Latest check-in')}</h2>
            {!d.checkin?.submitted_at ? <p className="mt-3 text-muted">{tx('No check-in submitted yet.')}</p> : (
              <div className="mt-4 rounded-lg border border-line bg-surface p-5">
                <p className="text-sm text-muted">{tx('Week of')}{' '}{fmt(d.checkin.week_start)}</p>
                <dl className="mt-3 grid grid-cols-5 gap-2 text-center">
                  {([[tx('Sleep'), d.checkin.sleep_quality], [tx('Energy'), d.checkin.energy], [tx('Stress'), d.checkin.stress], [tx('Sore'), d.checkin.soreness], [tx('Drive'), d.checkin.motivation]] as const).map(([k, v]) => (
                    <div key={k}><dd className="figure text-2xl">{v ?? '–'}</dd><dt className="text-xs text-muted">{tx(k)}</dt></div>
                  ))}
                </dl>
                {d.checkin.struggles && <p className="mt-4 text-sm">{d.checkin.struggles}</p>}
                <Link href="/app/check-ins" className="mt-4 inline-block text-sm underline underline-offset-4">{tx('All check-ins')}</Link>
              </div>
            )}
          </section>
      </div>

      <div role="tabpanel" id="p-notes" aria-labelledby="t-notes" hidden={tab !== 'notes'} className="mt-8 max-w-2xl">
          <CoachNotes athleteId={a.id} />
      </div>

      <div role="tabpanel" id="p-intake" aria-labelledby="t-intake" hidden={tab !== 'intake'} className="mt-8">
        <CoachIntakeLink link={id} athleteId={a.id} name={a.first_name} />
        <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-2">
          <div className="min-w-0 space-y-10">
          <IntakeAnswers link={id} athleteId={a.id} name={a.first_name} />
          </div>
          <div className="min-w-0 space-y-10">
          <section aria-labelledby="h-sport">
            <h2 id="h-sport" className="text-[28px]">{tx('Sport profile')}</h2>
            <div className="mt-4 rounded-lg border border-line bg-surface p-5">
              <p className="mb-4 text-sm text-muted">{tx('Fill this in together at the intake. {n} can change it later in the settings.', { n: a.first_name })}</p>
              <SportProfileForm athleteId={a.id} initial={a} coach />
            </div>
            <h3 className="mt-8 text-xl">{tx('Places to train')}</h3>
            <p className="mb-3 text-sm text-muted">{tx('Save per place what material is there. In a workout, exercises that are not possible there are marked, with others to choose from.')}</p>
            <Places athleteId={a.id} />
          </section>

          <section aria-labelledby="h-hs">
            <h2 id="h-hs" className="text-[28px]">{tx('Health check')}</h2>
            <CoachHealthCheck athleteId={a.id} screening={d.screening} onSaved={(screening) => setD((cur) => (cur ? { ...cur, screening } : cur))} />
            {d.screening?.any_yes && !d.screening.doctor_ok && <p className="mt-3 text-sm">{tx('Ask')}{' '}{a.first_name} {tx('to talk to their doctor before training harder. A yes is a reason to check, not a diagnosis.')}</p>}
          </section>
          </div>
        </div>
      </div>
    </>
  );
}

const TABS = [['overview', 'Overview'], ['training', 'Training'], ['progress', 'Progress'], ['checkins', 'Check-ins'], ['notes', 'Notes'], ['intake', 'Intake']] as const;
type TabId = (typeof TABS)[number][0];

function Tabs({ tab, onTab }: { tab: TabId; onTab: (t: TabId) => void }) {
  const tx = useT();
  // arrow keys move between tabs, as people expect from a tab list
  const key = (e: React.KeyboardEvent, i: number) => {
    const n = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? TABS.length - 1 : null;
    if (n == null) return;
    e.preventDefault();
    const t = TABS[(n + TABS.length) % TABS.length][0];
    onTab(t);
    document.getElementById(`t-${t}`)?.focus();
  };
  return (
    <div role="tablist" aria-label={tx('Client sections')} className="mt-8 -mx-1 flex gap-1 overflow-x-auto border-b border-line px-1">
      {TABS.map(([k, label], i) => (
        <button key={k} id={`t-${k}`} type="button" role="tab" aria-selected={tab === k} aria-controls={`p-${k}`} tabIndex={tab === k ? 0 : -1}
          onClick={() => onTab(k)} onKeyDown={(e) => key(e, i)}
          className={`-mb-px min-h-11 shrink-0 border-b-2 px-3 text-sm font-semibold transition-colors ${tab === k ? 'border-ink text-ink' : 'border-transparent text-muted hover:text-ink'}`}>
          {tx(label)}
        </button>
      ))}
    </div>
  );
}

function Card({ label, to, onTab, children }: { label: string; to: TabId; onTab: (t: TabId) => void; children: React.ReactNode }) {
  const tx = useT();
  return (
    <button type="button" onClick={() => onTab(to)} className="block rounded-lg border border-line bg-surface p-5 text-left transition-colors hover:border-muted">
      <span className="block text-sm text-muted">{tx(label)}</span>
      <span className="mt-1 block">{children}</span>
    </button>
  );
}

// The first look: where the client stands, in four short answers, each leading to the tab with the detail.
function Overview({ d, today, first, onTab }: { d: Data; today: string; first: string; onTab: (t: TabId) => void }) {
  const tx = useT();
  const as = d.assigns[0];
  const pr = as ? programProgress(d.pws.filter((w) => w.plan_id === as.plan_id), d.links) : null;
  const last = d.recent.find((s) => s.status === 'completed');
  const pain = d.recent.find((s) => s.status === 'completed' && (s.pain_level ?? 0) > 0);
  return (
    <>
      {pain && <p role="note" className="mb-6 rounded-lg border border-danger/40 bg-surface px-4 py-3 text-sm"><span className="font-semibold text-danger">{tx('{n} reported pain', { n: first })}</span> {tx('after {s} on {d}.', { s: pain.title, d: pain.scheduled_at ? fmt(pain.scheduled_at) : '' })} {tx('Check in before the next session.')}</p>}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card onTab={onTab} label={tx('Program')} to="training">
          {as && pr ? <><span className="block font-semibold">{exText(as.plans?.title ?? '')}</span><span className="text-sm text-muted">{tx('{a} of {b} done', { a: pr.done, b: pr.total })}{programWeek(as.start_date, today, as.plans?.duration_weeks ?? null) === 0 ? ` · ${tx('starts {d}', { d: fmt(as.start_date) })}` : ''}</span></>
            : <span className="font-semibold">{tx('No program yet')}</span>}
        </Card>
        <Card onTab={onTab} label={tx('Next session')} to="training">
          {d.upcoming[0] ? <><span className="block truncate font-semibold">{tx(d.upcoming[0].title)}</span><span className="text-sm text-muted">{d.upcoming[0].scheduled_at ? fmt(d.upcoming[0].scheduled_at) : ''}</span></>
            : <span className="font-semibold">{tx('Nothing planned')}</span>}
        </Card>
        <Card onTab={onTab} label={tx('Last session')} to="training">
          {last ? <><span className="block truncate font-semibold">{exText(last.title)}</span><span className="text-sm text-muted">{last.scheduled_at ? fmt(last.scheduled_at) : ''}</span></>
            : <span className="font-semibold">{tx('None yet')}</span>}
        </Card>
        <Card onTab={onTab} label={tx('Latest check-in')} to="checkins">
          {d.checkin?.submitted_at ? <><span className="block font-semibold">{tx('Week of {d}', { d: fmt(d.checkin.week_start) })}</span><span className="text-sm text-muted">{tx('Energy {e} · Sleep {s}', { e: d.checkin.energy ?? '–', s: d.checkin.sleep_quality ?? '–' })}</span></>
            : <span className="font-semibold">{tx('None yet')}</span>}
        </Card>
      </div>
    </>
  );
}

function Sessions({ title, empty, list }: { title: string; empty: string; list: Session[] }) {
  const tx = useT();
  return (
    <section>
      <h2 className="text-[28px]">{tx(title)}</h2>
      {!list.length ? <p className="mt-3 text-muted">{empty}</p> : (
        <ul className="mt-4 divide-y divide-line rounded-lg border border-line bg-surface">
          {list.map((s) => (
            <li key={s.id}>
              <Link href={`/app/workout?id=${s.id}`} className="flex items-center gap-4 px-5 py-3.5 hover:bg-raised">
                <span className={`h-9 w-1 shrink-0 rounded-full ${kindBar[s.kind]}`} aria-hidden="true" />
                <span className="w-28 shrink-0 text-sm tabular-nums text-muted">{s.scheduled_at ? fmt(s.scheduled_at) : '–'}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{exText(s.title)}</span>
                  {s.status === 'completed' && s.rpe !== undefined && (
                    <span className={`block truncate text-sm ${(s.pain_level ?? 0) > 0 ? 'font-semibold text-danger' : 'text-muted'}`}>
                      {feedbackLine({ rpe: s.rpe == null ? null : Number(s.rpe), feeling: s.feeling ?? null, pain_area: s.pain_area ?? '', pain_level: s.pain_level ?? null }) || tx('Not rated')}
                    </span>
                  )}
                </span>
                <span className="text-sm text-muted">{s.status === 'skipped' ? tx('Skipped') : s.status === 'completed' ? tx('Done') : tr('{n} min', { n: s.planned_minutes })}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

const fmt = (d: string) => new Date(d.length === 10 ? `${d}T12:00` : d).toLocaleDateString(dateLocale(), { weekday: 'short', day: 'numeric', month: 'short' });

/** On the Intake tab: the coach's own intake (goal, background, health, what you agree), done or still to do. */
function CoachIntakeLink({ link, athleteId, name }: { link: string; athleteId: string; name: string }) {
  const tx = useT();
  const [done, setDone] = useState<{ id: string; held_on: string } | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    supabase.from('coach_assessments').select('id, held_on').eq('athlete_id', athleteId).eq('kind', 'intake').order('held_on', { ascending: false }).limit(1).maybeSingle()
      .then(({ data }) => { if (live) setDone(data ?? null); });
    return () => { live = false; };
  }, [athleteId]);
  if (done === undefined) return null;
  return (
    <section aria-labelledby="h-coach-intake" className="rounded-lg border border-line bg-surface p-5">
      <h2 id="h-coach-intake" className="text-[28px]">{tx('Your intake')}</h2>
      <p className="mt-1 max-w-[65ch] text-sm text-muted">{tx('Goal, background, health check, eating and drinking, life around training and what you agree: you fill it in together with {n}. It saves as you type.', { n: name })}</p>
      <div className="mt-3">
        {done
          ? <Link href={`/app/athletes/assess?id=${link}&a=${done.id}`} className="btn btn-primary">{tx('Open the intake')}</Link>
          : <Link href={`/app/athletes/assess?id=${link}&kind=intake`} className="btn btn-primary">{tx('Fill in the intake')}</Link>}
      </div>
    </section>
  );
}


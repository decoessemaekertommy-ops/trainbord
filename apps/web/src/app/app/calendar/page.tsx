'use client';
import { exText } from '@/lib/i18n/exercises';
import { t as tr, useT, dateLocale } from '@/lib/i18n';
import { closedTitle, myCoached } from '@/lib/coached';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';
import { byProgramOrder } from '@trainbord/core/progress';
import { ClassForm, ClassesView } from '@/components/classes-view';
import { CatchUp } from '@/components/catch-up';
import { Modal } from '@/components/modal';
import { type AthleteOption, formatLabel, fullName, isoDay, kindBorder, myAthletes, waNumber } from '@/lib/data';
import { type PlanWorkout, planProgramWorkout, sessionFor, suggestedDay, withDates } from '@/lib/program';
import { myAthleteId } from '@/lib/nutrition';
import { useRole } from '@/lib/role';
import { readCache, writeCache } from '@/lib/cache';
import { workingCompany } from '@/lib/company';
import { supabase, userId } from '@/lib/supabase';
import { friendly } from '@/lib/errors';
import { toast } from '@/lib/toast';
import { Session, Cls, Unit, Todo, Mine, Template, PlanRow, Assign, Programs, Ev, PX, HOURS, SEL, monday, addDays, hhmm, status, lanes, units, who, DoneLink } from './shared';
import { PlanDialog } from './plan-dialog';
import { SessionDialog } from './session-dialog';
import { type Busy, type Load, clash, loadOf, nextDay, tooClose } from '@trainbord/core/rest';
import { OwnPlanDialog } from './own-plan-dialog';

// Same agenda as the original Trainbord app: 24-hour week grid that opens around the current hour,
// tap an empty hour to plan, overlapping sessions side by side, a list per day on phones, reminders for tomorrow.
// Coaches see everything they planned; athletes see the same sessions (their own rows), live.
// Athletes also see their program: open program workouts sit on their suggested day until the athlete plans them
// at a moment that suits them. PT, duo and group sessions are planned by the coach only; group classes are
// published on the coach's Classes page and booked by the athletes from the Classes popup here (or by tapping a
// dashed class block); booked classes show up here like any session.

export default function Page() {
  const tx = useT();
  return <Suspense fallback={<p className="text-muted">{tx('Loading calendar…')}</p>}><Calendar /></Suspense>;
}

function Calendar() {
  const tx = useT();
  const coach = useRole() === 'coach';
  const router = useRouter();
  const params = useSearchParams();
  const w = params.get('w');
  const mon = monday(w ? new Date(`${w}T12:00`) : new Date());
  const monKey = isoDay(mon);
  const days = Array.from({ length: 7 }, (_, i) => addDays(mon, i));
  const [sessions, setSessions] = useState<Session[] | null>(null);
  const [classes, setClasses] = useState<Cls[]>([]);
  const [askRest, setAskRest] = useState<{ title: string; close: string; day: string; better: string | null; go: (d: string) => void } | null>(null);
  const [mine, setMine] = useState<Mine | null>(null);           // athlete: their programs
  const [showOwn, setShowOwn] = useState(false);                // coach: also show the athletes' own training
  const [planOwn, setPlanOwn] = useState<{ at: string; todo?: Todo } | null>(null);   // athlete plans a program workout
  const [tomorrow, setTomorrow] = useState<Session[]>([]);
  const [athletes, setAthletes] = useState<AthleteOption[]>([]);
  const [programs, setPrograms] = useState<Programs>({ plans: [], templates: [], assigns: [], links: [] });
  const [error, setError] = useState('');
  const [planAt, setPlanAt] = useState<string | null>(null);   // 'YYYY-MM-DDTHH:MM' when the plan dialog is open
  const [savedPick, setSavedPick] = useState(() => params.get('saved') ?? '');   // ?saved=<id>: plan that saved workout
  const [open, setOpen] = useState<Unit | null>(null);
  // a planned session being dragged to another moment: mouse (move a few pixels) or finger (hold, then move)
  const drag = useRef<{ u?: Unit; t?: Todo; key: string; len: number; grabPx: number; x: number; y: number; active: boolean; timer: number; touch: boolean } | null>(null);
  const [ghost, setGhost] = useState<{ key: string; day: string; mins: number; len: number } | null>(null);
  const ghostRef = useRef<typeof ghost>(null);
  const dragged = useRef(false);   // swallow the click that follows a drag
  // after a drag: a toast says where it went, or why it could not
  const [v, setV] = useState(0);
  const [showClasses, setShowClasses] = useState(() => params.get('classes') === '1');   // ?classes=1 opens the classes panel (links from messages)
  const [focusClass, setFocusClass] = useState(() => params.get('class') ?? '');       // a class to show first in the panel
  const [classAt, setClassAt] = useState<Date | null>(null);                             // coach: a new class at this hour
  const reload = () => setV((x) => x + 1);
  const scroller = useRef<HTMLDivElement>(null);
  const dayScroller = useRef<HTMLDivElement>(null);       // phone
  const dayScrollerWide = useRef<HTMLDivElement>(null);   // larger screens, after clicking a date
  // the day shown in the day view: on phones always, on larger screens after clicking a date in the week
  const [selPick, setSelPick] = useState<string | null>(null);
  const [dayMode, setDayMode] = useState(false);
  const [view, setView] = useState<'list' | 'hours'>(() => { try { return localStorage.getItem('tb-cal-view') === 'hours' ? 'hours' : 'list'; } catch { return 'list'; } });
  const pickView = (k: 'list' | 'hours') => { setView(k); try { localStorage.setItem('tb-cal-view', k); } catch { /* this visit only */ } };
  const [now, setNow] = useState(() => Date.now());   // moves the 'now' line every minute
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 60e3); return () => clearInterval(t); }, []);

  useEffect(() => {
    let live = true;
    (async () => {
      // the week as it was last time, at once; fresh data replaces it a moment later
      const ck = `cal:${coach ? 'c' : 'own'}:${monKey}:${showOwn ? 1 : 0}`;
      const had = readCache<{ s: Session[]; c: Cls[]; t: Session[] }>(ck);
      if (had) { setSessions(had.s); setClasses(had.c); setTomorrow(had.t); }
      // coach: everything they planned; athlete: their own sessions, whoever planned them
      const [col, id] = coach ? ['coach_id', await userId()] : ['athlete_id', await myAthleteId().catch(() => '')];
      // a coach in more than one company sees the company they work in now (and their own training)
      const co = coach ? await workingCompany() : null;
      const mine = coach ? null : await userId();   // a coach looking at their own training: not the classes they give themselves
      const from = new Date(`${monKey}T00:00`);
      const t0 = new Date(); t0.setHours(0, 0, 0, 0); const tm = addDays(t0, 1);
      let wq = supabase.from('workouts').select(SEL).eq(col, id).gte('scheduled_at', from.toISOString()).lt('scheduled_at', addDays(from, 7).toISOString());
      if (coach && !showOwn) wq = wq.neq('format', 'self');
      if (co) wq = wq.or(`company_id.eq.${co},company_id.is.null`);
      const [week, tom, cls] = await Promise.all([
        wq.order('scheduled_at'),
        coach ? (co ? supabase.from('workouts').select(SEL).eq('company_id', co) : supabase.from('workouts').select(SEL)).eq(col, id).neq('format', 'self').eq('status', 'planned').gte('scheduled_at', tm.toISOString()).lt('scheduled_at', addDays(tm, 1).toISOString()).order('scheduled_at')
          : Promise.resolve({ data: [] }),
        // classes: the coach's own; for an athlete the classes of their coaches (row-level security decides)
        (co ? supabase.from('group_classes').select('id, format, title, starts_at, ends_at, location, capacity, booked, info').eq('company_id', co)
          : mine ? supabase.from('group_classes').select('id, format, title, starts_at, ends_at, location, capacity, booked, info').neq('coach_id', mine)
          : supabase.from('group_classes').select('id, format, title, starts_at, ends_at, location, capacity, booked, info'))
          .gte('starts_at', from.toISOString()).lt('starts_at', addDays(from, 7).toISOString()).order('starts_at'),
      ]);
      if (!live) return;
      if (week.error) setError(tr('The calendar could not be loaded. Reload the page to try again.'));
      const fresh = { s: ((week.data as unknown as Session[] | null) ?? []).map(closedTitle), c: (cls.data as Cls[] | null) ?? [], t: (tom.data as unknown as Session[] | null) ?? [] };
      if (!week.error) writeCache(ck, fresh);
      setSessions(fresh.s); setClasses(fresh.c); setTomorrow(fresh.t);
    })();
    return () => { live = false; };
  }, [monKey, v, coach, showOwn]);

  // athlete: active programs, their workouts and which of them are planned or done
  useEffect(() => {
    if (coach) return;
    let live = true;
    (async () => {
      const had = readCache<Mine>('cal:own');
      if (had) setMine(had);
      // only their own programs: a coach may also read those of their clients, and these are not their training
      const me = await myAthleteId().catch(() => '');
      if (!me) { if (live) setMine({ assigns: [], workouts: [], linked: [] }); return; }
      const [{ data: assigns }, own] = await Promise.all([supabase.from('plan_assignments').select('id, plan_id, start_date, assigned_by, days, minutes, plans(title, duration_weeks)').eq('athlete_id', me).eq('status', 'active'), myCoached()]);
      const list = ((assigns ?? []) as Mine['assigns']).filter((a) => !own.programs.some((x) => x.id === a.id));   // a program the coach keeps closed is not theirs to plan
      if (!list.length) { if (live) setMine({ assigns: [], workouts: [], linked: [] }); return; }
      const [w, l] = await Promise.all([
        supabase.from('plan_workouts').select('id, plan_id, week, day, position, title, kind, est_minutes, notes').in('plan_id', list.map((a) => a.plan_id)),
        supabase.from('workouts').select('id, plan_workout_id, assignment_id, status, scheduled_at').in('assignment_id', list.map((a) => a.id)),
      ]);
      const fresh: Mine = { assigns: list, workouts: ((w.data ?? []) as (PlanWorkout & { plan_id: string })[]).sort(byProgramOrder), linked: (l.data ?? []) as Mine['linked'] };
      writeCache('cal:own', fresh);
      if (live) setMine(fresh);
    })();
    return () => { live = false; };
  }, [coach, v]);

  // the coach's and the athlete's calendars are the same rows: changes on either side show up live
  useEffect(() => {
    const ch = supabase.channel('calendar')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'workouts' }, () => setV((x) => x + 1))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'group_classes' }, () => setV((x) => x + 1)).subscribe();
    return () => { supabase.removeChannel(ch); };
  }, []);

  // coach: athletes, programs, who follows which program and which program sessions exist (reloaded after planning)
  useEffect(() => {
    if (!coach) return;
    let live = true;
    (async () => {
      const me = await userId();
      const list = await myAthletes();
      const ids = list.map((a) => a.athlete);
      const [plans, tpls, assigns, links] = await Promise.all([
        supabase.from('plans').select('id, title, duration_weeks').eq('owner_id', me).is('archived_at', null).order('title'),
        // my program workouts and saved workouts, plus the saved workouts colleagues shared (the database decides which)
        supabase.from('plan_workouts').select('id, plan_id, week, day, position, title, kind, est_minutes, saved, owner_id').or(`owner_id.eq.${me},and(plan_id.is.null,company_id.not.is.null)`),
        supabase.from('plan_assignments').select('id, athlete_id, plan_id, start_date').eq('status', 'active').in('athlete_id', ids).order('start_date'),
        supabase.from('workouts').select('athlete_id, plan_workout_id, status').in('athlete_id', ids).not('plan_workout_id', 'is', null),
      ]);
      if (!live) return;
      setAthletes(list);
      setPrograms({
        plans: (plans.data as PlanRow[] | null) ?? [], templates: ((tpls.data as Template[] | null) ?? []).sort(byProgramOrder),
        assigns: (assigns.data as Assign[] | null) ?? [], links: (links.data as DoneLink[] | null) ?? [],
      });
    })();
    return () => { live = false; };
  }, [coach, v]);

  // open around a useful hour: one hour before now in the current week, otherwise 07:00
  useEffect(() => {
    const thisWeek = isoDay(monday(new Date())) === monKey;
    if (scroller.current) scroller.current.scrollTop = (thisWeek ? Math.max(0, new Date().getHours() - 1) : 7) * PX;
  }, [monKey]);

  const today = isoDay(new Date(now));
  // athlete: program workouts not planned yet, on the day they fall on by default
  const todos: Todo[] = [];
  for (const a of mine?.assigns ?? []) {
    const ws = withDates(a, (mine!.workouts as (PlanWorkout & { plan_id: string })[]).filter((w) => w.plan_id === a.plan_id));
    const by = sessionFor(mine!.linked.filter((l) => l.assignment_id === a.id));
    // a workout to plan never sits on or before the day an earlier workout of the program is planned or done:
    // planning last week's strength session for today pushes this week's one to tomorrow, so the same title
    // does not show up twice on one day
    let floor = '', last: Load[] = [];
    for (const pw of ws) {
      const s = by.get(pw.id);
      if (s) {
        if (s.status !== 'skipped' && s.scheduled_at) { const d = isoDay(new Date(s.scheduled_at)); if (d > floor) { floor = d; last = loadOf(pw); } }
        continue;
      }
      let day = isoDay(suggestedDay(a.start_date, pw));
      if (floor && day <= floor) day = isoDay(addDays(new Date(`${floor}T12:00`), clash(last, loadOf(pw)) ? 2 : 1));   // moved along: with a rest day when it trains the same muscles
      todos.push({ a, pw, plan: exText(a.plans?.title ?? 'Program'), day });
      floor = day; last = loadOf(pw);
    }
  }
  // what is planned, done lately or still to plan, with what it asks of the body; `but`: the workout that looks for a day
  const since = isoDay(addDays(new Date(`${today}T12:00`), -3)), byId = new Map((mine?.workouts ?? []).map((w) => [w.id, w]));
  const busyBut = (but?: string): Busy[] => [
    ...(mine?.linked ?? []).filter((l) => l.scheduled_at && l.plan_workout_id !== but && l.status !== 'skipped' && isoDay(new Date(l.scheduled_at)) >= (l.status === 'completed' ? since : today))
      .map((l) => { const w = byId.get(l.plan_workout_id ?? ''); return { day: isoDay(new Date(l.scheduled_at!)), title: w?.title, load: w ? loadOf(w) : [] }; }),
    ...todos.filter((t) => t.pw.id !== but && t.day >= today).map((t) => ({ day: t.day, title: t.pw.title, load: loadOf(t.pw) })),
  ];
  const behind = todos.filter((t) => t.day < monKey);
  const todoOn = (key: string) => todos.filter((t) => t.day === key);
  const progressOf = (a: Mine['assigns'][number]) => {
    const ws = (mine?.workouts as (PlanWorkout & { plan_id: string })[] | undefined ?? []).filter((w) => w.plan_id === a.plan_id);
    const by = sessionFor((mine?.linked ?? []).filter((l) => l.assignment_id === a.id));
    return { total: ws.length, done: ws.filter((w) => by.get(w.id)?.status === 'completed').length, planned: ws.filter((w) => ['planned', 'in_progress'].includes(by.get(w.id)?.status ?? '')).length, skipped: ws.filter((w) => by.get(w.id)?.status === 'skipped').length };
  };
  const todoChip = (t: Todo) => (
    <button key={t.pw.id} type="button" onClick={() => { if (!dragged.current) setPlanOwn({ at: `${t.day < today ? today : t.day}T18:00`, todo: t }); }}
      onPointerDown={(ev) => startDrag(ev, { t })} onContextMenu={(ev) => ev.preventDefault()}
      aria-label={tr('Not planned yet: {p}, {w}. Choose when, or drag it onto an hour.', { p: t.plan, w: tx(t.pw.title) })}
      className={`block w-full cursor-grab select-none rounded-md border border-dashed border-line px-2 py-1 text-left text-xs [-webkit-touch-callout:none] hover:border-ember ${ghost?.key === `todo-${t.pw.id}` ? 'opacity-40' : ''} ${kindBorder[t.pw.kind]}`}>
      <b className="block truncate">{tx(t.pw.title)}</b><span className="block truncate text-muted">{tx('Week')}{' '}{t.pw.week} {tx('· Plan it')}</span>
    </button>
  );

  const evs = units(sessions ?? [], classes).map((u) => {
    const s = u.s, st = new Date(s.scheduled_at).getTime();
    const en = s.status === 'completed' && s.ended_at ? Math.max(new Date(s.ended_at).getTime(), st + 15 * 60e3) : st + s.planned_minutes * 60e3;
    return { u, st, en };
  });
  const nPlan = evs.filter((e) => e.u.s.status === 'planned' && e.u.all.length).length, nDone = evs.filter((e) => e.u.s.status === 'completed').length;
  const last = days[6];
  const range = `${mon.toLocaleDateString(dateLocale(), { day: 'numeric', month: mon.getMonth() === last.getMonth() ? undefined : 'short' })} – ${last.toLocaleDateString(dateLocale(), { day: 'numeric', month: 'long', year: 'numeric' })}`;
  const go = (d: Date) => router.push(`/app/calendar?w=${isoDay(d)}`);
  const lastKey = isoDay(last);
  const inWeek = (k: string) => k >= monKey && k <= lastKey;
  const sel = selPick && inWeek(selPick) ? selPick : w && inWeek(w) ? w : inWeek(today) ? today : monKey;
  const selDate = new Date(`${sel}T12:00`);
  const moveDay = (n: number) => {
    const k = isoDay(addDays(selDate, n));
    setSelPick(k);
    if (!inWeek(k)) go(new Date(`${k}T12:00`));   // the week changes along
  };
  // the day view opens around a useful hour: today an hour before now, otherwise the first session of the day
  // (07:00 when there is none)
  const firstHour = (() => {
    const first = evs.filter((e) => isoDay(new Date(e.st)) === sel).sort((x, y) => x.st - y.st)[0];
    return first ? new Date(first.st).getHours() : null;
  })();
  useEffect(() => {
    const h = sel === isoDay(new Date()) ? new Date().getHours() : firstHour ?? 8;
    const top = Math.max(0, h - 1) * PX;
    for (const r of [dayScroller, dayScrollerWide]) if (r.current) r.current.scrollTop = top;
  }, [sel, dayMode, firstHour, view]);
  const busyOn = (key: string) => evs.some((e) => isoDay(new Date(e.st)) === key) || (!coach && todoOn(key).length > 0);
  const longDay = (d: Date) => d.toLocaleDateString(dateLocale(), { weekday: 'long', day: 'numeric', month: 'long' });
  const nextSlot = () => {
    const d = new Date(); d.setMinutes(0, 0, 0); d.setHours(d.getHours() + 1);
    return isoDay(d) >= monKey && isoDay(d) <= isoDay(last) ? `${isoDay(d)}T${String(d.getHours()).padStart(2, '0')}:00` : `${monKey}T09:00`;
  };
  // ?saved=<id> (from Saved workouts): open the plan dialog with that workout once the programs are in
  const savedReady = !!savedPick && programs.templates.some((t) => t.id === savedPick);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- opens the dialog once, for the link
    if (savedReady && coach && !planAt) setPlanAt(nextSlot());
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the saved workout is loaded
  }, [savedReady, coach]);

  // one day of the time grid: an hour per row (tap an empty future hour to plan), the 'now' line, the sessions
  const dayColumn = (d: Date) => {
    const key = isoDay(d);
    const dayEv = lanes(evs.filter((e) => isoDay(new Date(e.st)) === key));
    return (
      <div key={key} className={`relative border-l border-line ${key === today ? 'bg-ember-soft/20' : ''}`} style={{ height: 24 * PX }}
        data-day={key}>
        {HOURS.map((h) => {
          const at = new Date(d); at.setHours(h, 0, 0, 0);
          const past = at.getTime() + 36e5 <= now;
          const hour = `${key}T${String(h).padStart(2, '0')}:00`;
          return past
            ? <div key={h} style={{ height: PX }} className="border-t border-line/60" aria-hidden="true" />
            : <button key={h} type="button" style={{ height: PX }} onClick={() => (coach ? setPlanAt(hour) : setPlanOwn({ at: hour }))}
                aria-label={tx('Plan on {a} at {b}:00', { a: longDay(d), b: String(h).padStart(2, '0') })}
                className="block w-full border-t border-line/60 hover:bg-raised" />;
        })}
        {key === today && <div className="absolute inset-x-0 z-10 h-0.5 bg-ember" style={{ top: (now - new Date(d).setHours(0, 0, 0, 0)) / 36e5 * PX }} aria-hidden="true" />}
        {dayEv.map((e) => evButton(e, true))}
        {ghost?.day === key && (
          <div aria-hidden className="pointer-events-none absolute inset-x-1 z-20 rounded-md border-2 border-dashed border-ember bg-ember-soft/60 px-2 py-1 text-xs font-semibold"
            style={{ top: (ghost.mins / 60) * PX, height: Math.max(26, (ghost.len / 60) * PX - 3) }}>
            {String(Math.floor(ghost.mins / 60)).padStart(2, '0')}:{String(ghost.mins % 60).padStart(2, '0')}
          </div>
        )}
      </div>
    );
  };
  const hourLabels = <div>{HOURS.map((h) => <span key={h} style={{ height: PX }} className="block pr-2 text-right text-xs tabular-nums text-muted">{String(h).padStart(2, '0')}:00</span>)}</div>;

  // a phone starts with the week as a list; the hours are one tap away
  const weekList = () => (
    <ul className="mt-4 divide-y divide-line rounded-lg border border-line bg-surface">
      {days.map((d) => {
        const key = isoDay(d), list = evs.filter((e) => isoDay(new Date(e.st)) === key).sort((x, y) => x.st - y.st), plan = coach ? [] : todoOn(key);
        return (
          <li key={key} className="flex gap-3 px-3 py-3" aria-current={key === today ? 'date' : undefined}>
            <button type="button" onClick={() => { setSelPick(key); pickView('hours'); }} aria-label={tx('Hours of {d}', { d: longDay(d) })}
              className={`flex h-12 w-11 shrink-0 flex-col items-center justify-center rounded-md ${key === today ? 'bg-ink text-surface' : ''}`}>
              <span className="text-xs opacity-70">{d.toLocaleDateString(dateLocale(), { weekday: 'short' }).slice(0, 2)}</span><b className="figure text-lg leading-tight">{d.getDate()}</b>
            </button>
            <div className="min-w-0 flex-1 space-y-1.5 self-center">
              {list.map((e) => evButton({ ...e, lane: 0, lanes: 1 }, false))}
              {plan.map(todoChip)}
              {!list.length && !plan.length && (key < today ? <p className="text-sm text-muted">{tx('Nothing')}</p>
                : <button type="button" onClick={() => { const at = key === today ? nextSlot() : `${key}T${coach ? '09' : '18'}:00`; if (coach) setPlanAt(at); else setPlanOwn({ at }); }} className="min-h-11 text-sm text-muted underline-offset-4 hover:underline">{tx('Free')} · <span className="underline">{tx('Plan something')}</span></button>)}
            </div>
          </li>
        );
      })}
    </ul>
  );

  // the day view: a strip with the 7 days of the week, the chosen day as a time grid
  const dayView = (ref: React.RefObject<HTMLDivElement | null>) => (
    <section aria-label={tx('Day: {a}', { a: longDay(selDate) })} className="mt-4">
      <div role="tablist" aria-label={tx('Days of this week')} className="grid grid-cols-7 gap-1">
        {days.map((d) => {
          const key = isoDay(d);
          return (
            <button key={key} role="tab" type="button" aria-selected={key === sel} onClick={() => setSelPick(key)}
              className={`flex flex-col items-center rounded-lg py-1.5 aria-selected:bg-ink aria-selected:text-surface ${key === today ? 'text-ember' : ''}`}>
              <span className="text-xs opacity-70">{d.toLocaleDateString(dateLocale(), { weekday: 'short' }).slice(0, 2)}</span>
              <b className="figure text-lg leading-tight">{d.getDate()}</b>
              <span className={`mt-0.5 size-1.5 rounded-full ${busyOn(key) ? 'bg-current' : 'bg-transparent'}`} aria-hidden="true" />
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex items-center justify-between gap-2">
        <button className="btn btn-quiet px-3" onClick={() => moveDay(-1)} aria-label={tx('Previous day')}>‹</button>
        <h2 className="text-center text-xl">{longDay(selDate)}</h2>
        <button className="btn btn-quiet px-3" onClick={() => moveDay(1)} aria-label={tx('Next day')}>›</button>
      </div>
      {!coach && todoOn(sel).length > 0 && (
        <div className="mt-3">
          <p className="mb-1 text-xs text-muted">{tx('To plan this day')}</p>
          <div className="grid gap-1.5 sm:grid-cols-2">{todoOn(sel).map(todoChip)}</div>
        </div>
      )}
      <div ref={ref} className="mt-3 h-[min(62dvh,760px)] overflow-y-auto rounded-lg border border-line">
        <div className="grid grid-cols-[52px_minmax(0,1fr)]">
          {hourLabels}
          {dayColumn(selDate)}
        </div>
      </div>
    </section>
  );

  // a class the athlete has not booked (yet): shown dashed, with a Book button in its dialog
  const openClass = (u: Unit) => !!u.cls && u.all.length === 0;
  // drag a planned session to another day or hour; it keeps its length, the start snaps to 15 minutes
  const canDrag = (u: Unit) => !u.cls && u.s.status === 'planned' && (coach || u.s.format === 'self');
  function aim(x: number, y: number) {
    const g = drag.current;
    if (!g) return;
    const col = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-day]');
    if (!col) return;
    const r = col.getBoundingClientRect();
    const mins = Math.max(0, Math.min(24 * 60 - 15, Math.round(((y - r.top - g.grabPx) / PX) * 60 / 15) * 15));
    ghostRef.current = { key: g.key, day: col.dataset.day!, mins, len: g.len };
    setGhost(ghostRef.current);
  }
  // a session to move, or (athlete) a program workout not planned yet, dragged from "To plan" onto an hour
  function startDrag(ev: React.PointerEvent<HTMLButtonElement>, it: { u: Unit } | { t: Todo }) {
    if (ev.button !== 0 || ('u' in it && !canDrag(it.u))) return;
    const touch = ev.pointerType !== 'mouse';
    const grabPx = 'u' in it ? ev.clientY - ev.currentTarget.getBoundingClientRect().top : 8;
    const g = { ...it, key: 'u' in it ? it.u.key : `todo-${it.t.pw.id}`, len: 'u' in it ? it.u.s.planned_minutes || 60 : it.t.pw.est_minutes || 60,
      grabPx, x: ev.clientX, y: ev.clientY, active: false, timer: 0, touch };
    if (touch) g.timer = window.setTimeout(() => { g.active = true; try { navigator.vibrate?.(30); } catch {} aim(g.x, g.y); }, 350);
    drag.current = g;
  }
  // dragged next to a training of the same muscles: ask first. A coach judges this for their clients themselves.
  function tight(day: string, was: string, title: string, load: Load[], but: string | null, go: (d: string) => void) {
    const busy = busyBut(but ?? undefined), close = coach || day === was ? [] : tooClose(busy, day, load);
    if (!close.length) return go(day);
    setAskRest({ title, close: [...new Set(close.map((c) => exText(c.title ?? '')))].join(', '), day, better: nextDay(busy, load, day > today ? day : today), go });
  }
  async function planTodo(t: Todo, day: string, mins: number) {
    const at = new Date(`${day}T00:00`); at.setMinutes(mins);
    if (at.getTime() < now) return toast(tx('A workout cannot be planned in the past.'), 'error');
    try { await planProgramWorkout(t.a, t.pw, at); } catch (e) { return toast(friendly(e, tx('This workout could not be planned. Try again.')), 'error'); }
    toast(tr('{w} planned on {d} at {t}.', { w: tx(t.pw.title), d: longDay(at), t: hhmm(at.getTime()) }));
    reload();
  }
  async function moveTo(u: Unit, day: string, mins: number) {
    const at = new Date(`${day}T00:00`); at.setMinutes(mins);
    if (at.getTime() < now) return toast(tx('A session cannot be moved to the past.'), 'error');
    if (at.getTime() === new Date(u.s.scheduled_at).getTime()) return;
    const { error } = await supabase.from('workouts').update({ scheduled_at: at.toISOString() }).in('id', u.all.map((x) => x.id));
    if (error) return toast(tx('This session could not be moved. Open it to change the time.'), 'error');
    toast(tr('Moved to {d} at {t}.', { d: longDay(at), t: hhmm(at.getTime()) }));
    reload();
  }

  useEffect(() => {
    const move = (ev: PointerEvent) => {
      const g = drag.current;
      if (!g) return;
      const far = Math.abs(ev.clientX - g.x) + Math.abs(ev.clientY - g.y) > 6;
      if (!g.active) {
        if (!far) return;
        if (g.touch) { clearTimeout(g.timer); drag.current = null; return; }   // a finger that moves first is scrolling
        g.active = true;
      }
      g.x = ev.clientX; g.y = ev.clientY;
      aim(ev.clientX, ev.clientY);
    };
    const up = () => {
      const g = drag.current;
      if (!g) return;
      clearTimeout(g.timer);
      drag.current = null;
      const t = ghostRef.current;
      ghostRef.current = null;
      setGhost(null);
      if (g.active) { dragged.current = true; setTimeout(() => { dragged.current = false; }, 50); }
      if (!g.active || !t) return;
      if (g.u) { const u = g.u; tight(t.day, isoDay(new Date(u.s.scheduled_at)), u.s.title, loadOf({ title: u.s.title, kind: u.s.kind, names: (u.s.workout_exercises ?? []).map((e) => e.exercise_name) }), u.s.plan_workout_id, (d) => void moveTo(u, d, t.mins)); }
      else if (g.t) { const p = g.t; tight(t.day, '', p.pw.title, loadOf(p.pw), p.pw.id, (d) => void planTodo(p, d, t.mins)); }
    };
    const block = (ev: TouchEvent) => { if (drag.current?.active) ev.preventDefault(); };   // no scrolling while dragging
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    window.addEventListener('touchmove', block, { passive: false });
    return () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); window.removeEventListener('touchmove', block); };
  });

  const evButton = (e: Ev, grid: boolean) => {
    const top = (e.st - new Date(e.st).setHours(0, 0, 0, 0)) / 36e5 * PX;
    const style = grid ? { top, height: Math.max(26, (e.en - e.st) / 36e5 * PX - 3), left: `calc(${(100 * e.lane) / e.lanes}% + 2px)`, width: `calc(${100 / e.lanes}% - 4px)` } : undefined;
    const s = e.u.s, label = who(e.u, coach);
    return (
      <button key={e.u.key} type="button" onClick={() => { if (!dragged.current) setOpen(e.u); }} style={style}
        onPointerDown={grid ? (ev) => startDrag(ev, { u: e.u }) : undefined}
        onContextMenu={grid && canDrag(e.u) ? (ev) => ev.preventDefault() : undefined}
        aria-label={`${status(s.status)}: ${hhmm(e.st)} to ${hhmm(e.en)}, ${formatLabel(s.format)}, ${coach ? e.u.all.map((x) => fullName(x.athletes)).join(', ') + ', ' : ''}${tx(s.title)}`}
        className={`${grid ? 'absolute z-10 overflow-hidden' : 'block w-full'} rounded-md border-l-[3px] px-2 py-1 text-left text-xs transition-[filter] hover:brightness-125 ${kindBorder[s.kind]} ${s.status === 'completed' ? 'opacity-60' : ''} ${ghost?.key === e.u.key ? 'opacity-40' : ''} ${grid && canDrag(e.u) ? 'cursor-grab select-none [-webkit-touch-callout:none]' : ''} ${openClass(e.u) ? 'border border-dashed bg-surface' : 'bg-raised'}`}>
        <b className="block truncate text-[13px]">{tx(label)}</b>
        <span className="block truncate text-muted">{hhmm(e.st)}{grid ? '' : ` – ${hhmm(e.en)}`} · {exText(s.title)}</span>
      </button>
    );
  };

  return (
    <>
      <title>{tx('Calendar · Trainbord')}</title>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[clamp(40px,5vw,56px)]">{coach ? tx('Calendar') : tx('My calendar')}</h1>
          <p className="mt-1 text-muted">{range} · {nPlan} {tx('planned')}{nDone ? ` · ${tr('{n} done', { n: nDone })}` : ''}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button className="btn btn-quiet px-3" onClick={() => go(addDays(mon, -7))} aria-label={tx('Previous week')}>←</button>
          <button className="btn btn-quiet" onClick={() => router.push('/app/calendar')}>{tx('Today')}</button>
          <button className="btn btn-quiet px-3" onClick={() => go(addDays(mon, 7))} aria-label={tx('Next week')}>→</button>
          <label><span className="sr-only">{tx('Go to date')}</span>
            <input type="date" value={monKey} onChange={(e) => e.target.value && go(new Date(`${e.target.value}T12:00`))} className="field w-auto" />
          </label>
          <button className={`btn ${coach ? 'btn-quiet' : 'btn-primary'}`} onClick={() => { setFocusClass(''); setShowClasses(true); }}>{tx('Classes')}</button>
          {coach && <button className="btn btn-quiet" onClick={() => setClassAt(new Date(`${nextSlot()}`))}>{tx('New class')}</button>}
          {coach && <button className="btn btn-primary" onClick={() => setPlanAt(nextSlot())}>{tx('Plan session')}</button>}
        </div>
      </div>
      {coach && (
        <label className="mt-3 inline-flex min-h-10 cursor-pointer items-center gap-2 text-sm text-muted">
          <input type="checkbox" checked={showOwn} onChange={(e) => setShowOwn(e.target.checked)} className="size-4 accent-[var(--ember)]" />
          {tx('Also show the training athletes plan themselves (programs, home workouts)')}
        </label>
      )}
      <div className="md:hidden">
        <div role="tablist" aria-label={tx('Calendar')} className="mt-4 inline-flex rounded-md border border-line bg-surface p-1">
          {([['list', 'Week'], ['hours', 'Hours']] as const).map(([k, l]) => (
            <button key={k} role="tab" type="button" aria-selected={view === k} onClick={() => pickView(k)} className="min-h-10 rounded px-4 text-sm font-medium text-muted aria-selected:bg-raised aria-selected:text-ink">{tx(l)}</button>
          ))}
        </div>
        {view === 'list' ? weekList() : dayView(dayScroller)}
      </div>
      <p className={`mt-2 text-xs text-muted md:hidden ${view === 'list' ? 'hidden' : ''}`}>{coach ? tx('Hold a planned session, then slide it to another hour.') : tx('Hold a workout (also one to plan), then slide it to an hour.')}</p>

      {!coach && mine && mine.assigns.length > 0 && (
        <section className="mt-6 rounded-lg border border-line bg-surface p-5" aria-labelledby="h-prog">
          <h2 id="h-prog" className="text-2xl">{tx('My programs')}</h2>
          <p className="mt-1 text-sm text-muted">{tx('Your program is in your calendar. Dashed blocks are not planned yet: choose a day and time that suit you.')}</p>
          <ul className="mt-3 space-y-3">
            {mine.assigns.map((a) => {
              const p = progressOf(a), late = behind.filter((t) => t.a.id === a.id);
              return (
                <li key={a.id}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Link href={`/app/program?a=${a.id}`} className="font-semibold underline-offset-4 hover:underline">{exText(a.plans?.title ?? 'Program')}</Link>
                    <span className="text-sm text-muted">{p.done} {tx('of')}{' '}{p.total} {tx('done')}{p.planned ? ` · ${tr('{n} planned', { n: p.planned })}` : ''}{p.skipped ? ` · ${tr('{n} skipped', { n: p.skipped })}` : ''} · {p.total - p.done - p.planned - p.skipped} {tx('still to plan')}</span>
                  </div>
                  <div className="mt-1.5 h-1.5 rounded-full bg-raised" aria-hidden="true"><div className="h-full rounded-full bg-turf" style={{ width: `${p.total ? (p.done / p.total) * 100 : 0}%` }} /></div>
                  {late.length > 0 && (
                    <div className="mt-2">
                      <p className="text-sm">{tx('From earlier weeks, not planned yet:')}</p>
                      <div className="mt-1 flex flex-wrap gap-2">
                        {late.slice(0, 6).map((t) => (
                          <button key={t.pw.id} onClick={() => { if (!dragged.current) setPlanOwn({ at: `${today}T18:00`, todo: t }); }}
                            onPointerDown={(ev) => startDrag(ev, { t })} onContextMenu={(ev) => ev.preventDefault()}
                            className="btn btn-quiet min-h-9 cursor-grab select-none px-3 text-sm [-webkit-touch-callout:none]">
                            {tx('Week')}{' '}{t.pw.week} · {tx(t.pw.title)}
                          </button>
                        ))}
                        {late.length > 6 && <span className="self-center text-sm text-muted">+{late.length - 6} {tx('more')}</span>}
                      </div>
                      {late.length >= 2 && (
                        <CatchUp missed={late.map((t) => ({ a: t.a, w: t.pw, program: t.plan }))}
                          busy={busyBut()}
                          onDone={() => reload()} />
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {error && <p role="alert" className="mt-4 text-danger">{error}</p>}

      {coach && tomorrow.length > 0 && (
        <section className="mt-6 rounded-lg border border-line bg-surface p-5">
          <h2 className="text-2xl">{tx('Reminders for tomorrow')}</h2>
          <p className="mt-1 text-sm text-muted">{tx('The message is ready; you only press send.')}</p>
          <ul className="mt-3 divide-y divide-line">
            {tomorrow.map((s) => {
              const a = s.athletes, when = new Date(s.scheduled_at);
              const text = tx('Hi {n}, a quick reminder: tomorrow ({d}) at {h} we train together{t}. See you then!', { n: a?.first_name ?? '', d: when.toLocaleDateString(dateLocale(), { weekday: 'long', day: 'numeric', month: 'long' }), h: hhmm(when), t: s.title ? ` (${tx(s.title)})` : '' });
              const wa = a?.phone ? waNumber(a.phone) : '';
              return (
                <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <span><b>{hhmm(when)} · {fullName(a)}</b> <span className="text-sm text-muted">{formatLabel(s.format)} · {exText(s.title)}</span></span>
                  <span className="flex gap-2">
                    {wa && <a className="btn btn-quiet min-h-9 px-3 text-sm" target="_blank" rel="noopener" href={`https://wa.me/${wa}?text=${encodeURIComponent(text)}`}>{tx('WhatsApp')}</a>}
                    {a?.email && <a className="btn btn-quiet min-h-9 px-3 text-sm" href={`mailto:${a.email}?subject=${encodeURIComponent(`Reminder: training tomorrow at ${hhmm(when)}`)}&body=${encodeURIComponent(text)}`}>{tx('E-mail')}</a>}
                    {!wa && !a?.email && <span className="text-sm text-muted">{tx('No phone or e-mail saved')}</span>}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <p className="mt-6 text-sm text-muted max-md:hidden">
        {coach ? tx('Click an empty hour to plan a session or publish a class there. Click a session or class to see it, or drag a session to another day or hour (on a phone: hold it, then move). Dashed blocks are classes nobody booked yet; Classes shows all of them with who booked.')
          : tx('Click an empty hour to plan a program workout there, or drag a workout from "To plan" onto an hour. Drag your own workouts to another day or hour (on a phone: hold one, then move). Your coach plans PT and duo sessions; book a class with Classes or by tapping a dashed block.')}
      </p>

      {/* day view (tablet and desktop, after clicking a date) */}
      {dayMode && (
        <div className="max-md:hidden">
          <button className="btn btn-quiet mt-3" onClick={() => setDayMode(false)}>{tx('← Back to week')}</button>
          {dayView(dayScrollerWide)}
        </div>
      )}

      {/* week grid (tablet and desktop) */}
      <div ref={scroller} className={`mt-3 h-[min(70dvh,760px)] overflow-y-auto rounded-lg border border-line max-md:hidden ${dayMode ? 'md:hidden' : ''}`}>
        <div className="grid grid-cols-[56px_repeat(7,minmax(0,1fr))]">
          <div className="sticky top-0 z-20 h-11 border-b border-line bg-ground" />
          {days.map((d) => (
            <button key={isoDay(d)} type="button" onClick={() => { setSelPick(isoDay(d)); setDayMode(true); }} aria-label={tx('Show {a}', { a: longDay(d) })}
              className={`sticky top-0 z-20 flex h-11 items-center justify-center gap-1 border-b border-l border-line bg-ground text-center hover:bg-raised ${isoDay(d) === today ? 'text-ember' : ''}`}>
              <span className="text-xs text-muted">{d.toLocaleDateString(dateLocale(), { weekday: 'short' })}</span> <b className="figure text-xl">{d.getDate()}</b>
            </button>
          ))}
          {!coach && todos.some((t) => t.day >= monKey && t.day <= isoDay(last)) && (
            <>
              <div className="sticky top-11 z-20 border-b border-line bg-ground py-2 pr-2 text-right text-xs text-muted">{tx('To plan')}</div>
              {days.map((d) => <div key={isoDay(d)} className="sticky top-11 z-20 space-y-1 border-b border-l border-line bg-ground p-1">{todoOn(isoDay(d)).map(todoChip)}</div>)}
            </>
          )}
          {hourLabels}
          {days.map((d) => dayColumn(d))}
        </div>
      </div>

      {planAt && <PlanDialog key={savedPick || 'plan'} at={planAt} athletes={athletes} programs={programs} saved={savedPick} onClose={() => { setPlanAt(null); setSavedPick(''); }} onDone={() => { setPlanAt(null); setSavedPick(''); reload(); }}
        onClass={() => { setClassAt(new Date(planAt)); setPlanAt(null); }} />}
      {open && <SessionDialog u={open} coach={coach} onClose={() => setOpen(null)} onChanged={() => { setOpen(null); reload(); }}
        onManage={(id) => { setOpen(null); setFocusClass(id); setShowClasses(true); }} />}
      {showClasses && <Modal title={tx('Classes')} onClose={() => { setShowClasses(false); setFocusClass(''); reload(); }}><ClassesView embedded focus={focusClass} onChange={reload} /></Modal>}
      {classAt && <ClassForm c={null} at={classAt} onClose={() => setClassAt(null)} onDone={() => { setClassAt(null); reload(); }} />}
      {askRest && (
        <Modal title="Not enough rest" onClose={() => setAskRest(null)}>
          <p>{tx('On the same day, or the day before or after, you do {a}. That asks the same of your body, so you would not be rested enough.', { a: askRest.close })}</p>
          <p className="mt-2 text-muted">{tx('The same muscles need about 48 hours of rest.')}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            {askRest.better && <button type="button" onClick={() => { const a = askRest; setAskRest(null); a.go(a.better!); }} className="btn btn-primary">{tx('Take {d}', { d: longDay(new Date(`${askRest.better}T12:00`)) })}</button>}
            <button type="button" onClick={() => setAskRest(null)} className={`btn ${askRest.better ? 'btn-quiet' : 'btn-primary'}`}>{tx('Leave it where it was')}</button>
            <button type="button" onClick={() => { const a = askRest; setAskRest(null); a.go(a.day); }} className="btn btn-quiet">{tx('Still take {d}', { d: longDay(new Date(`${askRest.day}T12:00`)) })}</button>
          </div>
        </Modal>
      )}
      {planOwn && <OwnPlanDialog at={planOwn.at} todo={planOwn.todo} todos={todos} busyBut={busyBut} onClose={() => setPlanOwn(null)} onDone={() => { setPlanOwn(null); reload(); }} />}
    </>
  );
}


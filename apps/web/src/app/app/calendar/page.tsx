'use client';
import { DateField } from '@/components/date-field';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';
import { byProgramOrder, programProgress, programWeek, workoutLabel } from '@trainbord/core/progress';
import { ClassForm, ClassesView } from '@/components/classes-view';
import { CatchUp } from '@/components/catch-up';
import { Modal } from '@/components/modal';
import { type AthleteOption, type Format, type Kind, classTitle, formatLabel, formats, fullName, isoDay, kindBorder, kinds, myAthletes, waNumber } from '@/lib/data';
import { bookingError } from '@/lib/classes';
import { type Assignment, type Linked, type PlanWorkout, planProgramWorkout, sessionFor, startProgramWorkout, suggestedDay } from '@/lib/program';
import { myAthleteId } from '@/lib/nutrition';
import { useRole } from '@/lib/role';
import { readCache, writeCache } from '@/lib/cache';
import { workingCompany } from '@/lib/company';
import { TALK } from '@/lib/talks';
import { supabase, userId } from '@/lib/supabase';
import { SubmitButton } from '@/components/submit-button';
import { friendly } from '@/lib/errors';
import { toast } from '@/lib/toast';

// Same agenda as the original Trainbord app: 24-hour week grid that opens around the current hour,
// tap an empty hour to plan, overlapping sessions side by side, a list per day on phones, reminders for tomorrow.
// Coaches see everything they planned; athletes see the same sessions (their own rows), live.
// Athletes also see their program: open program workouts sit on their suggested day until the athlete plans them
// at a moment that suits them. PT, duo and group sessions are planned by the coach only; group classes are
// published on the coach's Classes page and booked by the athletes from the Classes popup here (or by tapping a
// dashed class block); booked classes show up here like any session.

type Athlete = { first_name: string; last_name: string; phone: string; email: string };
type Session = {
  id: string; athlete_id: string; plan_workout_id: string | null; group_id: string | null; format: string; purpose: 'intake' | 'review' | 'nutrition' | null; title: string; kind: Kind; status: string; scheduled_at: string;
  ended_at: string | null; started_at: string | null; planned_minutes: number;
  athletes: Athlete | null; workout_exercises: { exercise_name: string; position: number }[];
  plan_workouts: { week: number; day: number | null; title: string; plans: { title: string; duration_weeks: number | null } | null } | null;
};
/** A group class the coach published (group training, spinning, Swiss Jump). */
type Cls = { id: string; format: string; title: string; starts_at: string; ends_at: string; location: string; capacity: number; booked: number; info: string };
/** One block in the calendar: a single session, or all rows of a duo/group session. A class nobody booked has no rows (all = []). */
type Unit = { key: string; s: Session; all: Session[]; cls?: Cls };
/** A program workout the athlete has not planned yet. */
type Todo = { a: Assignment; pw: PlanWorkout; plan: string; day: string };
type Mine = { assigns: (Assignment & { plans: { title: string; duration_weeks: number | null } | null })[]; workouts: PlanWorkout[]; linked: (Linked & { assignment_id: string | null })[] };
type Template = { id: string; plan_id: string | null; week: number; day: number | null; position: number; title: string; kind: Kind; est_minutes: number | null; saved?: boolean; owner_id?: string };
const SAVED = 'saved';   // the "program" choice for saved workouts (generator saves, mine and the team's)
type PlanRow = { id: string; title: string; duration_weeks: number | null };
type Assign = { id: string; athlete_id: string; plan_id: string; start_date: string };
type Link = { athlete_id: string; plan_workout_id: string | null; status: string };
/** Everything the plan dialog needs to show who is on which program and where they are. */
type Programs = { plans: PlanRow[]; templates: Template[]; assigns: Assign[]; links: Link[] };
type Ev = { u: Unit; st: number; en: number; lane: number; lanes: number };

const PX = 52;                       // pixels per hour
const HOURS = [...Array(24).keys()];
const SEL = 'id, athlete_id, plan_workout_id, group_id, format, purpose, title, kind, status, scheduled_at, started_at, ended_at, planned_minutes, athletes(first_name, last_name, phone, email), workout_exercises(exercise_name, position), plan_workouts(week, day, title, plans(title, duration_weeks))';
const monday = (d: Date) => { const m = new Date(d); m.setHours(0, 0, 0, 0); m.setDate(m.getDate() - ((m.getDay() + 6) % 7)); return m; };
const addDays = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const hhmm = (t: number | string | Date) => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
const status = (s: string) => (s === 'completed' ? 'Done' : s === 'in_progress' ? 'Running' : s === 'skipped' ? 'Skipped' : 'Planned');

/** overlapping sessions get side-by-side lanes */
function lanes(list: Omit<Ev, 'lane' | 'lanes'>[]): Ev[] {
  const out: Ev[] = []; let grp: Ev[] = [], end = 0;
  const flush = () => { const l: number[] = []; for (const e of grp) { let i = l.findIndex((x) => x <= e.st); if (i < 0) { i = l.length; l.push(0); } l[i] = e.en; e.lane = i; } grp.forEach((e) => (e.lanes = l.length)); out.push(...grp); grp = []; };
  for (const e of list) { if (grp.length && e.st >= end) { flush(); end = 0; } grp.push({ ...e, lane: 0, lanes: 1 }); end = Math.max(end, e.en); }
  flush();
  return out;
}

/** Rows of one duo or group session (same group_id) become one block; a class shows even before anyone booked it. */
function units(list: Session[], classes: Cls[]): Unit[] {
  const by = new Map<string, Session[]>();
  for (const s of list) { const k = s.group_id ?? s.id; by.set(k, [...(by.get(k) ?? []), s]); }
  const cl = new Map(classes.map((c) => [c.id, c]));
  const out: Unit[] = [...by].map(([key, all]) => ({ key, s: all[0], all, cls: cl.get(key) }));
  for (const c of classes) if (!by.has(c.id)) out.push({ key: c.id, all: [], cls: c, s: classSession(c) });
  return out;
}
const classMinutes = (c: Cls) => Math.round((new Date(c.ends_at).getTime() - new Date(c.starts_at).getTime()) / 60e3);
const classSession = (c: Cls): Session => ({
  id: c.id, athlete_id: '', plan_workout_id: null, group_id: c.id, format: c.format, purpose: null, title: classTitle(c), kind: 'conditioning', status: 'planned',
  scheduled_at: c.starts_at, started_at: null, ended_at: null, planned_minutes: classMinutes(c), athletes: null, workout_exercises: [], plan_workouts: null,
});

/** Who is in it, as short as fits a calendar block. */
function who(u: Unit, coach: boolean) {
  if (u.cls) return `${classTitle(u.cls)} · ${u.cls.booked}/${u.cls.capacity}`;
  if (!coach) return u.s.format === 'self' ? u.s.title : formatLabel(u.s.format);
  if (u.s.format === 'self') return `${u.s.athletes?.first_name ?? 'Athlete'} (own)`;
  if (u.s.format === 'pt') return u.s.athletes?.first_name ?? 'Athlete';
  if (u.all.length <= 2) return u.all.map((x) => x.athletes?.first_name ?? 'Athlete').join(' & ');
  return `${formats.find((f) => f.v === u.s.format)?.short ?? 'Group'} · ${u.all.length}`;
}

export default function Page() {
  return <Suspense fallback={<p className="text-muted">Loading calendar…</p>}><Calendar /></Suspense>;
}

function Calendar() {
  const coach = useRole() === 'coach';
  const router = useRouter();
  const params = useSearchParams();
  const w = params.get('w');
  const mon = monday(w ? new Date(`${w}T12:00`) : new Date());
  const monKey = isoDay(mon);
  const days = Array.from({ length: 7 }, (_, i) => addDays(mon, i));
  const [sessions, setSessions] = useState<Session[] | null>(null);
  const [classes, setClasses] = useState<Cls[]>([]);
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
  const [now, setNow] = useState(() => Date.now());   // moves the 'now' line every minute
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 60e3); return () => clearInterval(t); }, []);

  useEffect(() => {
    let live = true;
    (async () => {
      // the week as it was last time, at once; fresh data replaces it a moment later
      const ck = `cal:${coach ? 'c' : 'a'}:${monKey}:${showOwn ? 1 : 0}`;
      const had = readCache<{ s: Session[]; c: Cls[]; t: Session[] }>(ck);
      if (had) { setSessions(had.s); setClasses(had.c); setTomorrow(had.t); }
      // coach: everything they planned; athlete: their own sessions, whoever planned them
      const [col, id] = coach ? ['coach_id', await userId()] : ['athlete_id', await myAthleteId().catch(() => '')];
      // a coach in more than one company sees the company they work in now (and their own training)
      const co = coach ? await workingCompany() : null;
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
          : supabase.from('group_classes').select('id, format, title, starts_at, ends_at, location, capacity, booked, info'))
          .gte('starts_at', from.toISOString()).lt('starts_at', addDays(from, 7).toISOString()).order('starts_at'),
      ]);
      if (!live) return;
      if (week.error) setError('The calendar could not be loaded. Reload the page to try again.');
      const fresh = { s: (week.data as Session[] | null) ?? [], c: (cls.data as Cls[] | null) ?? [], t: (tom.data as Session[] | null) ?? [] };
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
      const had = readCache<Mine>('cal:mine');
      if (had) setMine(had);
      const { data: assigns } = await supabase.from('plan_assignments').select('id, plan_id, start_date, assigned_by, plans(title, duration_weeks)').eq('status', 'active');
      const list = (assigns ?? []) as Mine['assigns'];
      if (!list.length) { if (live) setMine({ assigns: [], workouts: [], linked: [] }); return; }
      const [w, l] = await Promise.all([
        supabase.from('plan_workouts').select('id, plan_id, week, day, position, title, kind, est_minutes, notes').in('plan_id', list.map((a) => a.plan_id)),
        supabase.from('workouts').select('id, plan_workout_id, assignment_id, status, scheduled_at').in('assignment_id', list.map((a) => a.id)),
      ]);
      const fresh: Mine = { assigns: list, workouts: ((w.data ?? []) as (PlanWorkout & { plan_id: string })[]).sort(byProgramOrder), linked: (l.data ?? []) as Mine['linked'] };
      writeCache('cal:mine', fresh);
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
        assigns: (assigns.data as Assign[] | null) ?? [], links: (links.data as Link[] | null) ?? [],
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
    const ws = (mine!.workouts as (PlanWorkout & { plan_id: string })[]).filter((w) => w.plan_id === a.plan_id);
    const by = sessionFor(mine!.linked.filter((l) => l.assignment_id === a.id));
    // a workout to plan never sits on or before the day an earlier workout of the program is planned or done:
    // planning last week's strength session for today pushes this week's one to tomorrow, so the same title
    // does not show up twice on one day
    let floor = '';
    for (const pw of ws) {
      const s = by.get(pw.id);
      if (s) {
        if (s.status !== 'skipped' && s.scheduled_at) { const d = isoDay(new Date(s.scheduled_at)); if (d > floor) floor = d; }
        continue;
      }
      let day = isoDay(suggestedDay(a.start_date, pw));
      if (floor && day <= floor) day = isoDay(addDays(new Date(`${floor}T12:00`), 1));
      todos.push({ a, pw, plan: a.plans?.title ?? 'Program', day });
      floor = day;
    }
  }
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
      aria-label={`Not planned yet: ${t.plan}, ${t.pw.title}. Choose when, or drag it onto an hour.`}
      className={`block w-full cursor-grab select-none rounded-md border border-dashed border-line px-2 py-1 text-left text-xs [-webkit-touch-callout:none] hover:border-ember ${ghost?.key === `todo-${t.pw.id}` ? 'opacity-40' : ''} ${kindBorder[t.pw.kind]}`}>
      <b className="block truncate">{t.pw.title}</b><span className="block truncate text-muted">Week {t.pw.week} · Plan it</span>
    </button>
  );

  const evs = units(sessions ?? [], classes).map((u) => {
    const s = u.s, st = new Date(s.scheduled_at).getTime();
    const en = s.status === 'completed' && s.ended_at ? Math.max(new Date(s.ended_at).getTime(), st + 15 * 60e3) : st + s.planned_minutes * 60e3;
    return { u, st, en };
  });
  const nPlan = evs.filter((e) => e.u.s.status === 'planned' && e.u.all.length).length, nDone = evs.filter((e) => e.u.s.status === 'completed').length;
  const last = days[6];
  const range = `${mon.toLocaleDateString('en-GB', { day: 'numeric', month: mon.getMonth() === last.getMonth() ? undefined : 'short' })} – ${last.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}`;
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
  }, [sel, dayMode, firstHour]);
  const busyOn = (key: string) => evs.some((e) => isoDay(new Date(e.st)) === key) || (!coach && todoOn(key).length > 0);
  const longDay = (d: Date) => d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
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
                aria-label={`Plan on ${longDay(d)} at ${String(h).padStart(2, '0')}:00`}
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

  // the day view: a strip with the 7 days of the week, the chosen day as a time grid
  const dayView = (ref: React.RefObject<HTMLDivElement | null>) => (
    <section aria-label={`Day: ${longDay(selDate)}`} className="mt-4">
      <div role="tablist" aria-label="Days of this week" className="grid grid-cols-7 gap-1">
        {days.map((d) => {
          const key = isoDay(d);
          return (
            <button key={key} role="tab" type="button" aria-selected={key === sel} onClick={() => setSelPick(key)}
              className={`flex flex-col items-center rounded-lg py-1.5 aria-selected:bg-ink aria-selected:text-surface ${key === today ? 'text-ember' : ''}`}>
              <span className="text-xs opacity-70">{d.toLocaleDateString('en-GB', { weekday: 'short' }).slice(0, 2)}</span>
              <b className="figure text-lg leading-tight">{d.getDate()}</b>
              <span className={`mt-0.5 size-1.5 rounded-full ${busyOn(key) ? 'bg-current' : 'bg-transparent'}`} aria-hidden="true" />
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex items-center justify-between gap-2">
        <button className="btn btn-quiet px-3" onClick={() => moveDay(-1)} aria-label="Previous day">‹</button>
        <h2 className="text-center text-xl">{longDay(selDate)}</h2>
        <button className="btn btn-quiet px-3" onClick={() => moveDay(1)} aria-label="Next day">›</button>
      </div>
      {!coach && todoOn(sel).length > 0 && (
        <div className="mt-3">
          <p className="mb-1 text-xs text-muted">To plan this day</p>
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
  async function planTodo(t: Todo, day: string, mins: number) {
    const at = new Date(`${day}T00:00`); at.setMinutes(mins);
    if (at.getTime() < now) return toast('A workout cannot be planned in the past.', 'error');
    try { await planProgramWorkout(t.a, t.pw, at); } catch (e) { return toast(friendly(e, 'This workout could not be planned. Try again.'), 'error'); }
    toast(`${t.pw.title} planned on ${longDay(at)} at ${hhmm(at.getTime())}.`);
    reload();
  }
  async function moveTo(u: Unit, day: string, mins: number) {
    const at = new Date(`${day}T00:00`); at.setMinutes(mins);
    if (at.getTime() < now) return toast('A session cannot be moved to the past.', 'error');
    if (at.getTime() === new Date(u.s.scheduled_at).getTime()) return;
    const { error } = await supabase.from('workouts').update({ scheduled_at: at.toISOString() }).in('id', u.all.map((x) => x.id));
    if (error) return toast('This session could not be moved. Open it to change the time.', 'error');
    toast(`Moved to ${longDay(at)} at ${hhmm(at.getTime())}.`);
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
      if (g.active && t) void (g.u ? moveTo(g.u, t.day, t.mins) : g.t && planTodo(g.t, t.day, t.mins));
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
        aria-label={`${status(s.status)}: ${hhmm(e.st)} to ${hhmm(e.en)}, ${formatLabel(s.format)}, ${coach ? e.u.all.map((x) => fullName(x.athletes)).join(', ') + ', ' : ''}${s.title}`}
        className={`${grid ? 'absolute z-10 overflow-hidden' : 'block w-full'} rounded-md border-l-[3px] px-2 py-1 text-left text-xs transition-[filter] hover:brightness-125 ${kindBorder[s.kind]} ${s.status === 'completed' ? 'opacity-60' : ''} ${ghost?.key === e.u.key ? 'opacity-40' : ''} ${grid && canDrag(e.u) ? 'cursor-grab select-none [-webkit-touch-callout:none]' : ''} ${openClass(e.u) ? 'border border-dashed bg-surface' : 'bg-raised'}`}>
        <b className="block truncate text-[13px]">{label}</b>
        <span className="block truncate text-muted">{hhmm(e.st)}{grid ? '' : ` – ${hhmm(e.en)}`} · {s.title}</span>
      </button>
    );
  };

  return (
    <>
      <title>Calendar · Trainbord</title>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[clamp(40px,5vw,56px)]">{coach ? 'Calendar' : 'My calendar'}</h1>
          <p className="mt-1 text-muted">{range} · {nPlan} planned{nDone ? ` · ${nDone} done` : ''}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button className="btn btn-quiet px-3" onClick={() => go(addDays(mon, -7))} aria-label="Previous week">←</button>
          <button className="btn btn-quiet" onClick={() => router.push('/app/calendar')}>Today</button>
          <button className="btn btn-quiet px-3" onClick={() => go(addDays(mon, 7))} aria-label="Next week">→</button>
          <label><span className="sr-only">Go to date</span>
            <input type="date" value={monKey} onChange={(e) => e.target.value && go(new Date(`${e.target.value}T12:00`))} className="field w-auto" />
          </label>
          <button className={`btn ${coach ? 'btn-quiet' : 'btn-primary'}`} onClick={() => { setFocusClass(''); setShowClasses(true); }}>Classes</button>
          {coach && <button className="btn btn-quiet" onClick={() => setClassAt(new Date(`${nextSlot()}`))}>New class</button>}
          {coach && <button className="btn btn-primary" onClick={() => setPlanAt(nextSlot())}>Plan session</button>}
        </div>
      </div>
      {coach && (
        <label className="mt-3 inline-flex min-h-10 cursor-pointer items-center gap-2 text-sm text-muted">
          <input type="checkbox" checked={showOwn} onChange={(e) => setShowOwn(e.target.checked)} className="size-4 accent-[var(--ember)]" />
          Also show the training athletes plan themselves (programs, home workouts)
        </label>
      )}
      <div className="md:hidden">{dayView(dayScroller)}</div>
      <p className="mt-2 text-xs text-muted md:hidden">{coach ? 'Hold a planned session, then slide it to another hour.' : 'Hold a workout (also one to plan), then slide it to an hour.'}</p>

      {!coach && mine && mine.assigns.length > 0 && (
        <section className="mt-6 rounded-lg border border-line bg-surface p-5" aria-labelledby="h-prog">
          <h2 id="h-prog" className="text-2xl">My programs</h2>
          <p className="mt-1 text-sm text-muted">Your program is in your calendar. Dashed blocks are not planned yet: choose a day and time that suit you.</p>
          <ul className="mt-3 space-y-3">
            {mine.assigns.map((a) => {
              const p = progressOf(a), late = behind.filter((t) => t.a.id === a.id);
              return (
                <li key={a.id}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Link href={`/app/program?a=${a.id}`} className="font-semibold underline-offset-4 hover:underline">{a.plans?.title ?? 'Program'}</Link>
                    <span className="text-sm text-muted">{p.done} of {p.total} done{p.planned ? ` · ${p.planned} planned` : ''}{p.skipped ? ` · ${p.skipped} skipped` : ''} · {p.total - p.done - p.planned - p.skipped} still to plan</span>
                  </div>
                  <div className="mt-1.5 h-1.5 rounded-full bg-raised" aria-hidden="true"><div className="h-full rounded-full bg-turf" style={{ width: `${p.total ? (p.done / p.total) * 100 : 0}%` }} /></div>
                  {late.length > 0 && (
                    <div className="mt-2">
                      <p className="text-sm">From earlier weeks, not planned yet:</p>
                      <div className="mt-1 flex flex-wrap gap-2">
                        {late.slice(0, 6).map((t) => (
                          <button key={t.pw.id} onClick={() => { if (!dragged.current) setPlanOwn({ at: `${today}T18:00`, todo: t }); }}
                            onPointerDown={(ev) => startDrag(ev, { t })} onContextMenu={(ev) => ev.preventDefault()}
                            className="btn btn-quiet min-h-9 cursor-grab select-none px-3 text-sm [-webkit-touch-callout:none]">
                            Week {t.pw.week} · {t.pw.title}
                          </button>
                        ))}
                        {late.length > 6 && <span className="self-center text-sm text-muted">+{late.length - 6} more</span>}
                      </div>
                      {late.length >= 2 && (
                        <CatchUp missed={late.map((t) => ({ a: t.a, w: t.pw, program: t.plan }))}
                          busyDays={new Set((mine?.linked ?? []).filter((l) => l.status === 'planned' && l.scheduled_at).map((l) => isoDay(new Date(l.scheduled_at!))))}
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
          <h2 className="text-2xl">Reminders for tomorrow</h2>
          <p className="mt-1 text-sm text-muted">The message is ready; you only press send.</p>
          <ul className="mt-3 divide-y divide-line">
            {tomorrow.map((s) => {
              const a = s.athletes, when = new Date(s.scheduled_at);
              const text = `Hi ${a?.first_name ?? ''}, a quick reminder: tomorrow (${when.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}) at ${hhmm(when)} we train together${s.title ? ` (${s.title})` : ''}. See you then!`;
              const wa = a?.phone ? waNumber(a.phone) : '';
              return (
                <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <span><b>{hhmm(when)} · {fullName(a)}</b> <span className="text-sm text-muted">{formatLabel(s.format)} · {s.title}</span></span>
                  <span className="flex gap-2">
                    {wa && <a className="btn btn-quiet min-h-9 px-3 text-sm" target="_blank" rel="noopener" href={`https://wa.me/${wa}?text=${encodeURIComponent(text)}`}>WhatsApp</a>}
                    {a?.email && <a className="btn btn-quiet min-h-9 px-3 text-sm" href={`mailto:${a.email}?subject=${encodeURIComponent(`Reminder: training tomorrow at ${hhmm(when)}`)}&body=${encodeURIComponent(text)}`}>E-mail</a>}
                    {!wa && !a?.email && <span className="text-sm text-muted">No phone or e-mail saved</span>}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <p className="mt-6 text-sm text-muted max-md:hidden">
        {coach ? 'Click an empty hour to plan a session or publish a class there. Click a session or class to see it, or drag a session to another day or hour (on a phone: hold it, then move). Dashed blocks are classes nobody booked yet; Classes shows all of them with who booked.'
          : 'Click an empty hour to plan a program workout there, or drag a workout from "To plan" onto an hour. Drag your own workouts to another day or hour (on a phone: hold one, then move). Your coach plans PT and duo sessions; book a class with Classes or by tapping a dashed block.'}
      </p>

      {/* day view (tablet and desktop, after clicking a date) */}
      {dayMode && (
        <div className="max-md:hidden">
          <button className="btn btn-quiet mt-3" onClick={() => setDayMode(false)}>← Back to week</button>
          {dayView(dayScrollerWide)}
        </div>
      )}

      {/* week grid (tablet and desktop) */}
      <div ref={scroller} className={`mt-3 h-[min(70dvh,760px)] overflow-y-auto rounded-lg border border-line max-md:hidden ${dayMode ? 'md:hidden' : ''}`}>
        <div className="grid grid-cols-[56px_repeat(7,minmax(0,1fr))]">
          <div className="sticky top-0 z-20 h-11 border-b border-line bg-ground" />
          {days.map((d) => (
            <button key={isoDay(d)} type="button" onClick={() => { setSelPick(isoDay(d)); setDayMode(true); }} aria-label={`Show ${longDay(d)}`}
              className={`sticky top-0 z-20 flex h-11 items-center justify-center gap-1 border-b border-l border-line bg-ground text-center hover:bg-raised ${isoDay(d) === today ? 'text-ember' : ''}`}>
              <span className="text-xs text-muted">{d.toLocaleDateString('en-GB', { weekday: 'short' })}</span> <b className="figure text-xl">{d.getDate()}</b>
            </button>
          ))}
          {!coach && todos.some((t) => t.day >= monKey && t.day <= isoDay(last)) && (
            <>
              <div className="sticky top-11 z-20 border-b border-line bg-ground py-2 pr-2 text-right text-xs text-muted">To plan</div>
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
      {showClasses && <Modal title="Classes" onClose={() => { setShowClasses(false); setFocusClass(''); reload(); }}><ClassesView embedded focus={focusClass} onChange={reload} /></Modal>}
      {classAt && <ClassForm c={null} at={classAt} onClose={() => setClassAt(null)} onDone={() => { setClassAt(null); reload(); }} />}
      {planOwn && <OwnPlanDialog at={planOwn.at} todo={planOwn.todo} todos={todos} onClose={() => setPlanOwn(null)} onDone={() => { setPlanOwn(null); reload(); }} />}
    </>
  );
}

function PlanDialog({ at, athletes, programs, saved = '', onClose, onDone, onClass }: { at: string; athletes: AthleteOption[]; programs: Programs; saved?: string; onClose: () => void; onDone: () => void; onClass: () => void }) {
  const { plans, templates, assigns, links } = programs;
  const [date, time] = at.split('T');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [minutes, setMinutes] = useState(60);
  const [format, setFormat] = useState<Format>('pt');
  const [purpose, setPurpose] = useState<'' | 'intake' | 'review' | 'nutrition'>('');   // a PT slot can be an intake or a review talk
  const [picked, setPicked] = useState<string[]>([]);
  const [day, setDay] = useState(date);
  const many = format !== 'pt';
  // who gives it: you or a colleague coach of the company you work in (the session lands in their calendar)
  const [team, setTeam] = useState<{ id: string; name: string }[]>([]);
  const [company, setCompany] = useState<string | null>(null);
  const [me, setMe] = useState('');
  const [giver, setGiver] = useState('');
  useEffect(() => {
    let live = true;
    (async () => {
      const [uid, { data: mine }] = await Promise.all([userId(), supabase.from('company_members').select('company_id').eq('status', 'active').eq('is_coach', true)]);
      const co = (await workingCompany()) ?? mine?.[0]?.company_id ?? null;
      if (!live) return;
      setMe(uid); setGiver(uid); setCompany(co);
      if (!co) return;
      const { data } = await supabase.rpc('company_team', { p_company: co });
      if (live) setTeam((data ?? []).filter((m) => m.status === 'active' && m.is_coach).map((m) => ({ id: m.user_id, name: m.user_id === uid ? `${m.name || 'Me'} (me)` : m.name || m.email || 'Coach' })));
    })();
    return () => { live = false; };
  }, []);

  const tplsOf = (planId: string) => (planId === SAVED ? templates.filter((t) => t.plan_id === null && t.saved !== false) : templates.filter((t) => t.plan_id === planId));
  const savedList = tplsOf(SAVED);
  const assignsOf = (athleteId: string) => assigns.filter((a) => a.athlete_id === athleteId && plans.some((p) => p.id === a.plan_id));
  const progressOf = (athleteId: string, planId: string) => programProgress(tplsOf(planId), links.filter((l) => l.athlete_id === athleteId));
  // suggestion for one athlete: their (first) active program and the next workout in it
  const suggest = (athleteId: string | undefined) => {
    const a = athleteId ? assignsOf(athleteId)[0] : undefined;
    return a ? { plan: a.plan_id, tpl: progressOf(athleteId!, a.plan_id).next?.id ?? '' } : { plan: '', tpl: '' };
  };
  const [athlete, setAthlete] = useState(athletes[0]?.athlete ?? '');
  const [planId, setPlanId] = useState(() => (saved ? SAVED : suggest(athletes[0]?.athlete).plan));
  const [tplId, setTplId] = useState(() => (saved ? saved : suggest(athletes[0]?.athlete).tpl));
  const lead = many ? picked[0] : athlete;   // whose progress marks the workout list
  const leadState = lead && planId ? progressOf(lead, planId).state : null;

  function pickTpl(id: string) {
    setTplId(id);
    const t = templates.find((x) => x.id === id);
    if (t?.est_minutes) setMinutes(t.est_minutes);
  }
  function follow(athleteId: string | undefined) {   // move program + workout along with the chosen athlete
    if (planId === SAVED) return;   // a saved workout was picked on purpose: keep it
    const s = suggest(athleteId);
    setPlanId(s.plan); pickTpl(s.tpl);
  }

  async function plan(form: FormData) {
    const ids = many ? picked : [athlete].filter(Boolean);
    if (!ids.length) return setError(many ? 'Tick at least one athlete.' : 'Choose an athlete.');
    if (format === 'duo' && ids.length !== 2) return setError('A duo training has exactly two athletes.');
    const when = new Date(`${day}T${form.get('time') || '09:00'}`);
    const talk = format === 'pt' && purpose ? purpose : null;
    const tpl = talk ? undefined : templates.find((t) => t.id === tplId);
    const title = String(form.get('title') ?? '').trim() || (talk ? TALK[talk].title : '') || tpl?.title || formatLabel(format);
    const group = many ? crypto.randomUUID() : null;
    const by = giver || me || await userId();
    setPending(true); setError('');
    const { data: wos, error } = await supabase.from('workouts').insert(ids.map((id) => ({
      athlete_id: id, coach_id: by, ...(by !== me && company ? { company_id: company } : {}), title, kind: talk ? 'other' : (form.get('kind') as Kind) || tpl?.kind || 'strength', format, group_id: group, purpose: talk,
      scheduled_at: when.toISOString(), plan_workout_id: tpl?.id ?? null, source: 'coach', planned_minutes: clampMin(minutes),
      assignment_id: tpl ? assigns.find((a) => a.athlete_id === id && a.plan_id === tpl.plan_id)?.id ?? null : null,
    }))).select('id');
    if (!error && wos?.length && tpl) {
      // copy the program's exercises to every participant; the prescription becomes the target they log against
      const { data: items } = await supabase.from('plan_items').select('*').eq('plan_workout_id', tpl.id).order('position');
      if (items?.length) await supabase.from('workout_exercises').insert(wos.flatMap((wo) => items.map((it) => ({
        workout_id: wo.id, position: it.position, exercise_id: it.exercise_id, exercise_name: it.exercise_name, group_label: it.group_label, notes: it.notes,
        target: Object.fromEntries(Object.entries({ sets: it.sets, reps_min: it.reps_min, reps_max: it.reps_max, load_kg: it.load_kg, load_pct_1rm: it.load_pct_1rm, rpe: it.rpe, rest_s: it.rest_s, duration_s: it.duration_s, distance_m: it.distance_m, pace_s_per_km: it.pace_s_per_km }).filter(([, x]) => x != null)),
      }))));
    }
    setPending(false);
    if (error) return setError(by !== me ? 'The session could not be planned for this coach. Check that the athlete is a client of your company.' : 'The session could not be planned. Try again.');
    if (by !== me) toast(`Planned for ${team.find((t) => t.id === by)?.name ?? 'your colleague'}: it is in their calendar.`);
    onDone();
  }

  /** "Hyrox in 12 weken · week 3 of 12 · 7/48 done · next: Week 3 · Thu · Kracht B" for each active program. */
  function programStatus(id: string, compact = false) {
    const list = assignsOf(id);
    if (!list.length) return <span className="text-muted">No program assigned</span>;
    return (
      <>
        {list.map((a) => {
          const p = plans.find((x) => x.id === a.plan_id)!, pr = progressOf(id, a.plan_id), wk = programWeek(a.start_date, day, p.duration_weeks);
          const when = wk === 0 ? 'starts ' + new Date(`${a.start_date}T12:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
            : p.duration_weeks && wk > p.duration_weeks ? 'past the last week' : `week ${wk}${p.duration_weeks ? ` of ${p.duration_weeks}` : ''}`;
          return (
            <span key={a.id} className="block">
              <span className="font-semibold">{p.title}</span> · {when} · {pr.done}/{pr.total} done{pr.planned ? `, ${pr.planned} planned` : ''}
              {!compact && <span className="block text-muted">{pr.next ? `Next: ${workoutLabel(pr.next)}` : 'All workouts are done or planned.'}</span>}
              {compact && pr.next && <span className="text-muted"> · next: {workoutLabel(pr.next)}</span>}
            </span>
          );
        })}
      </>
    );
  }

  function toggle(id: string) {
    const nx = picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id];
    if (nx[0] !== picked[0]) follow(nx[0]);
    setPicked(nx);
  }
  const mark = (id: string) => { const st = leadState?.get(id); return st === 'done' ? ' · done' : st === 'planned' ? ' · planned' : st === 'skipped' ? ' · skipped' : ''; };
  return (
    <Modal title="Plan a session" onClose={onClose}>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-md border border-line bg-raised px-4 py-3">
        <p className="text-sm">A class athletes book themselves: group training, spinning or Swiss Jump.</p>
        <button type="button" onClick={onClass} className="btn btn-quiet min-h-10 px-3 text-sm">Publish a class at this hour</button>
      </div>
      {!athletes.length ? (
        <p className="text-muted">You have no athletes yet. <Link className="underline" href="/app/athletes">Add one first.</Link></p>
      ) : (
        <form action={plan} className="grid gap-4 sm:grid-cols-2">
          <fieldset className="sm:col-span-2">
            <legend className="mb-1.5 text-sm">Session</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {formats.map((f) => (
                <label key={f.v} className="flex min-h-11 cursor-pointer items-center justify-center rounded-md border border-line bg-raised px-2 text-center text-sm font-semibold has-checked:border-ember has-checked:bg-ember-soft has-focus-visible:ring-2 has-focus-visible:ring-ember">
                  <input type="radio" name="format" value={f.v} checked={format === f.v} onChange={() => { setFormat(f.v); setError(''); follow(f.v === 'pt' ? athlete : picked[0]); }} className="sr-only" />{f.l}
                </label>
              ))}
            </div>
          </fieldset>
          {format === 'pt' && (
            <fieldset className="sm:col-span-2">
              <legend className="mb-1.5 text-sm">What kind of session</legend>
              <div className="flex flex-wrap gap-2">
                {([['', 'Training'], ['intake', 'Intake'], ['review', 'Follow-up review'], ['nutrition', 'Nutrition talk']] as const).map(([v, l]) => (
                  <button key={v} type="button" aria-pressed={purpose === v} onClick={() => { setPurpose(v); if (v) setMinutes(v === 'review' ? 30 : 60); }}
                    className="btn btn-quiet min-h-10 px-3 text-sm aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface">{l}</button>
                ))}
              </div>
              {purpose && <p className="mt-1.5 text-sm text-muted">{TALK[purpose].coach} Open the session to fill in the form.</p>}
            </fieldset>
          )}
          {(format === 'group' || format === 'spinning' || format === 'swissjump' || format === 'boxing') && (
            <p className="text-sm text-muted sm:col-span-2">Want athletes to sign up themselves? <button type="button" onClick={onClass} className="underline underline-offset-4">Publish a class</button> instead.</p>
          )}
          {many ? (
            <fieldset className="sm:col-span-2">
              <legend className="mb-1.5 text-sm">{format === 'duo' ? 'The two athletes' : 'Participants'} <span className="text-muted">({picked.length} ticked)</span></legend>
              <div className="grid max-h-64 gap-1 overflow-y-auto rounded-md border border-line p-2">
                {athletes.map((a) => (
                  <label key={a.athlete} className="flex min-h-10 cursor-pointer items-start gap-2.5 rounded px-2 py-1.5 hover:bg-raised">
                    <input type="checkbox" checked={picked.includes(a.athlete)} onChange={() => toggle(a.athlete)} className="mt-1 size-4 accent-[var(--ember)]" />
                    <span>{a.name}<span className="block text-xs">{programStatus(a.athlete, true)}</span></span>
                  </label>
                ))}
              </div>
            </fieldset>
          ) : (
            <div className="sm:col-span-2">
              <label><span className="mb-1.5 block text-sm">Athlete</span>
                <select value={athlete} onChange={(e) => { setAthlete(e.target.value); follow(e.target.value); }} className="field">
                  {athletes.map((a) => <option key={a.athlete} value={a.athlete}>{a.name}</option>)}
                </select>
              </label>
              {athlete && <p className="mt-2 rounded-md border border-line bg-raised px-3 py-2 text-sm" aria-live="polite">{programStatus(athlete)}</p>}
            </div>
          )}
          <div className="sm:col-span-2"><DateField value={day} onChange={setDay} required /></div>
          <label><span className="mb-1.5 block text-sm">Time</span><input name="time" type="time" required defaultValue={time} step={60} className="field" /></label>
          <Duration value={minutes} onChange={setMinutes} />
          {team.length > 1 && (
            <label><span className="mb-1.5 block text-sm">Given by</span>
              <select value={giver} onChange={(e) => setGiver(e.target.value)} className="field">
                {team.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </label>
          )}
          {!(format === 'pt' && purpose) && <>
          <label className="sm:col-span-2"><span className="mb-1.5 block text-sm">Program</span>
            <select value={planId} onChange={(e) => { setPlanId(e.target.value); const nx = lead && e.target.value ? progressOf(lead, e.target.value).next : null; pickTpl(nx?.id ?? tplsOf(e.target.value)[0]?.id ?? ''); }} className="field">
              <option value="">No program: empty session</option>
              {savedList.length > 0 && <option value={SAVED}>Saved workouts ({savedList.length})</option>}
              {plans.map((p) => <option key={p.id} value={p.id}>{p.title}{lead && assignsOf(lead).some((a) => a.plan_id === p.id) ? ' (assigned)' : ''}</option>)}
            </select>
          </label>
          {planId && (
            <label className="sm:col-span-2"><span className="mb-1.5 block text-sm">{planId === SAVED ? 'Saved workout' : 'Workout'}</span>
              <select value={tplId} onChange={(e) => pickTpl(e.target.value)} className="field">
                {tplsOf(planId).map((t) => <option key={t.id} value={t.id}>{t.plan_id ? workoutLabel(t) : `${t.title}${t.est_minutes ? ` · ${t.est_minutes} min` : ''}${t.owner_id && t.owner_id !== me ? ' · from a colleague' : ''}`}{t.plan_id ? mark(t.id) : ''}</option>)}
              </select>
            </label>
          )}
          <label><span className="mb-1.5 block text-sm">Title</span><input name="title" maxLength={140} placeholder={templates.find((t) => t.id === tplId)?.title ?? formatLabel(format)} className="field" /></label>
          <label><span className="mb-1.5 block text-sm">Focus</span>
            <select name="kind" className="field"><option value="">From program</option>{kinds.map((k) => <option key={k.v} value={k.v}>{k.l}</option>)}</select>
          </label>
          </>}
          {error && <p role="alert" className="text-sm text-danger sm:col-span-2">{error}</p>}
          <SubmitButton className="btn btn-primary sm:col-span-2" busy={pending}>{pending ? 'Planning…' : 'Plan session'}</SubmitButton>
        </form>
      )}
    </Modal>
  );
}

function SessionDialog({ u, coach, onClose, onChanged, onManage }: { u: Unit; coach: boolean; onClose: () => void; onChanged: () => void; onManage: (classId: string) => void }) {
  const s = u.s, ids = u.all.map((x) => x.id), cls = u.cls;
  const [error, setError] = useState('');
  const [minutes, setMinutes] = useState(s.planned_minutes);
  const [saved, setSaved] = useState('');
  const [busy, setBusy] = useState(false);
  const ex = [...s.workout_exercises].sort((a, b) => a.position - b.position);
  const group = s.format !== 'pt' && s.format !== 'self';
  const own = s.format === 'self';
  const [opened] = useState(() => Date.now());
  const future = new Date(s.scheduled_at).getTime() > opened;
  const when = new Date(s.scheduled_at);
  const [day, setDay] = useState(isoDay(when));
  const [time, setTime] = useState(hhmm(when));

  async function saveMinutes() {
    const { error } = await supabase.from('workouts').update({ planned_minutes: clampMin(minutes) }).in('id', ids);
    if (error) return setError('The duration could not be saved.');
    setSaved('Saved'); onChanged();   // reload the calendar so the block gets its new length
  }
  async function remove(only?: Session) {
    if (cls && only) return unbook(only);
    const what = only ? `${fullName(only.athletes)} from "${s.title}"` : `"${s.title}"${group ? ` for all ${u.all.length} participants` : ` for ${fullName(s.athletes)}`}`;
    if (!confirm(`Delete ${what}?`)) return;
    const { error } = await supabase.from('workouts').delete().in('id', only ? [only.id] : ids);
    if (error) return setError('The session could not be deleted.');
    onChanged();
  }
  /** cancel a class booking: the coach for a participant, the athlete for themselves */
  async function unbook(only?: Session) {
    if (!cls) return;
    if (!confirm(only ? `Remove ${fullName(only.athletes)} from ${classTitle(cls)}? Their place frees up.` : `Cancel your booking for ${classTitle(cls)}?`)) return;
    setBusy(true);
    const { error } = await supabase.rpc('cancel_booking', only ? { p_class: cls.id, p_athlete: only.athlete_id } : { p_class: cls.id });
    setBusy(false);
    if (error) return setError(bookingError(error.message));
    onChanged();
  }
  async function book() {
    if (!cls) return;
    setBusy(true); setError('');
    const { error } = await supabase.rpc('book_class', { p_class: cls.id });
    setBusy(false);
    if (error) return setError(bookingError(error.message));
    onChanged();
  }
  /** athlete, full class: join the waitlist and show the place you got */
  const [place, setPlace] = useState<number | null>(null);
  async function wait() {
    if (!cls) return;
    setBusy(true); setError('');
    const { data, error } = await supabase.rpc('join_waitlist', { p_class: cls.id });
    setBusy(false);
    if (error) return setError(bookingError(error.message));
    setPlace((data as { position: number }).position);
  }
  /** athlete: move or unplan their own training */
  async function move() {
    const at = new Date(`${day}T${time}`);
    const { error } = await supabase.from('workouts').update({ scheduled_at: at.toISOString() }).eq('id', s.id);
    if (error) return setError('The session could not be moved.');
    onChanged();
  }
  /** athlete: could not do it, so it is marked skipped and leaves the to-do list (the coach sees it) */
  async function skipIt() {
    if (!confirm(`Mark "${s.title}" as not done? It leaves your to-do list; your coach sees it was skipped.`)) return;
    const { error } = await supabase.from('workouts').update({ status: 'skipped' }).eq('id', s.id);
    if (error) return setError('This could not be saved. Try again.');
    onChanged();
  }
  async function unplan() {
    if (!confirm(s.plan_workout_id ? `Take "${s.title}" out of your calendar? It goes back to your program to plan again later.` : `Delete "${s.title}"?`)) return;
    const { error } = await supabase.from('workouts').delete().eq('id', s.id);
    if (error) return setError('The session could not be removed.');
    onChanged();
  }

  const range = `${when.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })} · ${hhmm(when)}–${hhmm(when.getTime() + s.planned_minutes * 60e3)}`;

  if (cls && !u.all.length) {
    // a class with no row for this user: the coach sees an empty class, the athlete a class open to book
    const left = cls.capacity - cls.booked;
    return (
      <Modal title={classTitle(cls)} onClose={onClose}>
        <p className="text-muted">{range}{cls.location ? ` · ${cls.location}` : ''}</p>
        <p className="mt-3 font-semibold">{cls.booked} of {cls.capacity} places taken{left > 0 ? ` · ${left} free` : ' · full'}</p>
        {cls.info && <p className="mt-3 whitespace-pre-wrap text-muted">{cls.info}</p>}
        {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
        {coach
          ? <button onClick={() => onManage(cls.id)} className="btn btn-primary mt-5 w-full">Manage class</button>
          : future && left > 0
            ? <button onClick={book} disabled={busy} className="btn btn-primary mt-5 w-full">{busy ? 'Booking…' : 'Book my place'}</button>
            : future
              ? (place
                ? <p className="mt-5 text-sm">This class is full. You are number {place} on the waitlist: if a place frees up, you are booked and get a message.</p>
                : <button onClick={wait} disabled={busy} className="btn btn-quiet mt-5 w-full">{busy ? 'Joining…' : 'Full · join the waitlist'}</button>)
              : <p className="mt-5 text-sm text-muted">This class has started.</p>}
      </Modal>
    );
  }

  return (
    <Modal title={coach ? (group ? (cls ? classTitle(cls) : formatLabel(s.format)) : fullName(s.athletes)) : s.title} onClose={onClose}>
      <p className="text-muted">{range} · {status(s.status)}{cls?.location ? ` · ${cls.location}` : ''}</p>
      <p className="mt-3 text-xl font-semibold">{coach ? s.title : formatLabel(s.format)}</p>
      {cls && <p className="mt-1 text-sm text-muted">Class · {cls.booked} of {cls.capacity} places taken</p>}
      {coach && own && <p className="mt-1 text-sm text-muted">Planned by the athlete as their own training.</p>}
      {s.plan_workouts?.plans && (
        <p className="mt-1 text-sm text-muted">
          {s.plan_workouts.plans.title} · {workoutLabel(s.plan_workouts)}{s.plan_workouts.plans.duration_weeks ? ` (of ${s.plan_workouts.plans.duration_weeks} weeks)` : ''}
        </p>
      )}
      {coach && group && (
        <ul className="mt-3 divide-y divide-line rounded-md border border-line">
          {u.all.map((x) => (
            <li key={x.id} className="flex min-h-11 items-center justify-between gap-3 px-3">
              <span>{fullName(x.athletes)}</span>
              {(u.all.length > 1 || cls) && <button onClick={() => remove(x)} disabled={busy} className="text-sm text-muted underline underline-offset-4 hover:text-danger">Remove</button>}
            </li>
          ))}
        </ul>
      )}
      {s.purpose ? (
        <>
          <p className="mt-3 text-sm">{coach ? TALK[s.purpose].coach : TALK[s.purpose].athlete}</p>
          {coach && <Link href={`/app/athletes/assess?athlete=${s.athlete_id}&w=${s.id}&kind=${s.purpose}`} className="btn btn-primary mt-5 w-full">{TALK[s.purpose].fill}</Link>}
        </>
      ) : <>
      {ex.length ? (
        <ol className="mt-4 list-decimal space-y-1 pl-5">{ex.map((e) => <li key={e.position + e.exercise_name}>{e.exercise_name}</li>)}</ol>
      ) : <p className="mt-3 text-sm text-muted">{coach || !own ? (coach ? 'No exercises yet.' : 'Your coach has not added exercises yet.') : 'No exercises listed.'}</p>}
      <Link href={`/app/workout?id=${s.id}`} className="btn btn-primary mt-5 w-full">Open workout</Link>
      </>}
      {coach && !own && s.status === 'planned' && !cls && (
        <div className="mt-5 flex items-end gap-3">
          <Duration value={minutes} onChange={setMinutes} />
          <button onClick={saveMinutes} disabled={minutes === s.planned_minutes} className="btn btn-quiet">Save duration</button>
          <span aria-live="polite" className="pb-3 text-sm text-muted">{saved}</span>
        </div>
      )}
      {!coach && own && s.status === 'planned' && (
        <div className="mt-5 grid grid-cols-[1fr_auto] items-end gap-3">
          <div className="col-span-2"><DateField value={day} onChange={setDay} /></div>
          <label><span className="mb-1.5 block text-sm">Time</span><input type="time" step={60} value={time} onChange={(e) => setTime(e.target.value)} className="field" /></label>
          <button onClick={move} disabled={day === isoDay(when) && time === hhmm(when)} className="btn btn-quiet">Move</button>
        </div>
      )}
      {!coach && !own && !cls && <p className="mt-4 text-sm text-muted">Your coach planned this session. To change the time, send your coach a message.</p>}
      {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
      {coach && !own && !cls && <button onClick={() => remove()} className="btn btn-quiet mt-6 text-danger">Delete session</button>}
      {coach && cls && <button onClick={() => onManage(cls.id)} className="btn btn-quiet mt-6">Manage class: who booked, edit, delete</button>}
      {!coach && own && ['planned', 'in_progress'].includes(s.status) && (
        <div className="mt-6 flex flex-wrap gap-2">
          <button onClick={skipIt} className="btn btn-quiet">Couldn&apos;t do it</button>
          {s.status === 'planned' && <button onClick={unplan} className="btn btn-quiet text-danger">{s.plan_workout_id ? 'Take out of my calendar' : 'Delete'}</button>}
        </div>
      )}
      {!coach && cls && s.status === 'planned' && future && <button onClick={() => unbook()} disabled={busy} className="btn btn-quiet mt-6 text-danger">Cancel my booking</button>}
    </Modal>
  );
}

/** Athlete: put a program workout in the calendar at a moment that suits them, or start it now. */
function OwnPlanDialog({ at, todo, todos, onClose, onDone }: { at: string; todo?: Todo; todos: Todo[]; onClose: () => void; onDone: () => void }) {
  const router = useRouter();
  const [date, time0] = at.split('T');
  const [pick, setPick] = useState(todo ? todo.pw.id : todos[0]?.pw.id ?? '');
  const [day, setDay] = useState(date);
  const [time, setTime] = useState(time0);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const t = todos.find((x) => x.pw.id === pick);

  async function plan() {
    if (!t) return;
    setBusy(true); setError('');
    try { await planProgramWorkout(t.a, t.pw, new Date(`${day}T${time}`)); onDone(); }
    catch (e) { setBusy(false); setError(friendly(e)); }
  }
  async function startNow() {
    if (!t) return;
    setBusy(true); setError('');
    try { router.push(`/app/workout?id=${await startProgramWorkout(t.a, t.pw)}`); }
    catch (e) { setBusy(false); setError(friendly(e)); }
  }

  return (
    <Modal title="Plan a workout" onClose={onClose}>
      {!todos.length ? (
        <p className="text-muted">All workouts of your program are planned or done. PT and duo sessions are planned by your coach; classes you book with the Classes button at the top of your calendar.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="sm:col-span-2"><span className="mb-1.5 block text-sm">Workout from your program</span>
            <select value={pick} onChange={(e) => setPick(e.target.value)} className="field">
              {todos.map((x) => <option key={x.pw.id} value={x.pw.id}>{x.plan} · {workoutLabel(x.pw)}</option>)}
            </select>
          </label>
          {t && <p className="text-sm text-muted sm:col-span-2">Suggested for {new Date(`${t.day}T12:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}{t.pw.est_minutes ? ` · about ${t.pw.est_minutes} min` : ''}. Any day that suits you is fine.</p>}
          <div className="sm:col-span-2"><DateField value={day} onChange={setDay} required /></div>
          <label><span className="mb-1.5 block text-sm">Time</span><input type="time" required step={60} value={time} onChange={(e) => setTime(e.target.value)} className="field" /></label>
          {error && <p role="alert" className="text-sm text-danger sm:col-span-2">{error}</p>}
          <button onClick={plan} disabled={busy || !t || !day || !time} className="btn btn-primary">{busy ? 'Saving…' : 'Put in my calendar'}</button>
          <button onClick={startNow} disabled={busy || !t} className="btn btn-quiet">Start now</button>
        </div>
      )}
    </Modal>
  );
}

const clampMin = (m: number) => Math.min(600, Math.max(5, Math.round(m) || 60));

/**
 * Planned length in minutes. Typed freely (no browser step check that rejects 50 or 70, no 0 while the field is
 * empty); checked when leaving the field: 5 to 600. The common lengths are one tap away.
 */
function Duration({ value, onChange }: { value: number; onChange: (m: number) => void }) {
  const [text, setText] = useState(String(value));
  const [seen, setSeen] = useState(value);
  if (value !== seen) { setSeen(value); setText(String(value)); }   // set from outside (a program's length)
  const commit = (t: string) => { const m = clampMin(Number(t.replace(',', '.'))); setText(String(m)); onChange(m); };
  return (
    <div>
      <label><span className="mb-1.5 block text-sm">Duration (min)</span>
        <input type="text" inputMode="numeric" pattern="[0-9]*" value={text} aria-describedby="duration-hint"
          onChange={(e) => { const t = e.target.value.replace(/[^0-9]/g, '').slice(0, 3); setText(t); if (t && Number(t) >= 5 && Number(t) <= 600) onChange(Number(t)); }}
          onBlur={(e) => commit(e.target.value)} className="field" /></label>
      <div className="mt-1.5 flex flex-wrap gap-1" id="duration-hint">
        {[30, 45, 60, 75, 90].map((m) => (
          <button key={m} type="button" aria-pressed={value === m} onClick={() => commit(String(m))}
            className="min-h-8 rounded-full border border-line px-2.5 text-xs hover:border-muted aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface">{m}</button>
        ))}
      </div>
    </div>
  );
}

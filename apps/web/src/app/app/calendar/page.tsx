'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';
import { byProgramOrder, programProgress, programWeek, workoutLabel } from '@trainbord/core/progress';
import { Modal } from '@/components/modal';
import { type AthleteOption, type Format, type Kind, formatLabel, formats, fullName, isoDay, kindBorder, kinds, myAthletes, waNumber } from '@/lib/data';
import { myAthleteId } from '@/lib/nutrition';
import { useRole } from '@/lib/role';
import { supabase, userId } from '@/lib/supabase';

// Same agenda as the original Trainbord app: 24-hour week grid that opens around the current hour,
// tap an empty hour to plan, overlapping sessions side by side, a list per day on phones, reminders for tomorrow.
// Coaches see everything they planned; athletes see the same sessions (their own rows), read-only and live.

type Athlete = { first_name: string; last_name: string; phone: string; email: string };
type Session = {
  id: string; group_id: string | null; format: string; title: string; kind: Kind; status: string; scheduled_at: string;
  ended_at: string | null; started_at: string | null; planned_minutes: number;
  athletes: Athlete | null; workout_exercises: { exercise_name: string; position: number }[];
  plan_workouts: { week: number; day: number | null; title: string; plans: { title: string; duration_weeks: number | null } | null } | null;
};
/** One block in the calendar: a single session, or all rows of a duo/group session. */
type Unit = { key: string; s: Session; all: Session[] };
type Template = { id: string; plan_id: string; week: number; day: number | null; position: number; title: string; kind: Kind; est_minutes: number | null };
type PlanRow = { id: string; title: string; duration_weeks: number | null };
type Assign = { id: string; athlete_id: string; plan_id: string; start_date: string };
type Link = { athlete_id: string; plan_workout_id: string | null; status: string };
/** Everything the plan dialog needs to show who is on which program and where they are. */
type Programs = { plans: PlanRow[]; templates: Template[]; assigns: Assign[]; links: Link[] };
type Ev = { u: Unit; st: number; en: number; lane: number; lanes: number };

const PX = 52;                       // pixels per hour
const HOURS = [...Array(24).keys()];
const SEL = 'id, group_id, format, title, kind, status, scheduled_at, started_at, ended_at, planned_minutes, athletes(first_name, last_name, phone, email), workout_exercises(exercise_name, position), plan_workouts(week, day, title, plans(title, duration_weeks))';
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

/** Rows of one duo or group session (same group_id) become one block. */
function units(list: Session[]): Unit[] {
  const by = new Map<string, Session[]>();
  for (const s of list) { const k = s.group_id ?? s.id; by.set(k, [...(by.get(k) ?? []), s]); }
  return [...by].map(([key, all]) => ({ key, s: all[0], all }));
}

/** Who is in it, as short as fits a calendar block. */
function who(u: Unit, coach: boolean) {
  if (!coach) return formatLabel(u.s.format);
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
  const w = useSearchParams().get('w');
  const mon = monday(w ? new Date(`${w}T12:00`) : new Date());
  const monKey = isoDay(mon);
  const days = Array.from({ length: 7 }, (_, i) => addDays(mon, i));
  const [sessions, setSessions] = useState<Session[] | null>(null);
  const [tomorrow, setTomorrow] = useState<Session[]>([]);
  const [athletes, setAthletes] = useState<AthleteOption[]>([]);
  const [programs, setPrograms] = useState<Programs>({ plans: [], templates: [], assigns: [], links: [] });
  const [error, setError] = useState('');
  const [planAt, setPlanAt] = useState<string | null>(null);   // 'YYYY-MM-DDTHH:MM' when the plan dialog is open
  const [open, setOpen] = useState<Unit | null>(null);
  const [v, setV] = useState(0);
  const reload = () => setV((x) => x + 1);
  const scroller = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState(() => Date.now());   // moves the 'now' line every minute
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 60e3); return () => clearInterval(t); }, []);

  useEffect(() => {
    let live = true;
    (async () => {
      // coach: everything they planned; athlete: their own sessions, whoever planned them
      const [col, id] = coach ? ['coach_id', await userId()] : ['athlete_id', await myAthleteId().catch(() => '')];
      const from = new Date(`${monKey}T00:00`);
      const t0 = new Date(); t0.setHours(0, 0, 0, 0); const tm = addDays(t0, 1);
      const [week, tom] = await Promise.all([
        supabase.from('workouts').select(SEL).eq(col, id).gte('scheduled_at', from.toISOString()).lt('scheduled_at', addDays(from, 7).toISOString()).order('scheduled_at'),
        coach ? supabase.from('workouts').select(SEL).eq(col, id).eq('status', 'planned').gte('scheduled_at', tm.toISOString()).lt('scheduled_at', addDays(tm, 1).toISOString()).order('scheduled_at')
          : Promise.resolve({ data: [] }),
      ]);
      if (!live) return;
      if (week.error) setError('The calendar could not be loaded. Reload the page to try again.');
      setSessions((week.data as Session[] | null) ?? []);
      setTomorrow((tom.data as Session[] | null) ?? []);
    })();
    return () => { live = false; };
  }, [monKey, v, coach]);

  // the coach's and the athlete's calendars are the same rows: changes on either side show up live
  useEffect(() => {
    const ch = supabase.channel('calendar').on('postgres_changes', { event: '*', schema: 'public', table: 'workouts' }, () => setV((x) => x + 1)).subscribe();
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
        supabase.from('plan_workouts').select('id, plan_id, week, day, position, title, kind, est_minutes').eq('owner_id', me),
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
  const evs = units(sessions ?? []).map((u) => {
    const s = u.s, st = new Date(s.scheduled_at).getTime();
    const en = s.status === 'completed' && s.ended_at ? Math.max(new Date(s.ended_at).getTime(), st + 15 * 60e3) : st + s.planned_minutes * 60e3;
    return { u, st, en };
  });
  const nPlan = evs.filter((e) => e.u.s.status === 'planned').length, nDone = evs.filter((e) => e.u.s.status === 'completed').length;
  const last = days[6];
  const range = `${mon.toLocaleDateString('en-GB', { day: 'numeric', month: mon.getMonth() === last.getMonth() ? undefined : 'short' })} – ${last.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}`;
  const go = (d: Date) => router.push(`/app/calendar?w=${isoDay(d)}`);
  const nextSlot = () => {
    const d = new Date(); d.setMinutes(0, 0, 0); d.setHours(d.getHours() + 1);
    return isoDay(d) >= monKey && isoDay(d) <= isoDay(last) ? `${isoDay(d)}T${String(d.getHours()).padStart(2, '0')}:00` : `${monKey}T09:00`;
  };

  const evButton = (e: Ev, grid: boolean) => {
    const top = (e.st - new Date(e.st).setHours(0, 0, 0, 0)) / 36e5 * PX;
    const style = grid ? { top, height: Math.max(26, (e.en - e.st) / 36e5 * PX - 3), left: `calc(${(100 * e.lane) / e.lanes}% + 2px)`, width: `calc(${100 / e.lanes}% - 4px)` } : undefined;
    const s = e.u.s, label = who(e.u, coach);
    return (
      <button key={e.u.key} type="button" onClick={() => setOpen(e.u)} style={style}
        aria-label={`${status(s.status)}: ${hhmm(e.st)} to ${hhmm(e.en)}, ${formatLabel(s.format)}, ${coach ? e.u.all.map((x) => fullName(x.athletes)).join(', ') + ', ' : ''}${s.title}`}
        className={`${grid ? 'absolute z-10 overflow-hidden' : 'block w-full'} rounded-md border-l-[3px] bg-raised px-2 py-1 text-left text-xs transition hover:brightness-125 ${kindBorder[s.kind]} ${s.status === 'completed' ? 'opacity-60' : ''}`}>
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
          {coach && <button className="btn btn-primary" onClick={() => setPlanAt(nextSlot())}>Plan session</button>}
        </div>
      </div>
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
        {coach ? 'Click an empty hour to plan a session there. Click a session to see it.' : 'Your coach plans your sessions. Changes appear here right away. Click a session to see it.'}
      </p>

      {/* week grid (tablet and desktop) */}
      <div ref={scroller} className="mt-3 h-[min(70dvh,760px)] overflow-y-auto rounded-lg border border-line max-md:hidden">
        <div className="grid grid-cols-[56px_repeat(7,minmax(0,1fr))]">
          <div className="sticky top-0 z-20 border-b border-line bg-ground" />
          {days.map((d) => (
            <div key={isoDay(d)} className={`sticky top-0 z-20 border-b border-l border-line bg-ground py-2 text-center ${isoDay(d) === today ? 'text-ember' : ''}`}>
              <span className="text-xs text-muted">{d.toLocaleDateString('en-GB', { weekday: 'short' })}</span> <b className="figure text-xl">{d.getDate()}</b>
            </div>
          ))}
          <div>{HOURS.map((h) => <span key={h} style={{ height: PX }} className="block pr-2 text-right text-xs tabular-nums text-muted">{String(h).padStart(2, '0')}:00</span>)}</div>
          {days.map((d) => {
            const key = isoDay(d);
            const dayEv = lanes(evs.filter((e) => isoDay(new Date(e.st)) === key));
            return (
              <div key={key} className={`relative border-l border-line ${key === today ? 'bg-ember-soft/20' : ''}`} style={{ height: 24 * PX }}>
                {HOURS.map((h) => {
                  const at = new Date(d); at.setHours(h, 0, 0, 0);
                  const past = at.getTime() + 36e5 <= now;
                  return past || !coach
                    ? <div key={h} style={{ height: PX }} className="border-t border-line/60" aria-hidden="true" />
                    : <button key={h} type="button" style={{ height: PX }} onClick={() => setPlanAt(`${key}T${String(h).padStart(2, '0')}:00`)}
                        aria-label={`Plan on ${d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })} at ${String(h).padStart(2, '0')}:00`}
                        className="block w-full border-t border-line/60 hover:bg-raised" />;
                })}
                {key === today && <div className="absolute inset-x-0 z-10 h-0.5 bg-ember" style={{ top: (now - new Date(d).setHours(0, 0, 0, 0)) / 36e5 * PX }} aria-hidden="true" />}
                {dayEv.map((e) => evButton(e, true))}
              </div>
            );
          })}
        </div>
      </div>

      {/* list per day (phone) */}
      <ol className="mt-6 space-y-3 md:hidden">
        {days.map((d) => {
          const key = isoDay(d), dayEv = evs.filter((e) => isoDay(new Date(e.st)) === key);
          return (
            <li key={key} className={`rounded-lg border p-3 ${key === today ? 'border-ember' : 'border-line'}`}>
              <div className="flex items-center justify-between">
                <b>{d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</b>
                {coach && key >= today && <button className="btn btn-quiet min-h-9 px-3 text-sm" onClick={() => setPlanAt(`${key}T09:00`)}>+ Plan</button>}
              </div>
              <div className="mt-2 space-y-1.5">
                {dayEv.length ? dayEv.map((e) => evButton({ ...e, lane: 0, lanes: 1 }, false)) : <p className="text-sm text-muted">Nothing planned</p>}
              </div>
            </li>
          );
        })}
      </ol>

      {planAt && <PlanDialog at={planAt} athletes={athletes} programs={programs} onClose={() => setPlanAt(null)} onDone={() => { setPlanAt(null); reload(); }} />}
      {open && <SessionDialog u={open} coach={coach} onClose={() => setOpen(null)} onChanged={() => { setOpen(null); reload(); }} />}
    </>
  );
}

function PlanDialog({ at, athletes, programs, onClose, onDone }: { at: string; athletes: AthleteOption[]; programs: Programs; onClose: () => void; onDone: () => void }) {
  const { plans, templates, assigns, links } = programs;
  const [date, time] = at.split('T');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [minutes, setMinutes] = useState(60);
  const [format, setFormat] = useState<Format>('pt');
  const [picked, setPicked] = useState<string[]>([]);
  const [day, setDay] = useState(date);
  const many = format !== 'pt';

  const tplsOf = (planId: string) => templates.filter((t) => t.plan_id === planId);
  const assignsOf = (athleteId: string) => assigns.filter((a) => a.athlete_id === athleteId && plans.some((p) => p.id === a.plan_id));
  const progressOf = (athleteId: string, planId: string) => programProgress(tplsOf(planId), links.filter((l) => l.athlete_id === athleteId));
  // suggestion for one athlete: their (first) active program and the next workout in it
  const suggest = (athleteId: string | undefined) => {
    const a = athleteId ? assignsOf(athleteId)[0] : undefined;
    return a ? { plan: a.plan_id, tpl: progressOf(athleteId!, a.plan_id).next?.id ?? '' } : { plan: '', tpl: '' };
  };
  const [athlete, setAthlete] = useState(athletes[0]?.athlete ?? '');
  const [planId, setPlanId] = useState(() => suggest(athletes[0]?.athlete).plan);
  const [tplId, setTplId] = useState(() => suggest(athletes[0]?.athlete).tpl);
  const lead = many ? picked[0] : athlete;   // whose progress marks the workout list
  const leadState = lead && planId ? progressOf(lead, planId).state : null;

  function pickTpl(id: string) {
    setTplId(id);
    const t = templates.find((x) => x.id === id);
    if (t?.est_minutes) setMinutes(t.est_minutes);
  }
  function follow(athleteId: string | undefined) {   // move program + workout along with the chosen athlete
    const s = suggest(athleteId);
    setPlanId(s.plan); pickTpl(s.tpl);
  }

  async function plan(form: FormData) {
    const ids = many ? picked : [athlete].filter(Boolean);
    if (!ids.length) return setError(many ? 'Tick at least one athlete.' : 'Choose an athlete.');
    if (format === 'duo' && ids.length !== 2) return setError('A duo training has exactly two athletes.');
    const when = new Date(`${day}T${form.get('time') || '09:00'}`);
    const tpl = templates.find((t) => t.id === tplId);
    const title = String(form.get('title') ?? '').trim() || tpl?.title || formatLabel(format);
    const group = many ? crypto.randomUUID() : null;
    const me = await userId();
    setPending(true); setError('');
    const { data: wos, error } = await supabase.from('workouts').insert(ids.map((id) => ({
      athlete_id: id, coach_id: me, title, kind: (form.get('kind') as Kind) || tpl?.kind || 'strength', format, group_id: group,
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
    if (error) return setError('The session could not be planned. Try again.');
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
  const mark = (id: string) => { const st = leadState?.get(id); return st === 'done' ? ' ✓ done' : st === 'planned' ? ' · planned' : st === 'skipped' ? ' · skipped' : ''; };
  return (
    <Modal title="Plan a session" onClose={onClose}>
      {!athletes.length ? (
        <p className="text-muted">You have no athletes yet. <Link className="underline" href="/app/athletes">Add one first.</Link></p>
      ) : (
        <form action={plan} className="grid gap-4 sm:grid-cols-2">
          <fieldset className="sm:col-span-2">
            <legend className="mb-1.5 text-sm">Session</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {formats.map((f) => (
                <label key={f.v} className="flex min-h-11 cursor-pointer items-center justify-center rounded-md border border-line bg-raised px-2 text-center text-sm font-semibold has-checked:border-ember has-checked:bg-ember-soft has-focus-visible:ring-2 has-focus-visible:ring-ember">
                  <input type="radio" name="format" value={f.v} checked={format === f.v} onChange={() => { setFormat(f.v); setError(''); follow(f.v === 'pt' ? athlete : picked[0]); }} className="sr-only" />{f.l}
                </label>
              ))}
            </div>
          </fieldset>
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
          <label><span className="mb-1.5 block text-sm">Date</span><input type="date" required value={day} onChange={(e) => setDay(e.target.value)} className="field" /></label>
          <label><span className="mb-1.5 block text-sm">Time</span><input name="time" type="time" required defaultValue={time} step={900} className="field" /></label>
          <Duration value={minutes} onChange={setMinutes} />
          <label className="sm:col-span-2"><span className="mb-1.5 block text-sm">Program</span>
            <select value={planId} onChange={(e) => { setPlanId(e.target.value); const nx = lead && e.target.value ? progressOf(lead, e.target.value).next : null; pickTpl(nx?.id ?? tplsOf(e.target.value)[0]?.id ?? ''); }} className="field">
              <option value="">No program: empty session</option>
              {plans.map((p) => <option key={p.id} value={p.id}>{p.title}{lead && assignsOf(lead).some((a) => a.plan_id === p.id) ? ' (assigned)' : ''}</option>)}
            </select>
          </label>
          {planId && (
            <label className="sm:col-span-2"><span className="mb-1.5 block text-sm">Workout</span>
              <select value={tplId} onChange={(e) => pickTpl(e.target.value)} className="field">
                {tplsOf(planId).map((t) => <option key={t.id} value={t.id}>{workoutLabel(t)}{mark(t.id)}</option>)}
              </select>
            </label>
          )}
          <label><span className="mb-1.5 block text-sm">Title</span><input name="title" maxLength={140} placeholder={templates.find((t) => t.id === tplId)?.title ?? formatLabel(format)} className="field" /></label>
          <label><span className="mb-1.5 block text-sm">Focus</span>
            <select name="kind" className="field"><option value="">From program</option>{kinds.map((k) => <option key={k.v} value={k.v}>{k.l}</option>)}</select>
          </label>
          {error && <p role="alert" className="text-sm text-danger sm:col-span-2">{error}</p>}
          <button className="btn btn-primary sm:col-span-2" disabled={pending}>{pending ? 'Planning…' : 'Plan session'}</button>
        </form>
      )}
    </Modal>
  );
}

function SessionDialog({ u, coach, onClose, onChanged }: { u: Unit; coach: boolean; onClose: () => void; onChanged: () => void }) {
  const s = u.s, ids = u.all.map((x) => x.id);
  const [error, setError] = useState('');
  const [minutes, setMinutes] = useState(s.planned_minutes);
  const [saved, setSaved] = useState('');
  const ex = [...s.workout_exercises].sort((a, b) => a.position - b.position);
  const group = s.format !== 'pt';

  async function saveMinutes() {
    const { error } = await supabase.from('workouts').update({ planned_minutes: clampMin(minutes) }).in('id', ids);
    if (error) return setError('The duration could not be saved.');
    setSaved('Saved'); onChanged();   // reload the calendar so the block gets its new length
  }
  async function remove(only?: Session) {
    const what = only ? `${fullName(only.athletes)} from "${s.title}"` : `"${s.title}"${group ? ` for all ${u.all.length} participants` : ` for ${fullName(s.athletes)}`}`;
    if (!confirm(`Delete ${what}?`)) return;
    const { error } = await supabase.from('workouts').delete().in('id', only ? [only.id] : ids);
    if (error) return setError('The session could not be deleted.');
    onChanged();
  }

  return (
    <Modal title={coach ? (group ? formatLabel(s.format) : fullName(s.athletes)) : s.title} onClose={onClose}>
      <p className="text-muted">
        {new Date(s.scheduled_at).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })} · {hhmm(s.scheduled_at)}–{hhmm(new Date(s.scheduled_at).getTime() + s.planned_minutes * 60e3)} · {status(s.status)}
      </p>
      <p className="mt-3 text-xl font-semibold">{coach ? s.title : formatLabel(s.format)}</p>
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
              {u.all.length > 1 && <button onClick={() => remove(x)} className="text-sm text-muted underline underline-offset-4 hover:text-danger">Remove</button>}
            </li>
          ))}
        </ul>
      )}
      {ex.length ? (
        <ol className="mt-4 list-decimal space-y-1 pl-5">{ex.map((e) => <li key={e.position + e.exercise_name}>{e.exercise_name}</li>)}</ol>
      ) : <p className="mt-3 text-sm text-muted">{coach ? 'No exercises yet.' : 'Your coach has not added exercises yet.'}</p>}
      <Link href={`/app/workout?id=${s.id}`} className="btn btn-primary mt-5 w-full">Open workout</Link>
      {coach && s.status === 'planned' && (
        <div className="mt-5 flex items-end gap-3">
          <Duration value={minutes} onChange={setMinutes} />
          <button onClick={saveMinutes} disabled={minutes === s.planned_minutes} className="btn btn-quiet">Save duration</button>
          <span aria-live="polite" className="pb-3 text-sm text-muted">{saved}</span>
        </div>
      )}
      {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
      {coach && <button onClick={() => remove()} className="btn btn-quiet mt-6 text-danger">Delete session</button>}
    </Modal>
  );
}

const clampMin = (m: number) => Math.min(600, Math.max(5, Math.round(m) || 60));

/** Planned length in minutes: common values to pick, any value from 5 to 600 allowed. */
function Duration({ value, onChange }: { value: number; onChange: (m: number) => void }) {
  return (
    <label><span className="mb-1.5 block text-sm">Duration (min)</span>
      <input type="number" min={5} max={600} step={5} required value={value} list="durations"
        onChange={(e) => onChange(Number(e.target.value))} className="field" />
      <datalist id="durations">{[30, 45, 60, 75, 90, 120, 150, 180].map((m) => <option key={m} value={m} />)}</datalist>
    </label>
  );
}

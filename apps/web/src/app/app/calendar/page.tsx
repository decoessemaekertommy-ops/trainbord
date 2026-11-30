'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';
import { type AthleteOption, type Kind, fullName, isoDay, kindBorder, kinds, myAthletes } from '@/lib/data';
import { supabase, userId } from '@/lib/supabase';

// Same agenda as the original Trainbord app: 24-hour week grid that opens around the current hour,
// tap an empty hour to plan, overlapping sessions side by side, a list per day on phones, reminders for tomorrow.

type Athlete = { first_name: string; last_name: string; phone: string; email: string };
type Session = {
  id: string; title: string; kind: Kind; status: string; scheduled_at: string; ended_at: string | null; started_at: string | null; planned_minutes: number;
  athletes: Athlete | null; workout_exercises: { exercise_name: string; position: number }[];
};
type Template = { id: string; title: string; kind: Kind; est_minutes: number | null; plans: { title: string } | null };
type Ev = { s: Session; st: number; en: number; lane: number; lanes: number };

const PX = 52;                       // pixels per hour
const HOURS = [...Array(24).keys()];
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

/** Belgian numbers without country code become +32, like the original app. */
function waNumber(t: string) {
  let d = t.replace(/[^\d+]/g, '');
  if (d.startsWith('+')) d = d.slice(1); else if (d.startsWith('00')) d = d.slice(2); else if (d.startsWith('0')) d = '32' + d.slice(1);
  return d.length >= 9 ? d : '';
}

export default function Page() {
  return <Suspense fallback={<p className="text-muted">Loading calendar…</p>}><Calendar /></Suspense>;
}

function Calendar() {
  const router = useRouter();
  const w = useSearchParams().get('w');
  const mon = monday(w ? new Date(`${w}T12:00`) : new Date());
  const monKey = isoDay(mon);
  const days = Array.from({ length: 7 }, (_, i) => addDays(mon, i));
  const [sessions, setSessions] = useState<Session[] | null>(null);
  const [tomorrow, setTomorrow] = useState<Session[]>([]);
  const [athletes, setAthletes] = useState<AthleteOption[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [error, setError] = useState('');
  const [planAt, setPlanAt] = useState<string | null>(null);   // 'YYYY-MM-DDTHH:MM' when the plan dialog is open
  const [open, setOpen] = useState<Session | null>(null);
  const [v, setV] = useState(0);
  const reload = () => setV((x) => x + 1);
  const scroller = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState(() => Date.now());   // moves the 'now' line every minute
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 60e3); return () => clearInterval(t); }, []);

  useEffect(() => {
    let live = true;
    (async () => {
      const me = await userId();
      const sel = 'id, title, kind, status, scheduled_at, started_at, ended_at, planned_minutes, athletes(first_name, last_name, phone, email), workout_exercises(exercise_name, position)';
      const from = new Date(`${monKey}T00:00`);
      const t0 = new Date(); t0.setHours(0, 0, 0, 0); const tm = addDays(t0, 1);
      const [week, tom] = await Promise.all([
        supabase.from('workouts').select(sel).eq('coach_id', me).gte('scheduled_at', from.toISOString()).lt('scheduled_at', addDays(from, 7).toISOString()).order('scheduled_at'),
        supabase.from('workouts').select(sel).eq('coach_id', me).eq('status', 'planned').gte('scheduled_at', tm.toISOString()).lt('scheduled_at', addDays(tm, 1).toISOString()).order('scheduled_at'),
      ]);
      if (!live) return;
      if (week.error) setError('The calendar could not be loaded. Reload the page to try again.');
      setSessions((week.data as Session[] | null) ?? []);
      setTomorrow((tom.data as Session[] | null) ?? []);
    })();
    return () => { live = false; };
  }, [monKey, v]);

  useEffect(() => {
    (async () => {
      setAthletes(await myAthletes());
      const { data } = await supabase.from('plan_workouts').select('id, title, kind, est_minutes, plans(title)').eq('owner_id', await userId()).order('week').order('day');
      setTemplates((data as Template[] | null) ?? []);
    })();
  }, []);

  // open around a useful hour: one hour before now in the current week, otherwise 07:00
  useEffect(() => {
    const thisWeek = isoDay(monday(new Date())) === monKey;
    if (scroller.current) scroller.current.scrollTop = (thisWeek ? Math.max(0, new Date().getHours() - 1) : 7) * PX;
  }, [monKey]);

  const today = isoDay(new Date(now));
  const evs = (sessions ?? []).map((s) => {
    const st = new Date(s.scheduled_at).getTime();
    const en = s.status === 'completed' && s.ended_at ? Math.max(new Date(s.ended_at).getTime(), st + 15 * 60e3) : st + s.planned_minutes * 60e3;
    return { s, st, en };
  });
  const nPlan = evs.filter((e) => e.s.status === 'planned').length, nDone = evs.filter((e) => e.s.status === 'completed').length;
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
    return (
      <button key={e.s.id} type="button" onClick={() => setOpen(e.s)} style={style}
        aria-label={`${status(e.s.status)}: ${hhmm(e.st)} to ${hhmm(e.en)}, ${fullName(e.s.athletes)}, ${e.s.title}`}
        className={`${grid ? 'absolute z-10 overflow-hidden' : 'block w-full'} rounded-md border-l-[3px] bg-raised px-2 py-1 text-left text-xs transition hover:brightness-125 ${kindBorder[e.s.kind]} ${e.s.status === 'completed' ? 'opacity-60' : ''}`}>
        <b className="block truncate text-[13px]">{e.s.athletes?.first_name ?? 'Athlete'}</b>
        <span className="block truncate text-muted">{hhmm(e.st)}{grid ? '' : ` – ${hhmm(e.en)}`} · {e.s.title}</span>
      </button>
    );
  };

  return (
    <>
      <title>Calendar · Trainbord</title>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[clamp(40px,5vw,56px)]">Calendar</h1>
          <p className="mt-1 text-muted">{range} · {nPlan} planned{nDone ? ` · ${nDone} done` : ''}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button className="btn btn-quiet px-3" onClick={() => go(addDays(mon, -7))} aria-label="Previous week">←</button>
          <button className="btn btn-quiet" onClick={() => router.push('/app/calendar')}>Today</button>
          <button className="btn btn-quiet px-3" onClick={() => go(addDays(mon, 7))} aria-label="Next week">→</button>
          <label><span className="sr-only">Go to date</span>
            <input type="date" value={monKey} onChange={(e) => e.target.value && go(new Date(`${e.target.value}T12:00`))} className="field w-auto" />
          </label>
          <button className="btn btn-primary" onClick={() => setPlanAt(nextSlot())}>Plan session</button>
        </div>
      </div>
      {error && <p role="alert" className="mt-4 text-danger">{error}</p>}

      {tomorrow.length > 0 && (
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
                  <span><b>{hhmm(when)} · {fullName(a)}</b> <span className="text-sm text-muted">{s.title}</span></span>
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

      <p className="mt-6 text-sm text-muted max-md:hidden">Click an empty hour to plan a session there. Click a session to see it.</p>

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
                  return past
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
                {key >= today && <button className="btn btn-quiet min-h-9 px-3 text-sm" onClick={() => setPlanAt(`${key}T09:00`)}>+ Plan</button>}
              </div>
              <div className="mt-2 space-y-1.5">
                {dayEv.length ? dayEv.map((e) => evButton({ ...e, lane: 0, lanes: 1 }, false)) : <p className="text-sm text-muted">Nothing planned</p>}
              </div>
            </li>
          );
        })}
      </ol>

      {planAt && <PlanDialog at={planAt} athletes={athletes} templates={templates} onClose={() => setPlanAt(null)} onDone={() => { setPlanAt(null); reload(); }} />}
      {open && <SessionDialog s={open} onClose={() => setOpen(null)} onDeleted={() => { setOpen(null); reload(); }} />}
    </>
  );
}

function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} onClose={onClose} aria-label={title}
      className="m-auto w-[min(560px,calc(100vw-32px))] rounded-lg border border-line bg-surface p-0 text-ink backdrop:bg-black/60">
      <div className="flex items-center justify-between border-b border-line px-5 py-3">
        <h2 className="text-2xl">{title}</h2>
        <button onClick={() => ref.current?.close()} className="grid size-9 place-items-center rounded-md text-muted hover:bg-raised" aria-label="Close">✕</button>
      </div>
      <div className="p-5">{children}</div>
    </dialog>
  );
}

function PlanDialog({ at, athletes, templates, onClose, onDone }: { at: string; athletes: AthleteOption[]; templates: Template[]; onClose: () => void; onDone: () => void }) {
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [minutes, setMinutes] = useState(60);

  async function plan(form: FormData) {
    const athlete = String(form.get('athlete') ?? '');
    if (!athlete) return setError('Add an athlete first, then plan their sessions.');
    const when = new Date(`${form.get('date')}T${form.get('time') || '09:00'}`);
    const tpl = templates.find((t) => t.id === form.get('template'));
    const title = String(form.get('title') ?? '').trim() || tpl?.title || 'Training';
    setPending(true); setError('');
    const { data: wo, error } = await supabase.from('workouts').insert({
      athlete_id: athlete, coach_id: await userId(), title, kind: (form.get('kind') as Kind) || tpl?.kind || 'strength',
      scheduled_at: when.toISOString(), plan_workout_id: tpl?.id ?? null, source: 'coach', planned_minutes: clampMin(minutes),
    }).select('id').single();
    if (!error && wo && tpl) {
      // copy the program's exercises; the prescription becomes the target the athlete logs against
      const { data: items } = await supabase.from('plan_items').select('*').eq('plan_workout_id', tpl.id).order('position');
      if (items?.length) await supabase.from('workout_exercises').insert(items.map((it) => ({
        workout_id: wo.id, position: it.position, exercise_id: it.exercise_id, exercise_name: it.exercise_name, group_label: it.group_label, notes: it.notes,
        target: Object.fromEntries(Object.entries({ sets: it.sets, reps_min: it.reps_min, reps_max: it.reps_max, load_kg: it.load_kg, rpe: it.rpe, rest_s: it.rest_s, duration_s: it.duration_s, distance_m: it.distance_m, pace_s_per_km: it.pace_s_per_km }).filter(([, x]) => x != null)),
      })));
    }
    setPending(false);
    if (error) return setError('The session could not be planned. Try again.');
    onDone();
  }

  const [date, time] = at.split('T');
  return (
    <Dialog title="Plan a session" onClose={onClose}>
      {!athletes.length ? (
        <p className="text-muted">You have no athletes yet. <Link className="underline" href="/app/athletes">Add one first.</Link></p>
      ) : (
        <form action={plan} className="grid gap-4 sm:grid-cols-2">
          <label className="sm:col-span-2"><span className="mb-1.5 block text-sm">Athlete</span>
            <select name="athlete" className="field">{athletes.map((a) => <option key={a.athlete} value={a.athlete}>{a.name}</option>)}</select>
          </label>
          <label><span className="mb-1.5 block text-sm">Date</span><input name="date" type="date" required defaultValue={date} className="field" /></label>
          <label><span className="mb-1.5 block text-sm">Time</span><input name="time" type="time" required defaultValue={time} step={900} className="field" /></label>
          <Duration value={minutes} onChange={setMinutes} />
          <label className="sm:col-span-2"><span className="mb-1.5 block text-sm">From a program (optional)</span>
            <select name="template" className="field" onChange={(e) => { const t = templates.find((x) => x.id === e.target.value); if (t?.est_minutes) setMinutes(t.est_minutes); }}>
              <option value="">Empty session</option>
              {templates.map((t) => <option key={t.id} value={t.id}>{t.plans ? `${t.plans.title}: ` : ''}{t.title}</option>)}
            </select>
          </label>
          <label><span className="mb-1.5 block text-sm">Title</span><input name="title" maxLength={140} placeholder="Program title if empty" className="field" /></label>
          <label><span className="mb-1.5 block text-sm">Type</span>
            <select name="kind" className="field"><option value="">From program</option>{kinds.map((k) => <option key={k.v} value={k.v}>{k.l}</option>)}</select>
          </label>
          {error && <p role="alert" className="text-sm text-danger sm:col-span-2">{error}</p>}
          <button className="btn btn-primary sm:col-span-2" disabled={pending}>{pending ? 'Planning…' : 'Plan session'}</button>
        </form>
      )}
    </Dialog>
  );
}

function SessionDialog({ s, onClose, onDeleted }: { s: Session; onClose: () => void; onDeleted: () => void }) {
  const [error, setError] = useState('');
  const [minutes, setMinutes] = useState(s.planned_minutes);
  const [saved, setSaved] = useState('');
  async function saveMinutes() {
    const { error } = await supabase.from('workouts').update({ planned_minutes: clampMin(minutes) }).eq('id', s.id);
    if (error) return setError('The duration could not be saved.');
    setSaved('Saved'); onDeleted();   // reload the calendar so the block gets its new length
  }
  const ex = [...s.workout_exercises].sort((a, b) => a.position - b.position);
  async function remove() {
    if (!confirm(`Delete "${s.title}" for ${fullName(s.athletes)}?`)) return;
    const { error } = await supabase.from('workouts').delete().eq('id', s.id);
    if (error) return setError('The session could not be deleted.');
    onDeleted();
  }
  return (
    <Dialog title={fullName(s.athletes)} onClose={onClose}>
      <p className="text-muted">{new Date(s.scheduled_at).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })} · {hhmm(s.scheduled_at)}–{hhmm(new Date(s.scheduled_at).getTime() + s.planned_minutes * 60e3)} · {status(s.status)}</p>
      <p className="mt-3 text-xl font-semibold">{s.title}</p>
      {ex.length ? (
        <ol className="mt-3 list-decimal space-y-1 pl-5">{ex.map((e) => <li key={e.position + e.exercise_name}>{e.exercise_name}</li>)}</ol>
      ) : <p className="mt-2 text-sm text-muted">No exercises yet.</p>}
      {s.status === 'planned' && (
        <div className="mt-5 flex items-end gap-3">
          <Duration value={minutes} onChange={setMinutes} />
          <button onClick={saveMinutes} disabled={minutes === s.planned_minutes} className="btn btn-quiet">Save duration</button>
          <span aria-live="polite" className="pb-3 text-sm text-muted">{saved}</span>
        </div>
      )}
      {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
      <button onClick={remove} className="btn btn-quiet mt-6 text-danger">Delete session</button>
    </Dialog>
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

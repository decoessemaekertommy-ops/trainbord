'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { type AthleteOption, type Kind, fullName, isoDay, kindBorder, kinds, myAthletes } from '@/lib/data';
import { supabase, userId } from '@/lib/supabase';

type Session = {
  id: string; title: string; kind: Kind; status: string; scheduled_at: string;
  athletes: { first_name: string; last_name: string } | null; workout_exercises: { exercise_name: string }[];
};
type Template = { id: string; title: string; kind: Kind; plans: { title: string } | null };

const monday = (d: Date) => { const m = new Date(d); m.setHours(0, 0, 0, 0); m.setDate(m.getDate() - ((m.getDay() + 6) % 7)); return m; };
const addDays = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

export default function Page() {
  return <Suspense fallback={<p className="text-muted">Loading calendar…</p>}><Calendar /></Suspense>;
}

function Calendar() {
  const w = useSearchParams().get('w');
  const start = monday(w ? new Date(`${w}T12:00`) : new Date());
  const startKey = isoDay(start);
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const [sessions, setSessions] = useState<Session[] | null>(null);
  const [athletes, setAthletes] = useState<AthleteOption[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  const [v, setV] = useState(0);
  const load = () => setV((x) => x + 1);
  useEffect(() => {
    let live = true;
    (async () => {
    const from = new Date(`${startKey}T00:00`);
    const { data, error } = await supabase.from('workouts')
      .select('id, title, kind, status, scheduled_at, athletes(first_name, last_name), workout_exercises(exercise_name)')
      .eq('coach_id', await userId()).gte('scheduled_at', from.toISOString()).lt('scheduled_at', addDays(from, 7).toISOString())
      .order('scheduled_at');
    if (!live) return;
    if (error) setError('The calendar could not be loaded. Reload the page to try again.');
    setSessions((data as Session[] | null) ?? []);
    })();
    return () => { live = false; };
  }, [startKey, v]);
  useEffect(() => {
    (async () => {
      setAthletes(await myAthletes());
      const { data } = await supabase.from('plan_workouts').select('id, title, kind, plans(title)').eq('owner_id', await userId()).order('week').order('day');
      setTemplates((data as Template[] | null) ?? []);
    })();
  }, []);

  async function plan(form: FormData) {
    const athlete = String(form.get('athlete') ?? '');
    const at = new Date(`${form.get('date')}T${form.get('time') || '09:00'}`);
    const tpl = templates.find((t) => t.id === form.get('template'));
    const title = String(form.get('title') ?? '').trim() || tpl?.title || 'Training';
    if (!athlete) return setError('Add an athlete first, then plan their sessions.');
    setPending(true); setError('');
    const { data: wo, error } = await supabase.from('workouts').insert({
      athlete_id: athlete, coach_id: await userId(), title, kind: (form.get('kind') as Kind) || tpl?.kind || 'strength',
      scheduled_at: at.toISOString(), plan_workout_id: tpl?.id ?? null, source: 'coach',
    }).select('id').single();
    if (!error && wo && tpl) {
      // copy the template's exercises; the prescription is kept as the target the athlete logs against
      const { data: items } = await supabase.from('plan_items').select('*').eq('plan_workout_id', tpl.id).order('position');
      if (items?.length) {
        await supabase.from('workout_exercises').insert(items.map((it) => ({
          workout_id: wo.id, position: it.position, exercise_id: it.exercise_id, exercise_name: it.exercise_name, group_label: it.group_label, notes: it.notes,
          target: Object.fromEntries(Object.entries({ sets: it.sets, reps_min: it.reps_min, reps_max: it.reps_max, load_kg: it.load_kg, rpe: it.rpe, rest_s: it.rest_s, duration_s: it.duration_s, distance_m: it.distance_m, pace_s_per_km: it.pace_s_per_km }).filter(([, v]) => v != null)),
        })));
      }
    }
    setPending(false);
    if (error) return setError('The session could not be planned. Try again.');
    load();
  }

  async function remove(s: Session) {
    if (!confirm(`Delete "${s.title}" for ${fullName(s.athletes)}?`)) return;
    const { error } = await supabase.from('workouts').delete().eq('id', s.id);
    if (error) setError('The session could not be deleted.');
    load();
  }

  const today = isoDay(new Date());
  const range = `${days[0].toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} – ${days[6].toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`;

  return (
    <>
      <title>Calendar · Trainbord</title>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[clamp(40px,5vw,56px)]">Calendar</h1>
          <p className="mt-1 text-muted">{range}</p>
        </div>
        <nav aria-label="Weeks" className="flex gap-2">
          <Link className="btn btn-quiet" href={`/app/calendar?w=${isoDay(addDays(start, -7))}`}>Previous week</Link>
          <Link className="btn btn-quiet" href="/app/calendar">This week</Link>
          <Link className="btn btn-quiet" href={`/app/calendar?w=${isoDay(addDays(start, 7))}`}>Next week</Link>
        </nav>
      </div>

      <div className="mt-8 overflow-x-auto">
        <ol className="grid min-w-[840px] grid-cols-7 gap-2">
          {days.map((d) => {
            const key = isoDay(d);
            const list = sessions?.filter((s) => isoDay(new Date(s.scheduled_at)) === key) ?? [];
            return (
              <li key={key} className={`min-h-[180px] rounded-lg border p-2 ${key === today ? 'border-ember' : 'border-line'}`}>
                <p className="px-1 text-sm"><span className="text-muted">{d.toLocaleDateString('en-GB', { weekday: 'short' })}</span> <span className="figure text-lg">{d.getDate()}</span></p>
                <ul className="mt-2 space-y-1.5">
                  {list.map((s) => (
                    <li key={s.id} className={`group rounded-md border-t-[3px] bg-surface p-2 text-xs ${kindBorder[s.kind]}`}>
                      <p className="tabular-nums text-muted">{new Date(s.scheduled_at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}{s.status === 'completed' ? ' · done' : ''}</p>
                      <p className="truncate text-sm font-semibold">{fullName(s.athletes)}</p>
                      <p className="truncate text-muted" title={s.workout_exercises.map((e) => e.exercise_name).join(', ')}>{s.title}</p>
                      <button onClick={() => remove(s)} className="mt-1 text-muted opacity-0 hover:text-danger focus:opacity-100 group-hover:opacity-100">Delete</button>
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ol>
      </div>

      <form action={plan} className="mt-8 rounded-lg border border-line bg-surface p-5">
        <p className="font-semibold">Plan a session</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3 lg:grid-cols-[1.2fr_1.4fr_1.2fr_150px_110px_auto] lg:items-end">
          <label><span className="mb-1.5 block text-sm">Athlete</span>
            <select name="athlete" className="field">{athletes.map((a) => <option key={a.athlete} value={a.athlete}>{a.name}</option>)}</select>
          </label>
          <label><span className="mb-1.5 block text-sm">From a program (optional)</span>
            <select name="template" className="field"><option value="">Empty session</option>
              {templates.map((t) => <option key={t.id} value={t.id}>{t.plans ? `${t.plans.title}: ` : ''}{t.title}</option>)}
            </select>
          </label>
          <label><span className="mb-1.5 block text-sm">Title</span><input name="title" maxLength={140} placeholder="Program title if empty" className="field" /></label>
          <label><span className="mb-1.5 block text-sm">Date</span><input name="date" type="date" required defaultValue={isoDay(days.find((d) => isoDay(d) >= today) ?? start)} className="field" /></label>
          <label><span className="mb-1.5 block text-sm">Time</span><input name="time" type="time" defaultValue="09:00" className="field" /></label>
          <button className="btn btn-primary" disabled={pending}>{pending ? 'Planning…' : 'Plan session'}</button>
        </div>
        <label className="mt-3 inline-flex items-center gap-2 text-sm text-muted">Type
          <select name="kind" className="field min-h-9 w-auto"><option value="">From program</option>{kinds.map((k) => <option key={k.v} value={k.v}>{k.l}</option>)}</select>
        </label>
        {!athletes.length && <p className="mt-3 text-sm text-muted">You have no athletes yet. <Link className="underline" href="/app/athletes">Add one first.</Link></p>}
      </form>
      {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
    </>
  );
}

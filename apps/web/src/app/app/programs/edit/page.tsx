'use client';
import { blocks, moveUp, toggleSuperset } from '@trainbord/core/lifting';
import { ExerciseInfo } from '@/components/exercise-info';
import { exFind, exName } from '@/lib/i18n/exercises';
import { PHASE_SHORT } from '@trainbord/core/phases';
import { DateField } from '@/components/date-field';
import { ProgramStretch } from '@/components/program-stretch';
import type { Database } from '@trainbord/db';
import { programStart } from '@trainbord/core/schedule';
import Link from 'next/link';
import { toast } from '@/lib/toast';
import { DeleteProgram } from '@/components/delete-program';
import { DownloadProgram } from '@/components/download-program';
import { DuplicateProgram } from '@/components/duplicate-program';
import { t as tr, useT, dateLocale } from '@/lib/i18n';
import { exProgram, exText } from '@/lib/i18n/exercises';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { type AthleteOption, GOALS, LEVELS, type Kind, isoDay, kindBorder, kinds, myAthletes } from '@/lib/data';
import { useCompanies } from '@/lib/company';
import { useRole } from '@/lib/role';
import { supabase, userId } from '@/lib/supabase';
import { SubmitButton } from '@/components/submit-button';
import { XIcon } from '@/components/icons';

type Plan = Database['public']['Tables']['plans']['Row'];
type Item = Database['public']['Tables']['plan_items']['Row'];
type Workout = Database['public']['Tables']['plan_workouts']['Row'] & { plan_items: Item[] };
type Assignment = { id: string; status: string; start_date: string; athlete_id: string; athletes: { first_name: string; last_name: string } | null };
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function Page() {
  const tx = useT();
  return <Suspense fallback={<p className="text-muted">{tx('Loading program…')}</p>}><Editor /></Suspense>;
}

function Editor() {
  const params = useSearchParams();
  const id = params.get('id') ?? '';
  const copied = params.get('copied') === '1';
  const tx = useT(), solo = useRole() === 'athlete', all = solo ? '/app/programs' : '/app/library?tab=programs';
  const router = useRouter();
  const [plan, setPlan] = useState<Plan | null>(null);
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [assigned, setAssigned] = useState<Assignment[]>([]);
  const [me, setMe] = useState('');
  const { list: companies } = useCompanies();
  const [athletes, setAthletes] = useState<AthleteOption[]>([]);
  const [error, setError] = useState('');

  const [week, setWeek] = useState<number | null>(null);
  const [v, setV] = useState(0);
  const load = () => setV((x) => x + 1);
  useEffect(() => {
    let live = true;
    (async () => {
    const [p, w, a] = await Promise.all([
      supabase.from('plans').select('*').eq('id', id).single(),
      supabase.from('plan_workouts').select('*, plan_items(*)').eq('plan_id', id)
        .order('week', { nullsFirst: false }).order('day', { nullsFirst: false }).order('position').order('position', { referencedTable: 'plan_items' }),
      supabase.from('plan_assignments').select('id, status, start_date, athlete_id, athletes(first_name, last_name)').eq('plan_id', id).eq('status', 'active'),
    ]);
    if (!live) return;
    if (p.error) return setError(tr('This program could not be found.'));
    setPlan(p.data); setWorkouts((w.data as Workout[] | null) ?? []); setAssigned((a.data as Assignment[] | null) ?? []);
    setAthletes(await myAthletes());
    setMe(await userId());
    })();
    return () => { live = false; };
  }, [id, v]);

  const fail = (e: unknown) => e && setError(tx('That change could not be saved. Try again.'));
  const savePlan = async (patch: Partial<Plan>) => { setPlan((p) => p && { ...p, ...patch }); fail((await supabase.from('plans').update(patch).eq('id', id)).error); };

  async function addWorkout(form: FormData) {
    const title = String(form.get('title') ?? '').trim();
    if (!title) return;
    const week = Number(form.get('week')) || null, day = Number(form.get('day')) || null;
    const { error } = await supabase.from('plan_workouts').insert({
      plan_id: id, title, week, day, kind: form.get('kind') as Kind, est_minutes: Number(form.get('minutes')) || null,
      position: workouts.filter((w) => w.week === week && w.day === day).length,
    });
    fail(error); if (!error) setWeek(week ?? 0); load();
  }

  async function assign(form: FormData) {
    const athlete = String(form.get('athlete') ?? '');
    if (!athlete) return;
    // on the days the client chose in their profile; a week that no longer fits starts on the Monday after
    const { data: who } = await supabase.from('athletes').select('training_days').eq('id', athlete).maybeSingle();
    const days = who?.training_days ?? [];
    const slots = workouts.filter((w) => w.week).map((w) => ({ id: w.id, week: w.week!, day: w.day, position: w.position }));
    const start = programStart(String(form.get('start')), slots, days);
    const { error } = await supabase.from('plan_assignments').insert({ plan_id: id, athlete_id: athlete, start_date: start, days: days.length ? days : null });
    fail(error); load();
  }

  async function archive() {
    if (!confirm(tr('Archive this program? Athletes who follow it keep their history.'))) return;
    const { error } = await supabase.from('plans').update({ archived_at: new Date().toISOString() }).eq('id', id);
    if (!error) router.push(all); else fail(error);
  }

  if (error && !plan) return <p role="alert" className="text-danger">{error}</p>;
  if (!plan) return <p className="text-muted">{tx('Loading program…')}</p>;
  // a colleague's program shared with the company: read it and give it to clients; only its coach changes it
  const mine = !me || plan.owner_id === me;
  const sharedIn = companies?.find((c) => c.company_id === plan.company_id);
  const canShare = (companies ?? []).filter((c) => c.is_coach);
  const weeks = [...new Set(workouts.map((w) => w.week ?? 0))];
  const wk = week !== null && weeks.includes(week) ? week : weeks[0] ?? 1;   // one week on the screen at a time
  const unassigned = athletes.filter((a) => !assigned.some((x) => x.athlete_id === a.athlete));

  return (
    <>
      <title>{`${exText(plan.title)} · ${tx('Trainbord')}`}</title>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href={all} className="text-sm text-muted underline underline-offset-4 hover:text-ink">{tx('All programs')}</Link>
        <span className="flex flex-wrap gap-2"><DownloadProgram key={`pdf-${id}`} planId={id} /><DuplicateProgram key={id} planId={id} className="btn btn-quiet min-h-9 px-3 text-sm" />{me && plan.owner_id === me && !plan.is_public && <DeleteProgram planId={id} title={exText(plan.title)} solo={solo} onDone={() => router.push(all)} />}</span>
      </div>
      {params.get('new') === '1' && mine && <p role="status" className="mt-3 rounded-md border border-line bg-surface px-4 py-3 text-sm">{tx('Your program is ready to fill in. Open a workout below and add the exercises.')}</p>}
      {copied && mine && <p role="status" className="mt-3 rounded-md border border-line bg-surface px-4 py-3 text-sm">{tx('This is your copy. Change it as you like; the original stays as it was.')}</p>}
      {!mine && <p className="mt-3 rounded-md border border-line bg-surface px-4 py-3 text-sm">{tx('A colleague shared this program with')}{' '}{sharedIn?.name ?? tx('your company')}{tx('. You can give it to your clients; only the coach who made it can change it.')}</p>}
      <fieldset disabled={!mine} className="contents">
      <input key={exText(plan.title)} aria-label={tx('Program name')} defaultValue={exText(plan.title)} maxLength={120}
        onBlur={(e) => e.target.value.trim() && e.target.value !== exText(plan.title) && savePlan({ title: e.target.value.trim() })}
        className="mt-3 w-full rounded-md bg-transparent font-display text-[clamp(26px,4.5vw,52px)] font-normal leading-tight tracking-[-0.02em] outline-none focus:bg-surface" />
      <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_150px_150px_140px_100px]">
        <textarea key={exProgram(plan.description)} aria-label={tx('Description')} defaultValue={exProgram(plan.description)} rows={2} maxLength={2000} placeholder={tx('What this program is for, who it suits')}
          onBlur={(e) => e.target.value !== exProgram(plan.description) && savePlan({ description: e.target.value })} className="field py-2.5" />
        <select aria-label={tx('Type')} value={plan.kind} onChange={(e) => savePlan({ kind: e.target.value as Kind })} className="field">
          {kinds.map((k) => <option key={k.v} value={k.v}>{tx(k.l)}</option>)}
        </select>
        <select aria-label={tx('Goal')} value={plan.goal} onChange={(e) => savePlan({ goal: e.target.value })} className="field">
          <option value="">{tx('Goal: not set')}</option>
          {GOALS.map(([v, l]) => <option key={v} value={v}>{tx(l)}</option>)}
        </select>
        <select aria-label={tx('Level')} value={plan.level ?? ''} onChange={(e) => savePlan({ level: e.target.value ? Number(e.target.value) : null })} className="field">
          <option value="">{tx('Level: not set')}</option>
          {LEVELS.map(([v, l]) => <option key={v} value={v}>{tx(l)}</option>)}
        </select>
        <input aria-label={tx('Weeks')} type="number" min={1} max={104} defaultValue={plan.duration_weeks ?? ''} placeholder={tx('Weeks')}
          onBlur={(e) => savePlan({ duration_weeks: Number(e.target.value) || null })} className="field" />
      </div>
      </fieldset>
      {mine && canShare.length > 0 && (
        <label className="mt-4 flex max-w-xl items-start gap-3 text-sm">
          <input type="checkbox" checked={!!plan.company_id} className="mt-0.5 size-5 shrink-0 accent-ink"
            onChange={(e) => savePlan({ company_id: e.target.checked ? (canShare.find((c) => c.company_id === plan.company_id) ?? canShare[0]).company_id : null })} />
          <span>
            {tx('Share with the coaches of')}
            {canShare.length > 1 && !plan.company_id ? (
              <> <select aria-label={tx('Company')} className="field ml-1 inline w-auto py-1" onChange={(e) => savePlan({ company_id: e.target.value })} defaultValue="">
                <option value="" disabled>{tx('pick a company')}</option>{canShare.map((c) => <option key={c.company_id} value={c.company_id}>{c.name}</option>)}
              </select></>
            ) : ` ${(sharedIn ?? canShare[0]).name}`}
            <span className="block text-muted">{tx('They can read it and give it to their clients. Only you change it.')}</span>
          </span>
        </label>
      )}
      {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}

      {solo && (
        <section className="mt-6 flex flex-wrap items-center justify-between gap-4 edge-light glow rounded-lg bg-ink p-5 text-ground">
          <p>{tx('Ready? Choose a start date and your days.')}</p>
          <Link href={`/app/programs/view?id=${id}`} className="btn btn-volt">{tx('Look and start')}</Link>
        </section>
      )}
      {/* athletes */}
      {!solo && <section className="mt-10 rounded-lg border border-line bg-surface p-5">
        <h2 className="text-2xl">{tx('Athletes on this program')}</h2>
        {assigned.length ? (
          <ul className="mt-3 flex flex-wrap gap-2">
            {assigned.map((a) => (
              <li key={a.id} className="flex items-center gap-2 rounded-md bg-raised py-1.5 pl-3 pr-1.5 text-sm">
                {a.athletes ? `${a.athletes.first_name} ${a.athletes.last_name}`.trim() : tx('Athlete')}
                <span className="text-muted">{tx('from')}{' '}{new Date(a.start_date).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short' })}</span>
                <button onClick={async () => { fail((await supabase.from('plan_assignments').update({ status: 'cancelled' }).eq('id', a.id)).error); load(); }}
                  className="grid size-7 place-items-center rounded text-muted hover:text-danger" aria-label={tx('Stop this program for this athlete')}><XIcon /></button>
              </li>
            ))}
          </ul>
        ) : <p className="mt-2 text-sm text-muted">{tx('Nobody follows this program yet.')}</p>}
        {unassigned.length > 0 && (
          <form action={assign} className="mt-4 grid max-w-xl gap-3">
            <label><span className="mb-1.5 block text-sm">{tx('Athlete')}</span>
              <select name="athlete" className="field">{unassigned.map((a) => <option key={a.athlete} value={a.athlete}>{a.name}</option>)}</select>
            </label>
            <StartDate />
            <p className="text-sm text-muted">{tx('The workouts go on the training days from the client\'s intake, one day each. If this week no longer fits, the program starts next Monday.')}</p>
            <SubmitButton className="btn btn-quiet">{tx('Assign program')}</SubmitButton>
          </form>
        )}
      </section>}

      {/* workouts */}
      <fieldset disabled={!mine} className="contents">
      <h2 className="mt-12 text-[32px]">{tx('Workouts')}</h2>
      {weeks.length > 1 && (
        <div className="mt-4 flex flex-wrap gap-1.5" role="group" aria-label={tx('Week')}>
          {weeks.map((n) => <button key={n} type="button" aria-pressed={n === wk} onClick={() => setWeek(n)} className="min-h-11 min-w-11 rounded-md border border-line bg-surface px-3 text-sm font-semibold tabular-nums hover:border-muted aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface">{n || tx('Any week')}</button>)}
        </div>
      )}
      {weeks.length > 0 && (
        <div key={wk} className="mt-5">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h3 className="text-xl text-muted">{wk ? tr('Week {w}', { w: wk }) : tx('Any week')}</h3>
            {wk > 0 && <WeekPhase planId={id} week={wk} value={workouts.find((w) => w.week === wk && w.phase)?.phase ?? null} onChange={load} onError={fail} />}
          </div>
          {mine && wk > 0 && <CopyWeek planId={id} week={wk} taken={weeks} last={Math.max(plan.duration_weeks ?? 0, wk + 1)} onDone={load} />}
          <div className="mt-3 space-y-4">
            {workouts.filter((w) => (w.week ?? 0) === wk).map((w, i) => <WorkoutCard key={w.id} w={w} first={i === 0} onChange={load} onError={fail} />)}
          </div>
        </div>
      )}

      {mine && <form action={addWorkout} className="mt-6 grid gap-3 rounded-lg border border-dashed border-line p-5 sm:grid-cols-[2fr_80px_100px_130px_110px_auto] sm:items-end">
        <label><span className="mb-1.5 block text-sm">{tx('New workout')}</span><input name="title" required maxLength={120} placeholder={tx('e.g. Lower body A')} className="field" /></label>
        <label><span className="mb-1.5 block text-sm">{tx('Week')}</span><input name="week" type="number" min={1} max={104} key={`w${wk}`} defaultValue={wk || 1} className="field" /></label>
        <label><span className="mb-1.5 block text-sm">{tx('Day')}</span>
          <select name="day" className="field"><option value="">{tx('Any')}</option>{DAYS.map((d, i) => <option key={d} value={i + 1}>{tx(d)}</option>)}</select>
        </label>
        <label><span className="mb-1.5 block text-sm">{tx('Type')}</span>
          <select name="kind" defaultValue={plan.kind} className="field">{kinds.map((k) => <option key={k.v} value={k.v}>{tx(k.l)}</option>)}</select>
        </label>
        <label><span className="mb-1.5 block text-sm">{tx('Minutes')}</span><input name="minutes" type="number" min={5} max={600} step={1} defaultValue={60} className="field" /></label>
        <SubmitButton className="btn btn-primary">{tx('Add workout')}</SubmitButton>
      </form>}

      {mine && plan.is_public && <button onClick={archive} className="mt-12 text-sm text-muted underline underline-offset-4 hover:text-danger">{tx('Archive program')}</button>}
      </fieldset>
    </>
  );
}

function WorkoutCard({ w, first, onChange, onError }: { w: Workout; first: boolean; onChange: () => void; onError: (e: unknown) => void }) {
  const tx = useT();
  const [info, setInfo] = useState('');   // the exercise whose explanation, regression and progression are open
  const run = w.kind === 'run';
  const [open, setOpen] = useState(first);
  const [row, setRow] = useState('');   // on a phone: the exercise whose fields are open
  const [edits, setEdits] = useState<Record<string, Partial<Item>>>({});   // what was changed here, for the line in short
  const save = async (itemId: string, patch: Partial<Item>) => { setEdits((x) => ({ ...x, [itemId]: { ...x[itemId], ...patch } })); onError((await supabase.from('plan_items').update(patch).eq('id', itemId)).error); };
  const short = (i: Item) => { const it = { ...i, ...edits[i.id] }, reps = it.reps_min == null ? '' : it.reps_max && it.reps_max !== it.reps_min ? `${it.reps_min}–${it.reps_max}` : `${it.reps_min}`;
    return [it.sets && reps ? `${it.sets} × ${reps}` : it.sets ? `${it.sets} ×` : reps, it.distance_m ? `${it.distance_m / 1000} km` : '', it.duration_s ? (it.duration_s >= 60 ? `${Math.round(it.duration_s / 60)} min` : `${it.duration_s} s`) : '', it.load_kg ? `${it.load_kg} kg` : '', it.rest_s ? tx('rest {t}', { t: `${it.rest_s} s` }) : ''].filter(Boolean).join(' · '); };
  const num = (v: string) => (v.trim() === '' ? null : Number(v.replace(',', '.')));

  async function addItem(form: FormData) {
    const name = String(form.get('exercise') ?? '').trim();
    if (!name) return;
    const { data: ex } = await supabase.from('exercises').select('id').ilike('name', name).limit(1).maybeSingle();
    const { error } = await supabase.from('plan_items').insert({
      plan_workout_id: w.id, position: w.plan_items.length, exercise_id: ex?.id ?? null, exercise_name: name,
      ...(run ? { distance_m: 5000 } : { sets: 3, reps_min: 8, reps_max: 12, rest_s: 90 }),
    });
    onError(error); onChange();
  }

  // which exercises belong together, by the first exercise of their superset
  const group = new Map(blocks(w.plan_items).flatMap((b) => (b.superset ? b.items.map((x) => [x.id, b.items[0].id] as const) : [])));
  async function superset(i: number) {
    const res = await Promise.all(toggleSuperset(w.plan_items, i).map((c) => supabase.from('plan_items').update({ group_label: c.group_label }).eq('id', c.id)));
    onError(res.find((r) => r.error)?.error ?? null); onChange();
  }

  async function up(i: number) {
    const res = await Promise.all(moveUp(w.plan_items, i).map(({ id, ...c }) => supabase.from('plan_items').update(c).eq('id', id)));
    onError(res.find((r) => r.error)?.error ?? null); onChange();
  }

  const cell = 'field min-h-9 w-full px-2 text-sm tabular-nums';
  return (
    <article className={`rounded-lg border border-line border-t-[3px] bg-surface ${kindBorder[w.kind]}`}>
      <header className={`flex items-center justify-between gap-4 px-5 pt-3 ${open ? '' : 'pb-3'}`}>
        <p className="font-semibold"><button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="min-h-11 text-left">{w.day ? `${tx(DAYS[w.day - 1])} · ` : ''}{tx(w.title)}
            <span className="block text-sm font-normal text-muted">{w.plan_items.length === 1 ? tx('1 exercise') : tx('{n} exercises', { n: w.plan_items.length })} · <span className="underline underline-offset-4">{open ? tx('Close') : tx('Open')}</span></span></button>
          <label className={`ml-3 items-center gap-1.5 text-sm font-normal text-muted ${open ? 'inline-flex' : 'hidden'}`}>
            <input aria-label={tx('Duration in minutes')} type="number" min={5} max={600} step={1} defaultValue={w.est_minutes ?? ''} placeholder="–"
              onBlur={async (e) => onError((await supabase.from('plan_workouts').update({ est_minutes: Number(e.target.value) || null }).eq('id', w.id)).error)}
              className="field min-h-8 w-16 px-2 text-sm" /> {tx('min')}
          </label>
        </p>
        <button onClick={async () => { if (confirm(tr('Delete "{w}"?', { w: tx(w.title) }))) { onError((await supabase.from('plan_workouts').delete().eq('id', w.id)).error); onChange(); } }}
          className="text-sm text-muted hover:text-danger">{tx('Delete')}</button>
      </header>
      <div className={`px-5 pb-4 md:overflow-x-auto ${open ? '' : 'hidden'}`}>
        {/* on a phone each exercise is a block with its fields under each other, so nothing falls off the screen */}
        <table className="mt-3 w-full text-left text-sm max-md:block md:min-w-[620px]">
          <thead className="text-muted max-md:hidden">
            <tr>
              <th className="pb-2 font-medium">{tx('Exercise')}</th>
              {run ? (<><th className="w-28 pb-2 font-medium">{tx('Distance (km)')}</th><th className="w-28 pb-2 font-medium">{tx('Time (min)')}</th><th className="w-28 pb-2 font-medium">{tx('Pace (s/km)')}</th></>)
                : (<><th className="w-16 pb-2 font-medium">{tx('Sets')}</th><th className="w-28 pb-2 font-medium">{tx('Reps')}</th><th className="w-24 pb-2 font-medium">{tx('Load (kg)')}</th><th className="w-24 pb-2 font-medium">{tx('Rest (s)')}</th><th className="w-24 pb-2 font-medium">{tx('Tempo')}</th></>)}
              <th className="pb-2 font-medium">{tx('Notes')}</th><th className="w-8" />
            </tr>
          </thead>
          <tbody className="max-md:block">
            {w.plan_items.map((it, i) => (
              <tr key={it.id} className="border-t border-line max-md:grid max-md:grid-cols-6 max-md:gap-x-2 max-md:gap-y-2 max-md:py-3">
                <td className="font-medium max-md:col-span-4 max-md:text-base md:py-2 md:pr-2">
                  {group.get(it.id) && <span className="mr-2 text-muted">{it.group_label}</span>}<button type="button" onClick={() => setInfo(it.exercise_name)} className="text-left underline decoration-line underline-offset-4 hover:decoration-ink">{exName(it.exercise_name)}</button>
                  <button type="button" onClick={() => setRow(row === it.id ? '' : it.id)} aria-expanded={row === it.id} className="mt-0.5 flex min-h-9 w-full items-center gap-2 text-left text-sm font-normal text-muted md:hidden"><span>{short(it) || it.notes || tx('Not filled in')}</span><span className="font-semibold text-ink underline underline-offset-4">{row === it.id ? tx('Close') : tx('Change')}</span></button>
                  {!run && i > 0 && (
                    <label className={`mt-0.5 flex items-center gap-1.5 text-xs font-normal text-muted ${row === it.id ? '' : 'max-md:hidden'}`}>
                      <input type="checkbox" className="accent-ink" checked={!!group.get(it.id) && group.get(it.id) === group.get(w.plan_items[i - 1].id)} onChange={() => superset(i)} />{tx('Superset with the one above')}
                    </label>
                  )}
                </td>
                {run ? (
                  <>
                    <td className={`max-md:col-span-2 md:py-2 md:pr-2 ${row === it.id ? '' : 'max-md:hidden'}`}><span className="mb-1 block text-xs text-muted md:hidden">{tx('Distance (km)')}</span><input aria-label={tx('Distance in km')} className={cell} defaultValue={it.distance_m != null ? it.distance_m / 1000 : ''} onBlur={(e) => { const v = num(e.target.value); save(it.id, { distance_m: v == null ? null : v * 1000 }); }} /></td>
                    <td className={`max-md:col-span-2 md:py-2 md:pr-2 ${row === it.id ? '' : 'max-md:hidden'}`}><span className="mb-1 block text-xs text-muted md:hidden">{tx('Time (min)')}</span><input aria-label={tx('Time in minutes')} className={cell} defaultValue={it.duration_s != null ? it.duration_s / 60 : ''} onBlur={(e) => { const v = num(e.target.value); save(it.id, { duration_s: v == null ? null : Math.round(v * 60) }); }} /></td>
                    <td className={`max-md:col-span-2 md:py-2 md:pr-2 ${row === it.id ? '' : 'max-md:hidden'}`}><span className="mb-1 block text-xs text-muted md:hidden">{tx('Pace (s/km)')}</span><input aria-label={tx('Pace in seconds per km')} className={cell} defaultValue={it.pace_s_per_km ?? ''} onBlur={(e) => save(it.id, { pace_s_per_km: num(e.target.value) })} /></td>
                  </>
                ) : (
                  <>
                    <td className={`max-md:col-span-2 md:py-2 md:pr-2 ${row === it.id ? '' : 'max-md:hidden'}`}><span className="mb-1 block text-xs text-muted md:hidden">{tx('Sets')}</span><input aria-label={tx('Sets')} className={cell} defaultValue={it.sets ?? ''} onBlur={(e) => save(it.id, { sets: num(e.target.value) })} /></td>
                    <td className={`max-md:col-span-2 md:py-2 md:pr-2 ${row === it.id ? '' : 'max-md:hidden'}`}><span className="mb-1 block text-xs text-muted md:hidden">{tx('Reps')}</span><input aria-label={tx('Reps, e.g. 8-12')} className={cell} defaultValue={it.reps_min == null ? '' : it.reps_max && it.reps_max !== it.reps_min ? `${it.reps_min}-${it.reps_max}` : String(it.reps_min)}
                      onBlur={(e) => { const [a, b] = e.target.value.split(/[-–]/).map((x) => num(x)); save(it.id, { reps_min: a ?? null, reps_max: b ?? a ?? null }); }} /></td>
                    <td className={`max-md:col-span-2 md:py-2 md:pr-2 ${row === it.id ? '' : 'max-md:hidden'}`}><span className="mb-1 block text-xs text-muted md:hidden">{tx('Load (kg)')}</span><input aria-label={tx('Load in kg')} className={cell} defaultValue={it.load_kg ?? ''} onBlur={(e) => save(it.id, { load_kg: num(e.target.value) })} /></td>
                    <td className={`max-md:col-span-3 md:py-2 md:pr-2 ${row === it.id ? '' : 'max-md:hidden'}`}><span className="mb-1 block text-xs text-muted md:hidden">{tx('Rest (s)')}</span><input aria-label={tx('Rest in seconds')} className={cell} defaultValue={it.rest_s ?? ''} onBlur={(e) => save(it.id, { rest_s: num(e.target.value) })} /></td>
                    <td className={`max-md:col-span-3 md:py-2 md:pr-2 ${row === it.id ? '' : 'max-md:hidden'}`}><span className="mb-1 block text-xs text-muted md:hidden">{tx('Tempo')}</span><input aria-label={tx('Tempo, e.g. 4/2/1')} placeholder="4/2/1" className={cell} defaultValue={it.tempo ?? ''}
                      onBlur={(e) => { const t = tempoOf(e.target.value); if (t === undefined) { e.target.value = it.tempo ?? ''; onError(new Error(tr('A tempo is three numbers like 4/2/1, or X for explosive.'))); return; } e.target.value = t ?? ''; if (t !== (it.tempo ?? null)) save(it.id, { tempo: t }); }} /></td>
                  </>
                )}
                <td className={`max-md:col-span-6 md:py-2 md:pr-2 ${row === it.id ? '' : 'max-md:hidden'}`}><span className="mb-1 block text-xs text-muted md:hidden">{tx('Notes')}</span><input aria-label={tx('Notes')} className={cell} defaultValue={it.notes} maxLength={1000} onBlur={(e) => e.target.value !== it.notes && save(it.id, { notes: e.target.value })} /></td>
                <td className="text-right max-md:col-span-2 max-md:col-start-5 max-md:row-start-1 md:py-2">
                  <span className="inline-flex items-center gap-1">
                  {i > 0 && <button type="button" aria-label={tx('Move {x} up', { x: exName(it.exercise_name) })} title={tx('Move up')} onClick={() => up(i)} className="grid size-9 place-items-center rounded text-muted hover:bg-raised hover:text-ink"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6" /></svg></button>}
                  <button aria-label={tx('Remove {x}', { x: exName(it.exercise_name) })} className="grid size-9 place-items-center rounded text-muted hover:text-danger"
                    onClick={async () => { onError((await supabase.from('plan_items').delete().eq('id', it.id)).error); onChange(); }}><XIcon /></button>
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <form action={addItem} className="mt-3 flex gap-2 max-sm:flex-col">
          <ExerciseInput key={w.plan_items.length} />
          <SubmitButton className="btn btn-quiet min-h-9 px-3 text-sm">{tx('Add exercise')}</SubmitButton>
        </form>
        {w.plan_items.length > 0 && (
          <div className="mt-4 border-t border-line pt-3">
            <p className="mb-2 text-xs text-muted">{tx('Added for the athlete from these exercises. Add your own stretching exercise to replace it.')}</p>
            <ProgramStretch names={w.plan_items.map((i) => i.exercise_name)} title={tx(w.title)} />
          </div>
        )}
      </div>
      {info && <ExerciseInfo name={info} canSwap={false} preview onSwap={async () => null} onClose={() => setInfo('')} />}
    </article>
  );
}

/** Text input with suggestions from the exercise library; any name is allowed. */
/** "4-2-1", "4/2/1", "x/x/x" → "4/2/1" or "X/X/X"; empty → null; anything else → undefined (not valid). */
function tempoOf(v: string): string | null | undefined {
  const t = v.trim().toUpperCase().replace(/[-–.\s]+/g, '/');
  if (!t) return null;
  return /^([0-9]{1,2}|X)\/([0-9]{1,2}|X)\/([0-9]{1,2}|X)(\/([0-9]{1,2}|X))?$/.test(t) ? t : undefined;
}

/** The training phase of a week (OPT model): set on every workout of that week. */
function WeekPhase({ planId, week, value, onChange, onError }: { planId: string; week: number; value: number | null; onChange: () => void; onError: (e: unknown) => void }) {
  const tx = useT();
  return (
    <label className="text-sm"><span className="mr-2 text-muted">{tx('Phase')}</span>
      <select value={value ?? ''} className="field inline-block min-h-9 w-auto py-1"
        onChange={async (e) => { const phase = e.target.value ? Number(e.target.value) : null; onError((await supabase.from('plan_workouts').update({ phase }).eq('plan_id', planId).eq('week', week)).error); onChange(); }}>
        <option value="">{tx('No phase')}</option>
        {([1, 2, 3, 4, 5] as const).map((n) => <option key={n} value={n}>{n} · {tx(PHASE_SHORT[n])}</option>)}
      </select>
    </label>
  );
}

function ExerciseInput() {
  const tx = useT();
  const [q, setQ] = useState('');
  const [list, setList] = useState<string[]>([]);
  const [id] = useState(() => `ex-${Math.random().toString(36).slice(2, 8)}`);
  useEffect(() => {
    if (q.trim().length < 2) return;
    const t = setTimeout(async () => {
      const { data } = await supabase.from('exercises').select('name').eq('hidden', false).or(`name.ilike.%${q.trim().replace(/[,()%]/g, ' ')}%,names->>en.ilike.%${q.trim().replace(/[,()%]/g, ' ')}%`).order('name').limit(15);
      setList([...new Set([...exFind(q, 15), ...(data ?? []).map((x) => x.name)])].slice(0, 20));   // also by its English or French name
    }, 200);
    return () => clearTimeout(t);
  }, [q]);
  return (
    <>
      <input name="exercise" list={id} value={q} onChange={(e) => setQ(e.target.value)} placeholder={tx('Search 1,800+ exercises or type your own')}
        aria-label={tx('Exercise')} maxLength={120} className="field min-h-9 flex-1 text-sm" />
      <datalist id={id}>{(q.trim().length < 2 ? [] : list).map((n) => <option key={n} value={n}>{exName(n) === n ? undefined : exName(n)}</option>)}</datalist>
    </>
  );
}

/** The start date of a program for a client, as a form field named "start". */
function StartDate() {
  // a running program towards a race comes with the Monday it has to start on
  const [d, setD] = useState(() => { const s = new URLSearchParams(window.location.search).get('start') ?? '', now = isoDay(new Date()); return /^\d{4}-\d{2}-\d{2}$/.test(s) && s > now ? s : now; });
  return <DateField name="start" label={tr('Starts on')} value={d} onChange={setD} />;
}

/** Copy this week to the weeks after it. Weeks that already have workouts stay as they are. */
function CopyWeek({ planId, week, taken, last, onDone }: { planId: string; week: number; taken: number[]; last: number; onDone: () => void }) {
  const tx = useT();
  const free = Array.from({ length: 104 - week }, (_, i) => week + 1 + i).find((n) => !taken.includes(n)) ?? null;
  const [open, setOpen] = useState(false);
  const [from, setFrom] = useState(''), [to, setTo] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  if (!free) return null;
  async function copy() {
    const a = Number(from), b = Number(to);
    if (!Number.isInteger(a) || !Number.isInteger(b) || a < 1 || b < a || b > 104) return setMsg(tx('Fill in two weeks, for example 2 to 8.'));
    setBusy(true); setMsg('');
    const { data, error } = await supabase.rpc('copy_week', { p_plan: planId, p_from: week, p_first: a, p_last: b });
    setBusy(false);
    if (error) return setMsg(tx('The week could not be copied. Try again.'));
    if (!data?.length) return setMsg(tx('Those weeks already have workouts. Pick empty weeks.'));
    const full = Array.from({ length: b - a + 1 }, (_, i) => a + i).filter((n) => n !== week && !data.includes(n));
    toast(full.length ? tx('Copied to week {w}. Week {f} already had workouts and stayed as it was.', { w: data.join(', '), f: full.join(', ') }) : tx('Copied to week {w}.', { w: data.join(', ') }));
    setOpen(false); onDone();
  }
  if (!open) return <button type="button" onClick={() => { setFrom(String(free)); setTo(String(Math.max(free, last))); setMsg(''); setOpen(true); }} className="mt-2 text-sm font-semibold underline underline-offset-4">{tx('Copy week {n}', { n: week })}</button>;
  return (
    <div className="mt-3 rounded-lg border border-line bg-surface p-4">
      <p className="font-semibold">{tx('Copy week {n} to', { n: week })}</p>
      <div className="mt-3 flex flex-wrap items-end gap-3">
        <label className="text-sm"><span className="mb-1 block text-muted">{tx('From week')}</span><input inputMode="numeric" value={from} onChange={(e) => setFrom(e.target.value)} className="field w-20 tabular-nums" /></label>
        <label className="text-sm"><span className="mb-1 block text-muted">{tx('To week')}</span><input inputMode="numeric" value={to} onChange={(e) => setTo(e.target.value)} className="field w-20 tabular-nums" /></label>
        <button type="button" onClick={copy} disabled={busy} className="btn btn-primary">{busy ? tx('Copying…') : tx('Copy')}</button>
        <button type="button" onClick={() => setOpen(false)} className="btn btn-quiet">{tx('Cancel')}</button>
      </div>
      <p className="mt-2 text-xs text-muted">{tx('Everything goes along: exercises, sets, reps, rest and supersets. Change a week afterwards as you like.')}</p>
      {msg && <p role="alert" className="mt-2 text-sm text-danger">{msg}</p>}
    </div>
  );
}

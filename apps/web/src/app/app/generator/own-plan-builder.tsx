'use client';
// Build your own program: a name, the weeks and the days, and for every day an empty workout or one of your saved workouts.
// After that everything is filled in and changed in the program itself. For coaches and for people who train on their own.
import { cameBack } from '@/lib/back';
import { readCache, writeCache } from '@/lib/cache';
import type { Own } from '@trainbord/core/own';
import { ownSession } from '@trainbord/core/own';
import { classSession, readClass } from '@trainbord/core/own-class';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ModeIcon } from '@/components/modes';
import { DayChips } from '@/components/program-days';
import { GOALS, type Kind, kinds } from '@/lib/data';
import { friendly } from '@/lib/errors';
import { kindOf, sessionRows } from '@/lib/generator';
import { useT } from '@/lib/i18n';
import { useRole } from '@/lib/role';
import { supabase } from '@/lib/supabase';

type Day = { title: string; kind: Kind; minutes: number; from: string };   // from: a saved workout, or '' to fill it in later
type Saved = { id: string; source: string; title: string; kind: string; minutes: number | null };
const DAY = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const blank = (): Day => ({ title: '', kind: 'strength', minutes: 60, from: '' });

/** The exercises of a saved workout, as rows of a program. */
async function rowsOf(s: Saved): Promise<{ items: Record<string, unknown>[]; kind: Kind }> {
  if (s.source === 'own') {
    const { data, error } = await supabase.from('own_workouts').select('title, data').eq('id', s.id).single();
    if (error) throw error;
    const c = readClass(data.data), session = c ? classSession(c, 12) : ownSession(data.data as unknown as Own, 1);
    return { items: sessionRows(session), kind: c ? 'conditioning' : kindOf(session) };
  }
  const { data, error } = await supabase.from('plan_items').select('exercise_name, sets, rest_s, duration_s, distance_m, pace_s_per_km, notes, reps_min, reps_max, rpe, tempo, group_label').eq('plan_workout_id', s.id).order('position');
  if (error) throw error;
  return { items: data ?? [], kind: s.kind as Kind };
}

export function OwnPlanBuilder() {
  const tx = useT(), role = useRole(), router = useRouter(), coach = role === 'coach';
  const [title, setTitle] = useState(''), [goal, setGoal] = useState(''), [weeks, setWeeks] = useState(8);
  const [days, setDays] = useState<number[]>([1, 3, 5]);
  const [on, setOn] = useState<Record<number, Day>>({});
  const [every, setEvery] = useState(true);   // the same days in every week, to change afterwards
  const [saved, setSaved] = useState<Saved[]>([]);
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  useEffect(() => { supabase.rpc('saved_workouts').then(({ data }) => setSaved((data ?? []) as Saved[])); }, []);
  const [ready, setReady] = useState(false);
  useEffect(() => {   // back from another screen: what was filled in is still there
    const was = cameBack() ? readCache<{ title: string; goal: string; weeks: number; days: number[]; on: Record<number, Day>; every: boolean }>('made:ownplan') : null;
    queueMicrotask(() => { if (was) { setTitle(was.title); setGoal(was.goal); setWeeks(was.weeks); setDays(was.days); setOn(was.on); setEvery(was.every); } setReady(true); });
  }, []);
  useEffect(() => { if (ready) writeCache('made:ownplan', { title, goal, weeks, days, on, every }); }, [ready, title, goal, weeks, days, on, every]);
  const of = (d: number) => on[d] ?? blank(), set = (d: number, p: Partial<Day>) => setOn((x) => ({ ...x, [d]: { ...(x[d] ?? blank()), ...p } }));

  async function make(e: React.FormEvent) {
    e.preventDefault(); setError('');
    if (!title.trim()) return setError(tx('Give the program a name.'));
    if (!days.length) return setError(tx('Choose at least one day.'));
    if (!(weeks >= 1 && weeks <= 52)) return setError(tx('Choose 1 to 52 weeks.'));
    setBusy(true);
    try {
      const list = await Promise.all(days.map(async (d) => {
        const x = of(d), s = saved.find((w) => w.id === x.from), r = s ? await rowsOf(s) : null;
        if (r && r.items.length > 40) throw new Error(tx('“{a}” has more than 40 parts. That is too many for a program.', { a: s!.title }));
        return { day: d, title: (x.title.trim() || s?.title || tx('Workout {n}', { n: days.indexOf(d) + 1 })).slice(0, 120), kind: r?.kind ?? x.kind, minutes: s?.minutes ?? x.minutes, items: r?.items ?? [] };
      }));
      const count = list.reduce((a, x) => a + x.items.length, 0), copies = every ? weeks : 1;
      const { data, error } = await supabase.rpc('create_program', { p: {
        title: title.trim(), description: '', goal, kind: list[0].kind, level: null, weeks, per_week: days.length,
        workouts: Array.from({ length: copies }, (_, w) => list.map((x) => ({ ...x, week: w + 1 }))).flat(),
      } as never });
      if (error || !data) throw new Error(tx('The program could not be created. Try again.'));
      router.push(`/app/programs/edit?id=${data}${count ? '' : '&new=1'}`);
    } catch (e) { setError(friendly(e)); setBusy(false); }
  }

  if (!role) return <p className="text-muted">{tx('Loading…')}</p>;
  return (
    <div className="max-w-3xl">
      <title>{tx('Build your own program · Trainbord')}</title>
      <Link href={coach ? '/app/generator' : '/app/programs'} className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline">{coach ? tx('← Generator') : tx('← All programs')}</Link>
      <div className="mt-3 flex items-center gap-3"><ModeIcon k="ownplan" /><h1 className="text-[clamp(32px,4vw,44px)]">{tx('Build your own program')}</h1></div>
      <p className="mt-2 max-w-[60ch] text-muted">{tx('First the outline: how long and on which days. Then you go to the program and add the exercises.')}</p>
      <form onSubmit={make} className="mt-6 space-y-6 rounded-lg border border-line bg-surface p-5">
        <label className="block"><span className="mb-1.5 block text-sm font-semibold">{tx('Program name')}</span><input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} placeholder={tx('e.g. Half marathon + strength, 12 weeks')} className="field" /></label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block"><span className="mb-1.5 block text-sm font-semibold">{tx('Goal')} <span className="font-normal text-muted">{tx('(optional)')}</span></span><select value={goal} onChange={(e) => setGoal(e.target.value)} className="field"><option value="">{tx('No goal')}</option>{GOALS.map(([k, l]) => <option key={k} value={k}>{tx(l)}</option>)}</select></label>
          <label className="block"><span className="mb-1.5 block text-sm font-semibold">{tx('Number of weeks')}</span><input type="number" min={1} max={52} value={weeks || ''} onChange={(e) => setWeeks(Number(e.target.value))} className="field w-28" /></label>
        </div>
        <fieldset><legend className="mb-1.5 text-sm font-semibold">{tx('Training days')}</legend><DayChips value={days} onChange={setDays} /></fieldset>
        <ul className="space-y-3">{days.map((d) => { const x = of(d); return (
          <li key={d} className="rounded-md border border-line p-4">
            <p className="font-semibold">{tx(DAY[d - 1])}</p>
            <div className="mt-2 grid gap-3 sm:grid-cols-2">
              {saved.length > 0 && <label className="sm:col-span-2"><span className="mb-1 block text-xs text-muted">{tx('Workout')}</span><select value={x.from} onChange={(e) => set(d, { from: e.target.value })} className="field"><option value="">{tx('Fill in myself')}</option>{saved.map((s) => <option key={s.id} value={s.id}>{s.title}{s.minutes ? ` · ${s.minutes} min` : ''}</option>)}</select></label>}
              <label className="sm:col-span-2"><span className="mb-1 block text-xs text-muted">{tx('Name')}</span><input value={x.title} onChange={(e) => set(d, { title: e.target.value })} maxLength={120} placeholder={saved.find((s) => s.id === x.from)?.title ?? tx('e.g. Lower body A')} className="field" /></label>
              {!x.from && <><label><span className="mb-1 block text-xs text-muted">{tx('Type')}</span><select value={x.kind} onChange={(e) => set(d, { kind: e.target.value as Kind })} className="field">{kinds.map((k) => <option key={k.v} value={k.v}>{tx(k.l)}</option>)}</select></label>
                <label><span className="mb-1 block text-xs text-muted">{tx('Minutes')}</span><input type="number" min={5} max={600} value={x.minutes || ''} onChange={(e) => set(d, { minutes: Math.min(600, Number(e.target.value)) })} onBlur={() => set(d, { minutes: Math.max(5, x.minutes) })} className="field" /></label></>}
            </div>
          </li>); })}</ul>
        <label className="flex items-start gap-3"><input type="checkbox" checked={every} onChange={(e) => setEvery(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-ink" />
          <span>{tx('Put this in every week')}<span className="block text-sm text-muted">{tx('Untick it to fill in week 1 first. In the program you then copy that week to the others in one tap, exercises included.')}</span></span></label>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <button className="btn btn-primary w-full sm:w-auto" disabled={busy}>{busy ? tx('Creating…') : tx('Create program')}</button>
      </form>
    </div>
  );
}

'use client';
// Goals with a date. The person or their coach sets one; how far it is comes from what was really logged, never typed in.
import { useEffect, useState } from 'react';
import { type GoalKind, type GoalState, type Track, goalPace, sessionsAWeek, trackGoal } from '@trainbord/core/goals';
import { clock, parseClock } from '@trainbord/core/workout';
import { Modal } from '@/components/modal';
import { ShareSheet } from '@/components/share-card';
import { SubmitButton } from '@/components/submit-button';
import { isoDay } from '@/lib/data';
import { needsParent } from '@/lib/guardian';
import { comma, dateLocale, t as tr, useT } from '@/lib/i18n';
import { exName } from '@/lib/i18n/exercises';
import { supabase } from '@/lib/supabase';

export type Goal = { id: string; kind: GoalKind; title: string; exercise_name: string; distance_m: number | null; start_value: number | null; target: number; start_date: string; due: string; reached_on: string | null };
export type GoalNow = { goal: Goal; now: number | null; track: Track };
type Known = { lifts: Map<string, number>; runs: Map<number, number>; weight: number | null; waist: number | null; days: string[] };

const LIFTS = ['Back squat', 'Bench press', 'Deadlift', 'Overhead press', 'Hip thrust', 'Front squat', 'Roemeense deadlift'];
const RUNS: [number, string][] = [[5000, '5 km'], [10000, '10 km'], [21097.5, 'Half marathon'], [42195, 'Marathon']];
const day = (d: string) => new Date(`${d}T12:00`).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'long', year: 'numeric' });
const one = (n: number) => comma(Math.round(n * 10) / 10);

export async function loadGoals(athlete: string): Promise<{ list: GoalNow[]; known: Known }> {
  const [g, pr, bm, ci, wo] = await Promise.all([
    supabase.from('client_goals').select('id, kind, title, exercise_name, distance_m, start_value, target, start_date, due, reached_on').eq('athlete_id', athlete).order('due'),
    supabase.from('personal_records').select('exercise_name, metric, distance_m, value').eq('athlete_id', athlete).in('metric', ['e1rm', 'fastest_time']).order('achieved_at', { ascending: false }).limit(500),
    supabase.from('body_metrics').select('measured_on, weight_kg, extra').eq('athlete_id', athlete).order('measured_on', { ascending: false }).limit(60),
    supabase.from('check_ins').select('week_start, bodyweight_kg').eq('athlete_id', athlete).not('bodyweight_kg', 'is', null).order('week_start', { ascending: false }).limit(1),
    supabase.from('workouts').select('started_at, scheduled_at').eq('athlete_id', athlete).eq('status', 'completed').is('purpose', null).order('scheduled_at', { ascending: false }).limit(1000),
  ]);
  if (g.error) throw g.error;
  const lifts = new Map<string, number>(), runs = new Map<number, number>();
  for (const r of pr.data ?? []) {
    const v = Number(r.value);
    if (r.metric === 'e1rm') lifts.set(r.exercise_name, Math.max(v, lifts.get(r.exercise_name) ?? 0));
    else if (r.distance_m) runs.set(Number(r.distance_m), Math.min(v, runs.get(Number(r.distance_m)) ?? Infinity));
  }
  const w = (bm.data ?? []).find((r) => r.weight_kg != null), c = ci.data?.[0];
  const waist = (bm.data ?? []).map((r) => Number((r.extra as { waist_cm?: number } | null)?.waist_cm ?? 0)).find((n) => n > 0) ?? null;
  const known: Known = { lifts, runs, waist, weight: w && (!c || w.measured_on >= c.week_start) ? Number(w.weight_kg) : c ? Number(c.bodyweight_kg) : null,
    days: (wo.data ?? []).map((x) => x.started_at ?? x.scheduled_at).filter(Boolean).map((x) => isoDay(new Date(x!))) };
  const today = isoDay(new Date());
  const list = ((g.data ?? []) as unknown as Goal[]).map((x) => {
    const goal = { ...x, target: Number(x.target), start_value: x.start_value == null ? null : Number(x.start_value), distance_m: x.distance_m == null ? null : Number(x.distance_m) };
    const now = goal.kind === 'lift' ? lifts.get(goal.exercise_name) ?? null : goal.kind === 'run' ? runs.get(goal.distance_m ?? 0) ?? null : goal.kind === 'weight' ? known.weight
      : goal.kind === 'waist' ? waist : goal.kind === 'sessions' ? known.days.filter((d) => d >= goal.start_date).length : null;
    return { goal, now, track: trackGoal({ kind: goal.kind, start: goal.kind === 'sessions' ? 0 : goal.start_value, target: goal.target, from: goal.start_date, due: goal.due, reached: goal.reached_on }, now, today) };
  });
  // open ones by date, what is reached after them
  list.sort((a, b) => Number(a.track.state === 'reached') - Number(b.track.state === 'reached') || a.goal.due.localeCompare(b.goal.due));
  return { list, known };
}

const amount = (g: Pick<Goal, 'kind'>, n: number) => (g.kind === 'run' ? clock(Math.round(n)) : g.kind === 'sessions' ? String(Math.round(n)) : g.kind === 'waist' ? `${one(n)} cm` : `${one(n)} kg`);
const runName = (m: number | null) => tr(RUNS.find((r) => r[0] === m)?.[1] ?? `${one((m ?? 0) / 1000)} km`);
export function goalTitle(g: Goal): string {
  if (g.kind === 'own') return g.title;
  if (g.kind === 'lift') return `${exName(g.exercise_name)}: ${amount(g, g.target)}`;
  if (g.kind === 'run') return tr('{d} in {t}', { d: runName(g.distance_m), t: amount(g, g.target) });
  if (g.kind === 'sessions') return tr('{n} trainings', { n: g.target });
  return `${tr(g.kind === 'weight' ? 'Body weight' : 'Waist')}: ${amount(g, g.target)}`;
}
const STATE: Record<GoalState, [string, string]> = { reached: ['Reached', 'text-gold-ink'], ahead: ['Ahead of schedule', 'text-turf'], on: ['On schedule', 'text-turf'], behind: ['A bit behind', 'text-ink'], late: ['The date has passed', 'text-muted'], waiting: ['', 'text-muted'] };
export const goalState = (s: GoalState) => STATE[s][0] && tr(STATE[s][0]);

function Bar({ t }: { t: Track }) {
  return (
    <span className="relative mt-3 block h-2 rounded-full bg-raised" aria-hidden="true">
      <span className="block h-full rounded-full bg-gold transition-[width] duration-700" style={{ width: `${Math.max(2, t.share * 100)}%` }} />
      {t.state !== 'reached' && t.left >= 0 && <span className="absolute -top-1 h-4 w-0.5 rounded-full bg-ink" style={{ left: `${t.expected * 100}%` }} />}
    </span>
  );
}

/** `home`: at most two open goals, and nothing at all when there are none. `self`: the person themself is looking. */
export function Goals({ athleteId, self, home = false, name }: { athleteId: string; self: boolean; home?: boolean; name?: string }) {
  const tx = useT();
  const [d, setD] = useState<Awaited<ReturnType<typeof loadGoals>> | null>(null);
  const [v, setV] = useState(0), [adding, setAdding] = useState(false), [share, setShare] = useState<GoalNow | null>(null), [error, setError] = useState('');
  useEffect(() => {
    let live = true;
    loadGoals(athleteId).then((x) => {
      if (!live) return;
      setD(x);
      // reached: the day is kept, so it stays reached when a weight goes up again
      if (self) for (const g of x.list) if (g.track.state === 'reached' && !g.goal.reached_on) void supabase.from('client_goals').update({ reached_on: isoDay(new Date()) }).eq('id', g.goal.id).then(() => {});
    }).catch(() => { /* the rest of the page works without */ });
    return () => { live = false; };
  }, [athleteId, v, self]);
  if (!d) return null;
  const open = d.list.filter((g) => g.track.state !== 'reached');
  const shown = home ? open.slice(0, 2) : d.list;
  if (home && !shown.length) return null;
  async function remove(g: Goal) {
    if (!confirm(tr('Delete this goal?'))) return;
    const { error } = await supabase.from('client_goals').delete().eq('id', g.id);
    if (error) return setError(tx('Not deleted. Try again.'));
    setV((x) => x + 1);
  }
  async function tick(g: Goal) {
    const { error } = await supabase.from('client_goals').update({ reached_on: isoDay(new Date()) }).eq('id', g.id);
    if (error) return setError(tx('Not saved. Try again.'));
    setV((x) => x + 1);
  }
  return (
    <section aria-labelledby={home ? 'h-goals-home' : 'h-goals'} className={home ? 'mt-4' : 'mt-10'}>
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id={home ? 'h-goals-home' : 'h-goals'} className={home ? 'sr-only' : 'text-[26px]'}>{self ? tx('Your goals') : tx('Goals')}</h2>
        {!home && <button onClick={() => setAdding(true)} className="btn btn-quiet min-h-10">{tx('New goal')}</button>}
      </div>
      {!home && !shown.length && <p className="mt-1 max-w-[60ch] text-muted">{self ? tx('Choose something you want to reach and a date. Your trainings show by themselves whether you are on schedule.') : tx('Set a goal together. The trainings show by themselves whether {n} is on schedule.', { n: name || tx('your client') })}</p>}
      <ul className={`stage grid gap-3 ${home ? 'lg:grid-cols-2' : 'mt-3 sm:grid-cols-2'}`}>
        {shown.map((x) => {
          const { goal: g, now, track: t } = x, [say, tone] = STATE[t.state], reached = t.state === 'reached';
          return (
            <li key={g.id} className={`rounded-lg border bg-surface p-5 ${reached ? 'edge-light border-gold' : 'border-line'}`}>
              <p className="flex items-baseline justify-between gap-3 text-sm"><span className={`font-semibold ${tone}`}>{say ? tx(say) : tx('Goal')}</span>
                <span className="text-muted">{reached ? (g.reached_on ? day(g.reached_on) : '') : t.left < 0 ? day(g.due) : t.left === 0 ? tx('today') : t.left === 1 ? tx('1 day left') : t.left < 60 ? tx('{n} days left', { n: t.left }) : tx('{n} weeks left', { n: Math.round(t.left / 7) })}</span></p>
              <p className="mt-1 font-display text-[24px] leading-tight">{goalTitle(g)}</p>
              {g.kind !== 'own' && <Bar t={t} />}
              <p className="mt-2 text-sm text-muted">
                {g.kind === 'own' ? tx('By {d}', { d: day(g.due) }) : now == null ? tx('Nothing measured yet') : tx('Now {a}', { a: amount(g, now) })}
                {!reached && g.kind === 'sessions' && t.perWeek != null && t.left > 0 ? ` · ${t.perWeek > 7 ? tx('more than one training a day needed: choose a later date') : tx('{n} a week still needed', { n: one(t.perWeek) })}` : ''}
                {!reached && g.kind === 'lift' ? ` · ${tx('estimated 1RM')}` : ''}
              </p>
              {!home && <p className="mt-2 flex flex-wrap gap-x-5 text-sm">
                {g.kind === 'own' && !reached && <button onClick={() => tick(g)} className="min-h-9 font-semibold underline underline-offset-4">{tx('I did it')}</button>}
                {reached && self && <button onClick={() => setShare(x)} className="min-h-9 font-semibold underline underline-offset-4">{tx('Share')}</button>}
                <button onClick={() => remove(g)} className="min-h-9 text-muted underline underline-offset-4">{tx('Delete')}</button>
              </p>}
            </li>
          );
        })}
      </ul>
      {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
      {adding && <NewGoal athleteId={athleteId} known={d.known} onClose={() => setAdding(false)} onSaved={() => { setAdding(false); setV((x) => x + 1); }} />}
      {share && <ShareSheet onClose={() => setShare(null)} card={{ over: tx('Goal reached'), title: share.goal.kind === 'lift' ? exName(share.goal.exercise_name) : share.goal.kind === 'run' ? runName(share.goal.distance_m) : goalTitle(share.goal),
        big: share.goal.kind === 'lift' || share.goal.kind === 'run' ? { value: amount(share.goal, share.now ?? share.goal.target), label: share.goal.kind === 'lift' ? tx('estimated 1RM') : tx('Time') } : null,
        stats: [[day(share.goal.start_date), tx('started')], [day(share.goal.reached_on ?? isoDay(new Date())), tx('reached')]], lines: null, foot: 'trainbord.github.io' }} />}
    </section>
  );
}

const KINDS: [GoalKind, string][] = [['lift', 'Lift more'], ['run', 'Run faster'], ['sessions', 'Train often'], ['weight', 'Body weight'], ['waist', 'Waist'], ['own', 'In my own words']];
const chip = 'min-h-10 rounded-full border border-line px-4 text-sm hover:border-muted aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface';

function NewGoal({ athleteId, known, onClose, onSaved }: { athleteId: string; known: Known; onClose: () => void; onSaved: () => void }) {
  const tx = useT();
  const plus = (weeks: number) => { const d = new Date(); d.setDate(d.getDate() + weeks * 7); return isoDay(d); };
  const lifts = [...new Set([...known.lifts.keys(), ...LIFTS])];
  const [kind, setKind] = useState<GoalKind>('lift'), [lift, setLift] = useState(lifts[0]), [dist, setDist] = useState(5000), [target, setTarget] = useState(''), [title, setTitle] = useState('');
  const [due, setDue] = useState(() => plus(12)), [today] = useState(() => isoDay(new Date())), [state, setState] = useState('');
  const start = kind === 'lift' ? known.lifts.get(lift) ?? null : kind === 'run' ? known.runs.get(dist) ?? null : kind === 'weight' ? known.weight : kind === 'waist' ? known.waist : null;
  const raw = Number(target.replace(',', '.')), goal = kind === 'own' ? 1 : kind === 'run' ? parseClock(target) ?? 0 : target.trim() && raw > 0 ? raw : 0;
  const weeks = (Date.parse(due) - Date.parse(today)) / 6048e5, pace = goal && weeks > 0 ? goalPace(kind, start, goal, weeks) : 'fine';
  const often = kind === 'sessions' && goal && weeks > 0 ? sessionsAWeek(goal, weeks) : 0;
  async function save() {
    setState('');
    if (kind === 'own' ? !title.trim() : !goal) return setState(kind === 'run' ? tx('Fill in the time as minutes:seconds, for example 27:30.') : tx('Fill in what you want to reach.'));
    if (!(due > today)) return setState(tx('Choose a date in the future.'));
    if (kind === 'lift' && start != null && goal <= start) return setState(tx('You already lift that. Aim higher than {a}.', { a: `${one(start)} kg` }));
    if (kind === 'run' && start != null && goal >= start) return setState(tx('You already run that. Aim faster than {a}.', { a: clock(Math.round(start)) }));
    const { error } = await supabase.from('client_goals').insert({ athlete_id: athleteId, kind, title: kind === 'own' ? title.trim() : '', exercise_name: kind === 'lift' ? lift : '', distance_m: kind === 'run' ? dist : null, start_value: start, target: kind === 'sessions' ? Math.round(goal) : goal, start_date: today, due });
    if (error) return setState(needsParent(error) ? tx('A parent has to agree before this is kept. Ask them in Settings.') : /too low/.test(error.message) ? tx('This weight is too low to set as a goal.') : /too fast/.test(error.message) ? tx('This is too fast. Choose a later date.') : tx('Not saved. Try again.'));
    onSaved();
  }
  return (
    <Modal title={tx('New goal')} onClose={onClose}>
      <form action={save} className="space-y-5">
        <div role="group" aria-label={tx('What do you want?')} className="flex flex-wrap gap-2">{KINDS.map(([k, l]) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => { setKind(k); setTarget(''); setState(''); }} className={chip}>{tx(l)}</button>)}</div>
        {kind === 'lift' && <label className="block"><span className="mb-1 block text-sm font-semibold">{tx('Exercise')}</span><select value={lift} onChange={(e) => setLift(e.target.value)} className="field">{lifts.map((l) => <option key={l} value={l}>{exName(l)}</option>)}</select></label>}
        {kind === 'run' && <div role="group" aria-label={tx('Distance')} className="flex flex-wrap gap-2">{RUNS.map(([m, l]) => <button key={m} type="button" aria-pressed={dist === m} onClick={() => setDist(m)} className={chip}>{tx(l)}</button>)}</div>}
        {kind === 'own' ? <label className="block"><span className="mb-1 block text-sm font-semibold">{tx('What do you want to reach?')}</span><input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} className="field" placeholder={tx('My first pull-up')} /></label>
          : <label className="block"><span className="mb-1 block text-sm font-semibold">{kind === 'lift' ? tx('Goal in kg (estimated 1RM)') : kind === 'run' ? tx('Goal time (min:sec)') : kind === 'sessions' ? tx('How many trainings in total?') : kind === 'weight' ? tx('Goal in kg') : tx('Goal in cm')}</span>
            <input value={target} onChange={(e) => setTarget(e.target.value)} inputMode={kind === 'run' ? 'text' : 'decimal'} className="field" placeholder={kind === 'run' ? '25:00' : kind === 'sessions' ? '30' : ''} />
            {kind !== 'sessions' && <span className="mt-1 block text-sm text-muted">{start == null ? tx('Nothing measured yet; the first time counts as your start.') : tx('Now {a}', { a: amount({ kind }, start) })}</span>}</label>}
        <div><label className="block"><span className="mb-1 block text-sm font-semibold">{tx('By when?')}</span><input type="date" value={due} min={today} onChange={(e) => setDue(e.target.value)} className="field" /></label>
          <span className="mt-2 flex flex-wrap gap-2">{[8, 12, 26].map((w) => <button key={w} type="button" aria-pressed={due === plus(w)} onClick={() => setDue(plus(w))} className={chip}>{tx('{n} weeks', { n: w })}</button>)}</span></div>
        {pace === 'too much' && kind !== 'weight' && <p role="status" className="rounded-md border border-danger p-3 text-danger">{tx('This is not realistic in this time. Choose a later date or a smaller step. You can still try, at your own risk.')}</p>}
        {pace === 'tough' && <p role="status" className="rounded-md border border-gold p-3">{tx('This is ambitious. It takes training every week, without long breaks.')}</p>}
        {often > 0 && <p role="status" className={often > 6 ? 'text-danger' : 'text-muted'}>{often > 6 ? tx('That is {n} trainings a week: too many to recover from. Choose a later date.', { n: one(often) }) : tx('That is {n} trainings a week.', { n: one(often) })}</p>}
        <p role="alert" className="text-sm text-danger">{state}</p>
        <SubmitButton className="btn btn-primary w-full">{tx('Save goal')}</SubmitButton>
      </form>
    </Modal>
  );
}

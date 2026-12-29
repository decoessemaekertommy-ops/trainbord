'use client';
// What the generators for cycling, swimming, mobility and running with strength share: for whom, the result week by week, and
// saving, starting or keeping it. Each of them brings its own form and makes its own program.
import { healthFirst } from '@/lib/health-first';
import { TextMorph } from '@/components/motion';
import type { MadePlan } from '@trainbord/core/plan-kit';
import { programStart } from '@trainbord/core/schedule';
import { prescription } from '@trainbord/core/workout';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { DateField } from '@/components/date-field';
import { ExerciseInfo } from '@/components/exercise-info';
import { GoalCheck, OwnRisk } from '@/components/goal-check';
import { ModeIcon } from '@/components/modes';
import { FirstWeek } from '@/components/program-days';
import { ProgramStretch } from '@/components/program-stretch';
import { SaveLater } from '@/components/save-later';
import { type AthleteOption, isoDay, myAthletes } from '@/lib/data';
import { friendly } from '@/lib/errors';
import { dateLocale, useT } from '@/lib/i18n';
import { exName, exText } from '@/lib/i18n/exercises';
import { type MadeInfo, saveMadePlan } from '@/lib/made-plan';
import { myAthleteId } from '@/lib/nutrition';
import { long } from '@/lib/race-date';
import { useRole } from '@/lib/role';
import { supabase, userId } from '@/lib/supabase';
import { type Flow, ForWhom, Stepped, keptAnswers } from './steps';

export type Made = { key: number; p: MadePlan; info: MadeInfo; days: number[]; race: { date: string; start: string } | null };
const PHASE = { base: 'Base', build: 'Build-up', special: 'Last phase', taper: 'Tapering', race: 'Last week' } as const;
const DAY = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const pill = 'min-h-11 rounded-full border border-line px-4 text-sm hover:border-muted aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface';
/** Exercises have an explanation to open; warming up, distances and rides do not. */
const PLAIN = /^(\d|Opwarm|Cooldown|Inlopen|Uitlopen|Lopen|Infietsen|Uitfietsen|Inzwemmen|Uitzwemmen|Techniek|Rustig|Meetmoment|Jouw|Alleen)|wedstrijd/;

export function Pills<T extends string | number>({ label, list, value, onChange, note }: { label: string; list: readonly (readonly [T, string])[]; value: T; onChange: (v: T) => void; note?: string }) {
  const tx = useT();
  return (
    <fieldset><legend className="mb-1.5 text-sm font-semibold">{tx(label)}</legend>
      <div className="flex flex-wrap gap-1.5">{list.map(([k, l]) => <button key={k} type="button" aria-pressed={value === k} onClick={() => onChange(k)} className={pill}>{tx(l)}</button>)}</div>
      {note && <p className="mt-2 text-sm text-muted">{tx(note)}</p>}</fieldset>
  );
}
export function Num({ label, value, onChange, unit, optional = false, placeholder, wide = false }: { label: string; value: string; onChange: (v: string) => void; unit?: string; optional?: boolean; placeholder?: string; wide?: boolean }) {
  const tx = useT();
  return (
    <label className="block"><span className="mb-1.5 block text-sm font-semibold">{tx(label)} {optional && <span className="font-normal text-muted">{tx('(optional)')}</span>}</span>
      <span className="flex items-center gap-2"><input value={value} onChange={(e) => onChange(e.target.value)} inputMode={wide ? 'text' : 'decimal'} autoComplete="off" placeholder={placeholder} className={`field tabular-nums ${wide ? 'w-28' : 'w-24'}`} />{unit && <span className="text-sm">{tx(unit)}</span>}</span></label>
  );
}
/** A number as people type it: a comma or a point; null when it is empty or not a number. */
export const num = (v: string): number | null => { const x = Number(v.trim().replace(',', '.')); return v.trim() && Number.isFinite(x) ? x : null; };

/** The date it is for, or a number of weeks. */
export function DateWeeks({ label, on, setOn, until, lo, hi, weeks, setWeeks }: { label: string | null; on: string; setOn: (v: string) => void; until: { weeks: number; start: string } | null; lo: number; hi: number; weeks: number; setWeeks: (n: number) => void }) {
  const tx = useT();
  return (<>
    {label && <label className="block"><span className="mb-1.5 block text-sm font-semibold">{tx(label)} <span className="font-normal text-muted">{tx('(optional)')}</span></span><input type="date" value={on} min={isoDay(new Date())} onChange={(e) => setOn(e.target.value)} className="field max-w-[260px]" />
      {until && until.weeks >= lo && <span className="mt-1.5 block text-xs text-muted">{tx('{n} weeks, from {a} until {b}.', { n: until.weeks, a: long(until.start), b: long(on) })}</span>}</label>}
    {!until && <label className="block"><span className="mb-1.5 block text-sm font-semibold">{tx('Number of weeks')}</span><select value={Math.min(hi, Math.max(lo, weeks))} onChange={(e) => setWeeks(Number(e.target.value))} className="field max-w-[260px]">{Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).map((n) => <option key={n} value={n}>{tx('{n} weeks', { n })}</option>)}</select></label>}
  </>);
}

export function MadeShell({ mode, title, intro, flow, make, who, setWho, onWho, made, ways = [], replaces, note }: {
  mode: string; title: string; intro: string; flow: Flow; make: () => void; who: string; setWho: (athlete: string) => void; onWho: (athlete: string) => Promise<void>; made: Made | null;
  ways?: { label: string; go: () => void }[]; replaces: (goal: string) => boolean; note?: string;
}) {
  const tx = useT(), role = useRole(), router = useRouter(), forWho = useSearchParams().get('who') ?? '', coach = role === 'coach';
  const [clients, setClients] = useState<AthleteOption[]>([]);
  const [week, setWeek] = useState(1), [start, setStart] = useState(isoDay(new Date()));
  const [risk, setRisk] = useState(false), [busy, setBusy] = useState(false), [failed, setFailed] = useState(''), [info, setInfo] = useState('');
  const [mine, setMine] = useState<{ id: string; title: string; goal: string }[]>([]);
  const [last, setLast] = useState(0);
  if (made && made.key !== last) { setLast(made.key); setWeek(1); setRisk(false); setFailed(''); }   // a new program starts at week 1

  useEffect(() => {
    if (!role) return;
    let live = true;
    const back = !!keptAnswers();   // the answers of before stay as they are
    (async () => {
      try {
        if (role === 'coach') { const l = await myAthletes(); if (!live) return; setClients(l); if (!back && l.some((c) => c.athlete === forWho)) { setWho(forWho); await onWho(forWho); } return; }
        const [me, athlete] = await Promise.all([userId(), myAthleteId()]);
        const { data } = await supabase.from('plan_assignments').select('id, plans(title, goal)').eq('athlete_id', athlete).eq('status', 'active').eq('assigned_by', me);
        if (!live) return;
        setMine((data ?? []).filter((a) => a.plans).map((a) => ({ id: a.id, ...(a.plans as { title: string; goal: string }) })));
        if (!back) await onWho(athlete);
      } catch { /* the form also works empty */ }
    })();
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the role is known
  }, [role]);

  const slots = useMemo(() => made?.p.weeks.flatMap((w) => w.sessions.map((s, i) => ({ id: `${w.week}-${i}`, week: w.week, day: s.day, position: i }))) ?? [], [made]);
  const no = made?.p.check.level === 'no', old = mine.filter((a) => replaces(a.goal));
  async function save(now = true) {
    if (!made || (no && !risk)) return;
    setBusy(true); setFailed('');
    try {
      if (!coach && now && !(await healthFirst())) return setBusy(false);
      const id = await saveMadePlan(made.p, made.info, clients.find((c) => c.athlete === who)?.name.split(' ')[0] ?? '', made.race, !!no);
      if (coach) return router.push(`/app/programs/edit?id=${id}${made.race ? `&start=${made.race.start}` : ''}`);
      if (!now) return router.push(`/app/programs/view?id=${id}&saved=1`);
      const athlete = await myAthleteId();
      const { data, error } = await supabase.from('plan_assignments').insert({ plan_id: id, athlete_id: athlete, start_date: made.race?.start ?? programStart(start, slots, made.days), days: made.days }).select('id').single();
      if (error || !data) { await supabase.from('plans').delete().eq('id', id); throw new Error(tx('The program could not be started. Check your connection and try again.')); }
      for (const a of old) await supabase.from('plan_assignments').update({ status: 'cancelled' }).eq('id', a.id);
      router.push(`/app/program?a=${data.id}`);
    } catch (e) { setFailed(friendly(e)); setBusy(false); }
  }

  async function pick(id: string) { setWho(id); flow.setError(''); if (id) try { await onWho(id); } catch (x) { flow.setError(friendly(x)); } }
  const [one, ...later] = flow.asks, client = clients.find((c) => c.athlete === who)?.name;
  const steps = [{ ...one, said: client ? `${client} · ${one.said}` : one.said, body: <>{coach && clients.length > 0 && <ForWhom clients={clients} who={who} onPick={pick} note="What is in the profile is filled in for you." />}{one.body}</> }, ...later];

  if (!role) return <p className="text-muted">{tx('Loading…')}</p>;
  const shown = made?.p.weeks.find((w) => w.week === week), top = made ? Math.max(...made.p.weeks.map((w) => w.minutes)) : 1, flat = made?.p.unit === null;
  const amount = (n: number) => (made?.p.unit === 'm' ? `${n.toLocaleString(dateLocale())} m` : tx('about {k} km', { k: n }));
  return (
    <>
      <title>{`${tx(title)} · ${tx('Trainbord')}`}</title>
      <Link href={coach ? '/app/generator' : '/app/programs'} className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline">{coach ? tx('← Generator') : tx('← All programs')}</Link>
      <div className="mt-3 flex items-center gap-3"><ModeIcon k={mode} /><h1 className="text-[clamp(32px,4vw,44px)]">{tx(title)}</h1></div>
      <p className="mt-2 max-w-[60ch] text-muted">{tx(intro)}</p>

      <Stepped flow={flow} steps={steps} make={make}>
        <section id="made-plan" aria-label={tx('Program')} className="min-w-0 scroll-mt-20">
          {!made ? <p className="rounded-lg border border-dashed border-line p-6 text-sm text-muted">{tx('Your program appears here. Nothing is saved until you say so.')}</p> : (
            <>
              <h2 className="text-3xl">{exText(made.info.title)}</h2>
              {note && <p className="mt-2 text-muted">{note}</p>}
              <GoalCheck level={made.p.check.level} title={tx({ no: 'Not achievable this way', tight: 'Just achievable', ok: 'Achievable', ample: 'Well achievable' }[made.p.check.level])} coach={coach} instead={no ? ways : []}
                reasons={made.p.check.reasons.map((r) => tx(r.k, r.v && Object.fromEntries(Object.entries(r.v).map(([k, v]) => [k, typeof v === 'string' && dateLocale().startsWith('en') ? v.replace(/^(\d+),(\d)$/, '$1.$2') : v]))))} small={tx('An estimate from averages: sleep, food and how regularly you train decide a lot.')} />
              {made.p.warnings.map((w) => <p key={w.k} className="mt-3 rounded-md border border-volt/60 bg-raised px-4 py-3 text-sm">{tx(w.k, w.v)}</p>)}

              {flat ? (
                <div role="group" aria-label={tx('Week')} className="mt-6 flex flex-wrap gap-1.5">{made.p.weeks.map((w) => <button key={w.week} type="button" aria-pressed={w.week === week} onClick={() => setWeek(w.week)} aria-label={tx('Week {a}', { a: w.week })}
                  className="size-11 rounded-md border border-line bg-surface text-sm font-semibold tabular-nums hover:border-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface">{w.week}</button>)}</div>
              ) : (<>
                <h3 className="mt-6 text-lg font-semibold">{tx('Minutes per week')}</h3>
                <div role="group" aria-label={tx('Week')} className="mt-3 flex h-36 items-end gap-1">
                  {made.p.weeks.map((w) => (
                    <button key={w.week} type="button" aria-pressed={w.week === week} onClick={() => setWeek(w.week)} aria-label={tx('Week {a}: {b} min', { a: w.week, b: w.minutes })} className="group flex h-full min-w-0 flex-1 flex-col justify-end">
                      <span className={`block rounded-t-sm ${w.week === week ? 'bg-ink' : w.light ? 'bg-line group-hover:bg-muted' : w.phase === 'taper' || w.phase === 'race' ? 'bg-volt group-hover:bg-muted' : 'bg-muted/60 group-hover:bg-muted'}`} style={{ height: `${Math.max(6, (w.minutes / top) * 100)}%` }} />
                      <span className={`mt-1 block text-center text-xs tabular-nums ${w.week === week ? 'font-semibold' : 'text-muted'}`}>{w.week}</span>
                    </button>
                  ))}
                </div></>)}
              {shown && (
                <>
                  <p className="mt-4"><span className="font-semibold">{tx('Week {a}', { a: shown.week })} · {tx(PHASE[shown.phase])}</span> <span className="text-muted">· {shown.minutes} min{shown.amount > 0 ? ` · ${amount(shown.amount)}` : ''}{shown.light ? ` · ${tx('lighter week')}` : ''}</span></p>
                  <ul className="mt-3 space-y-3">
                    {shown.sessions.map((s, n) => (
                      <li key={`${made.key}-${shown.week}-${s.day}`} className="rounded-lg border border-line bg-surface">
                        <details open={n === 0}>
                          <summary className="flex cursor-pointer list-none items-baseline gap-3 px-4 py-4 sm:px-5 [&::-webkit-details-marker]:hidden"><span className="w-8 shrink-0 text-sm text-muted">{tx(DAY[s.day - 1])}</span><span className="min-w-0 flex-1 font-semibold">{exText(s.title)}</span><span className="shrink-0 text-sm tabular-nums text-muted">± {s.minutes} min</span></summary>
                          <ol className="divide-y divide-line border-t border-line px-4 text-sm sm:px-5">
                            {s.items.map((it, i) => (
                              <li key={i} className="py-2.5">
                                <span className="flex items-baseline justify-between gap-3">
                                  <span className="min-w-0 font-medium">{it.group_label && <span className="mr-2 text-muted">{it.group_label}</span>}{PLAIN.test(it.exercise_name) ? exName(it.exercise_name) : <button type="button" onClick={() => setInfo(it.exercise_name)} className="text-left underline decoration-line underline-offset-4 hover:decoration-ink">{exName(it.exercise_name)}</button>}</span>
                                  {!PLAIN.test(it.exercise_name) && <span className="shrink-0 tabular-nums text-muted">{prescription({ ...it, tempo: null, rpe: null }).filter((f) => f.label !== 'rest').map((f) => f.value).join(' · ')}</span>}
                                </span>
                                {it.notes && <span className="mt-0.5 block text-muted">{exText(it.notes)}</span>}
                              </li>
                            ))}
                          </ol>
                          {!s.race && s.kind !== 'mobility' && <div className="border-t border-line px-4 py-3 sm:px-5"><ProgramStretch names={s.items.map((x) => x.exercise_name)} title={s.title} /></div>}
                        </details>
                      </li>
                    ))}
                  </ul>
                </>
              )}
              <div className="mt-6 edge-light glow rounded-lg bg-ink p-5 text-ground">
                {made.race && <p>{tx('{n} weeks, from {a} until {b}.', { n: made.p.weeks.length, a: long(made.race.start), b: long(made.race.date) })}</p>}
                {!coach && !made.race && <><DateField label={tx('Start on')} value={start} min={isoDay(new Date())} onChange={setStart} dark /><FirstWeek start={start} slots={slots} days={made.days} className="mt-3" /></>}
                {no && <OwnRisk ok={risk} onChange={setRisk} coach={coach} />}
                <div className="flex flex-wrap gap-x-3">
                  <button type="button" onClick={() => save()} disabled={busy || (no && !risk)} className={`btn btn-volt ${coach && !made.race ? '' : 'mt-4'}`}><TextMorph>{busy ? tx('Saving…') : coach ? tx('Save and check the program') : tx('Start this program')}</TextMorph></button>
                  {!coach && !made.race && <SaveLater busy={busy} disabled={!!no && !risk} onSave={() => save(false)} />}
                </div>
                <p className="mt-3 text-sm text-ground/70">{!coach && old.length > 0 && `${tx('This replaces {a}.', { a: old.map((x) => exText(x.title)).join(' + ') })} `}{coach ? tx('You go to the program, where you can change every workout and assign it to a client.') : tx('Every workout is put on its own day in your calendar. You can move one to another day yourself.')}</p>
                {failed && <p role="alert" className="mt-2 text-sm text-volt">{failed}</p>}
              </div>
            </>
          )}
        </section>
      </Stepped>
      {info && <ExerciseInfo name={info} canSwap={false} preview onSwap={async () => null} onClose={() => setInfo('')} />}
    </>
  );
}

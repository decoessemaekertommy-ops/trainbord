'use client';
// Hyrox generator: weeks towards a race. A coach gets it as a program to check, change and assign; someone who trains on their own
// starts it straight away or keeps it for later.
import { healthFirst } from '@/lib/health-first';
import { TextMorph } from '@/components/motion';
import { HYROX_WEEKS, type HyroxBefore, type HyroxClass, hms, type HyroxGear, type HyroxPlan, type HyroxPlanInput, hyroxPlan, insteadHyrox } from '@trainbord/core/hyrox-plan';
import { parseRaceTime } from '@trainbord/core/running';
import { programStart } from '@trainbord/core/schedule';
import { prescription } from '@trainbord/core/workout';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { DateField } from '@/components/date-field';
import { ExerciseInfo } from '@/components/exercise-info';
import { GoalCheck, OwnRisk } from '@/components/goal-check';
import { ModeIcon } from '@/components/modes';
import { DayChips, FirstWeek } from '@/components/program-days';
import { ProgramStretch } from '@/components/program-stretch';
import { SaveLater } from '@/components/save-later';
import { type AthleteOption, isoDay, myAthletes } from '@/lib/data';
import { friendly } from '@/lib/errors';
import { knownGym } from '@/lib/gym';
import { hyroxTitle, saveHyroxPlan } from '@/lib/hyrox-plan';
import { useT } from '@/lib/i18n';
import { exName, exText } from '@/lib/i18n/exercises';
import { myAthleteId } from '@/lib/nutrition';
import { long, toRace, weekdayOf } from '@/lib/race-date';
import { useRole } from '@/lib/role';
import { clock, knownRunner } from '@/lib/running';
import { supabase, userId } from '@/lib/supabase';
import { type Ask, ForWhom, Stepped, dayNames, hold, sum, useFlow, keptAnswers } from './steps';

const LEVELS: [1 | 2 | 3, string, string][] = [[1, 'First Hyrox', 'You have never done one, or you are new to this kind of training.'], [2, 'Experienced', 'You have done one, or you have been running and lifting for a while.'], [3, 'Competitive', 'You train 4 times a week or more and want a fast time.']];
const CLASSES: [HyroxClass, string][] = [['women', 'Women Open'], ['men', 'Men Open'], ['women_pro', 'Women Pro'], ['men_pro', 'Men Pro'], ['women_duo', 'Women doubles'], ['men_duo', 'Men doubles'], ['mixed', 'Mixed doubles']];
const DID: [HyroxBefore['cls'], string][] = [...CLASSES, ['relay', 'Relay']];
/** A finish time as people type it: 1:35:20, 1:35 (hours) or 95 (minutes). */
function finish(v: string): number | null {
  const p = v.trim().split(/[:.]/).map((x) => x.trim());
  if (!p[0] || p.length > 3 || p.some((x) => !/^\d{1,3}$/.test(x)) || p.slice(1).some((x) => Number(x) > 59)) return null;
  const [a, b = 0, c = 0] = p.map(Number), s = p.length === 3 ? a * 3600 + b * 60 + c : p.length === 1 || a > 4 ? a * 60 + b : a * 3600 + b * 60;
  return s >= 40 * 60 && s <= 5 * 3600 ? s : null;
}
const GEAR: [HyroxGear, string][] = [['race', 'Hyrox gym'], ['gym', 'Regular gym'], ['home', 'At home with dumbbells'], ['none', 'No material']];
const PHASE = { base: 'Base', build: 'Build-up', special: 'Like the race', taper: 'Tapering', race: 'Race week' } as const;
const DAY = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const pill = 'min-h-11 rounded-full border border-line px-4 text-sm hover:border-muted aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface';

export function HyroxPlanBuilder() {
  const tx = useT(), role = useRole(), router = useRouter(), forWho = useSearchParams().get('who') ?? '', coach = role === 'coach';
  const [level, setLevel] = useState<1 | 2 | 3>(1);
  const [cls, setCls] = useState<HyroxClass>('women');
  const [weeks, setWeeks] = useState(12);
  const [raceOn, setRaceOn] = useState('');
  const [days, setDays] = useState<number[]>([1, 3, 6]);
  const [minutes, setMinutes] = useState(60);
  const [gear, setGear] = useState<HyroxGear>('gym');
  const [km, setKm] = useState('');
  const [five, setFive] = useState('');
  const [did, setDid] = useState<HyroxBefore['cls'] | ''>(''), [didIn, setDidIn] = useState(''), [aim, setAim] = useState('');
  const [clients, setClients] = useState<AthleteOption[]>([]);
  const [who, setWho] = useState('');
  const [plan, setPlan] = useState<{ o: HyroxPlanInput; p: HyroxPlan; race: { date: string; start: string } | null } | null>(null);
  const [week, setWeek] = useState(1);
  const [start, setStart] = useState(isoDay(new Date()));
  const [risk, setRisk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState('');
  const [info, setInfo] = useState('');
  const [old, setOld] = useState<{ id: string; title: string }[]>([]);   // a Hyrox program they started themselves: the new one takes its place

  async function fill(athlete: string) {
    const [g, r] = await Promise.all([knownGym(athlete), knownRunner(athlete)]);
    if (g.days.length >= 3) setDays(g.days.slice(0, 6));
    if (g.level) setLevel(g.level);
    if (g.minutes) setMinutes(Math.max(45, g.minutes));
    if (g.gear) setGear(g.gear.includes('gym') ? 'gym' : g.gear.includes('dumbbells') ? 'home' : 'none');
    if (g.sex === 'male') setCls('men'); else if (g.sex === 'female') setCls('women');
    setFive(r.race?.m === 5000 ? clock(Math.round(r.race.s)) : '');
  }
  useEffect(() => {
    if (!role) return;
    let live = true;
    const back = !!keptAnswers();   // the answers of before stay as they are
    (async () => {
      try {
        if (role === 'coach') { const l = await myAthletes(); if (!live) return; setClients(l); if (!back && l.some((c) => c.athlete === forWho)) { setWho(forWho); await fill(forWho); } }
        else {
          const [me, athlete] = await Promise.all([userId(), myAthleteId()]);
          const { data } = await supabase.from('plan_assignments').select('id, plans(title, goal)').eq('athlete_id', athlete).eq('status', 'active').eq('assigned_by', me);
          if (!live) return;
          setOld((data ?? []).filter((a) => (a.plans as { goal: string } | null)?.goal === 'hyrox').map((a) => ({ id: a.id, title: (a.plans as { title: string }).title })));
          if (!back) await fill(athlete);
        }
      } catch { /* the form also works empty */ }
    })();
    return () => { live = false; };
  }, [role]);
  const until = raceOn ? toRace(raceOn, 16) : null, n = until?.weeks ?? weeks;
  const say = (t: string, v?: Record<string, string | number>) => tx(t, v);
  const runKm = km.trim() ? Number(km.replace(',', '.')) : null, fiveK = five.trim() ? parseRaceTime(five, 5000) : null, before = did ? finish(didIn) : null, target = aim.trim() ? finish(aim) : null;
  const asks: Ask[] = [
    { title: 'Your goal', hint: 'Which race, and how fast?', said: sum(tx(CLASSES.find(([k]) => k === cls)![1]), target && tx('Under {t}', { t: hms(target) }).toLowerCase()), check: () => (aim.trim() && !target ? say('Fill in the time goal as hours:minutes, for example 1:30.') : null), body: <>
          <fieldset><legend className="mb-1.5 text-sm font-semibold">{tx('Division')}</legend>
            <div className="flex flex-wrap gap-1.5">{CLASSES.map(([k, l]) => <button key={k} type="button" aria-pressed={cls === k} onClick={() => setCls(k)} className={pill}>{tx(l)}</button>)}</div>
            <p className="mt-2 text-sm text-muted">{tx('This decides the weights of the stations.')}</p></fieldset>
          <label className="block"><span className="mb-1.5 block text-sm font-semibold">{tx('Time goal')} <span className="font-normal text-muted">{tx('(optional)')}</span></span>
            <span className="flex items-center gap-2"><span className="text-sm">{tx('Under')}</span><input value={aim} onChange={(e) => setAim(e.target.value)} placeholder="1:30" autoComplete="off" className="field w-28 tabular-nums" /></span></label>
    </> },
    { title: 'When', hint: 'How long, and on which days?', said: sum(until ? tx('{n} weeks, race on {b}', { n, b: long(raceOn) }) : tx('{n} weeks', { n }), dayNames(days, tx), `${minutes} min`),
      check: () => (days.length < 3 ? say('Choose at least three days: a Hyrox needs running, strength and stations.') : days.length > 6 ? say('Keep at least one day a week without training.')
        : until && until.weeks < 4 ? say(until.weeks < 1 ? 'Choose a race date at least a week from now.' : 'Only {n} full weeks are left until the race. This goal needs at least {m}.', { n: until.weeks, m: 4 }) : null), body: <>
          <label className="block"><span className="mb-1.5 block text-sm font-semibold">{tx('Race date')} <span className="font-normal text-muted">{tx('(optional)')}</span></span>
            <input type="date" value={raceOn} min={isoDay(new Date())} onChange={(e) => setRaceOn(e.target.value)} className="field max-w-[260px]" />
            <span className="mt-1.5 block text-xs text-muted">{until && until.weeks >= 4 ? tx('{n} weeks, from {a} until the race on {b}.', { n: until.weeks, a: long(until.start), b: long(raceOn) }) : tx('The program then ends exactly on that day, with a taper before it.')}</span></label>
          {!until && <fieldset><legend className="mb-1.5 text-sm font-semibold">{tx('Number of weeks')}</legend>
            <div className="grid max-w-md grid-cols-6 gap-1">{HYROX_WEEKS.map((n) => <button key={n} type="button" aria-pressed={weeks === n} aria-label={tx('{n} weeks', { n })} onClick={() => setWeeks(n)} className="min-h-11 min-w-0 rounded-md border border-line text-sm font-semibold hover:border-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface">{n}</button>)}</div></fieldset>}
          <fieldset><legend className="mb-1.5 text-sm font-semibold">{tx('Training days')}</legend><DayChips value={days} onChange={setDays} /></fieldset>
          <fieldset><legend className="mb-1.5 text-sm font-semibold">{tx('Time per workout')}</legend>
            <div className="grid max-w-md grid-cols-4 gap-1">{[45, 60, 75, 90].map((m) => <button key={m} type="button" aria-pressed={m === minutes} onClick={() => setMinutes(m)} className="min-h-11 min-w-0 rounded-md border border-line text-sm font-semibold hover:border-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface">{m} min</button>)}</div></fieldset>
    </> },
    { title: 'Where you are now', hint: 'The program starts there, so it is not too hard and not too easy.', said: sum(tx(LEVELS[level - 1][1]), !!before && tx('Hyrox in {t}', { t: hms(before) }), runKm != null && tx('longest {x}', { x: `${km} km` }), !!fiveK && `5 km: ${five}`),
      check: () => (did && !before ? say('Fill in the time of your earlier Hyrox as hours:minutes:seconds, for example 1:35:20.') : runKm != null && !(runKm > 0 && runKm <= 60) ? say('Fill in the longest run in kilometres, for example 5.')
        : five.trim() && !fiveK ? say('Fill in the time as minutes:seconds, for example 27:30.') : null), body: <>
          <fieldset><legend className="mb-1.5 text-sm font-semibold">{tx('Done a Hyrox before?')}</legend>
            <select value={did} onChange={(e) => { const v = e.target.value as HyroxBefore['cls'] | ''; setDid(v); if (v && level === 1) setLevel(2); if (v && v !== 'relay') setCls(v); }} aria-label={tx('Done a Hyrox before?')} className="field max-w-[260px]"><option value="">{tx('No, never')}</option>{DID.map(([k, l]) => <option key={k} value={k}>{tx(l)}</option>)}</select>
            {did && <label className="mt-3 block"><span className="mb-1.5 block text-sm">{tx('What was your time?')}</span><input value={didIn} onChange={(e) => setDidIn(e.target.value)} placeholder="1:35:20" autoComplete="off" className="field w-32 tabular-nums" /></label>}
            {did && <p className="mt-2 text-xs text-muted">{tx('Your paces, the simulations and your next time are worked out from it.')}</p>}</fieldset>
          <fieldset><legend className="mb-1.5 text-sm font-semibold">{tx('Level')}</legend>
            <div className="flex flex-wrap gap-1.5">{LEVELS.map(([k, l]) => <button key={k} type="button" aria-pressed={level === k} onClick={() => setLevel(k)} className={pill}>{tx(l)}</button>)}</div>
            <p className="mt-2 text-sm text-muted">{tx(LEVELS[level - 1][2])}</p></fieldset>
          <div className="flex flex-wrap gap-x-4 gap-y-5">
            <label className="block"><span className="mb-1.5 block text-sm font-semibold">{tx('Longest run now')} <span className="font-normal text-muted">{tx('(optional)')}</span></span>
              <span className="flex items-center gap-2"><input value={km} onChange={(e) => setKm(e.target.value)} inputMode="decimal" placeholder="5" className="field w-24" /><span className="text-sm">km</span></span></label>
            <label className="block"><span className="mb-1.5 block text-sm font-semibold">{tx('Time on 5 km')} <span className="font-normal text-muted">{tx('(optional)')}</span></span>
              <input value={five} onChange={(e) => setFive(e.target.value)} placeholder="27:30" autoComplete="off" className="field w-28 tabular-nums" /></label>
            <p className="w-full text-xs text-muted">{tx('With these you see whether the race is achievable, and you get your own paces.')}</p>
          </div>
    </> },
    { title: 'Where you train', hint: 'The last question.', said: tx(GEAR.find(([k]) => k === gear)![1]), check: () => null, body: <>
          <fieldset><legend className="mb-1.5 text-sm font-semibold">{tx('Material')}</legend>
            <div className="flex flex-wrap gap-1.5">{GEAR.map(([k, l]) => <button key={k} type="button" aria-pressed={gear === k} onClick={() => setGear(k)} className={pill}>{tx(l)}</button>)}</div>
            <p className="mt-2 text-sm text-muted">{tx('A Hyrox gym has a sled, a SkiErg and a rower. Without them you get a substitute.')}</p></fieldset>
    </> },
  ];
  const flow = useFlow(asks, [hold(who, setWho), hold(level, setLevel), hold(cls, setCls), hold(weeks, setWeeks), hold(raceOn, setRaceOn), hold(days, setDays), hold(minutes, setMinutes), hold(gear, setGear), hold(km, setKm), hold(five, setFive), hold(did, setDid), hold(didIn, setDidIn), hold(aim, setAim)]);
  async function pick(id: string) {
    setWho(id); flow.setError('');
    if (id) try { await fill(id); } catch (e) { flow.setError(friendly(e)); }
  }
  function show(o: HyroxPlanInput, race: { date: string; start: string } | null) {
    setPlan({ o, p: hyroxPlan(o), race }); setWeek(1); setRisk(false); setFailed('');
    flow.keep();
  }
  function make() {
    show({ level, weeks: n, days, minutes, gear, cls, runKm, fiveK, prev: did && before ? { cls: did, s: before } : null, target, raceDay: until ? weekdayOf(raceOn) : null }, until ? { date: raceOn, start: until.start } : null);
  }
  const no = plan?.p.check.level === 'no', fits = plan && no && !plan.race ? insteadHyrox(plan.o) : null;
  const slots = useMemo(() => plan?.p.weeks.flatMap((w) => w.sessions.map((s, i) => ({ id: `${w.week}-${i}`, week: w.week, day: s.day, position: i }))) ?? [], [plan]);
  async function save(now = true) {
    if (!plan || (no && !risk)) return;
    setBusy(true); setFailed('');
    try {
      if (!coach && now && !(await healthFirst())) return setBusy(false);
      const name = clients.find((c) => c.athlete === who)?.name.split(' ')[0] ?? '';
      const id = await saveHyroxPlan(plan.o, plan.p, hyroxTitle(plan.o, name), plan.race, !!no);
      if (coach) return router.push(`/app/programs/edit?id=${id}${plan.race ? `&start=${plan.race.start}` : ''}`);
      if (!now) return router.push(`/app/programs/view?id=${id}&saved=1`);
      const athlete = await myAthleteId();
      const { data, error } = await supabase.from('plan_assignments').insert({ plan_id: id, athlete_id: athlete, start_date: plan.race?.start ?? programStart(start, slots, plan.o.days), days: plan.o.days }).select('id').single();
      if (error || !data) { await supabase.from('plans').delete().eq('id', id); throw new Error(tx('The program could not be started. Check your connection and try again.')); }
      for (const a of old) await supabase.from('plan_assignments').update({ status: 'cancelled' }).eq('id', a.id);
      router.push(`/app/program?a=${data.id}`);
    } catch (e) { setFailed(friendly(e)); setBusy(false); }
  }

  const [one, ...later] = asks, client = clients.find((c) => c.athlete === who)?.name;
  const steps = [{ ...one, said: sum(client, one.said), body: <>{coach && clients.length > 0 && <ForWhom clients={clients} who={who} onPick={pick} note="Level, days, time and material are filled in from the profile." />}{one.body}</> }, ...later];

  if (!role) return <p className="text-muted">{tx('Loading…')}</p>;
  const shown = plan?.p.weeks.find((w) => w.week === week), top = plan ? Math.max(...plan.p.weeks.map((w) => w.minutes)) : 1;
  return (
    <>
      <title>{tx('Hyrox generator · Trainbord')}</title>
      <Link href={coach ? '/app/generator' : '/app/programs'} className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline">{coach ? tx('← Generator') : tx('← All programs')}</Link>
      <div className="mt-3 flex items-center gap-3"><ModeIcon k="hyroxplan" /><h1 className="text-[clamp(32px,4vw,44px)]">{tx('Hyrox generator')}</h1></div>
      <p className="mt-2 max-w-[60ch] text-muted">{tx('Weeks of running, strength and stations towards your race: 8 × 1 km with a station after every kilometre.')}</p>

      <Stepped flow={flow} steps={steps} make={make}>
        <section id="hyrox-plan" aria-label={tx('Program')} className="min-w-0 scroll-mt-20">
          {!plan ? <p className="rounded-lg border border-dashed border-line p-6 text-sm text-muted">{tx('Your program appears here. Nothing is saved until you say so.')}</p> : (
            <>
              <h2 className="text-3xl">{exText(hyroxTitle(plan.o))}</h2>
              <GoalCheck level={plan.p.check.level} title={tx({ no: 'Not achievable this way', tight: 'Just achievable', ok: 'Achievable', ample: 'Well achievable' }[plan.p.check.level])} coach={coach}
                instead={fits ? [{ label: tx('Make it {n} weeks', { n: fits }), go: () => { setWeeks(fits); show({ ...plan.o, weeks: fits }, null); } }] : []}
                reasons={plan.p.check.reasons.map((r) => tx(r.k, r.v))} small={tx('An estimate from averages: sleep, food and how regularly you train decide a lot.')} />
              {plan.p.time && (
                <div className="mt-4 rounded-lg border border-line bg-surface px-5 py-4">
                  <p className="flex flex-wrap justify-between gap-x-6 gap-y-1 font-semibold tabular-nums"><span>{tx('Before: {t}', { t: hms(plan.p.time.before) })}</span><span>{tx('Now realistic: about {t}', { t: hms(plan.p.time.can) })}</span></p>
                  <dl className="mt-3 grid grid-cols-3 gap-3 text-sm"><div><dt className="text-muted">{tx('Running')}</dt><dd className="font-semibold tabular-nums">{clock(plan.p.time.run)} /km</dd></div><div><dt className="text-muted">{tx('All stations')}</dt><dd className="font-semibold tabular-nums">± {Math.round(plan.p.time.work / 60)} min</dd></div><div><dt className="text-muted">{tx('Transitions')}</dt><dd className="font-semibold tabular-nums">± {Math.round(plan.p.time.walk / 60)} min</dd></div></dl>
                  <p className="mt-3 text-xs text-muted">{tx('To finish in {t}, divided the way the average athlete does. Do you know your own splits? Those are more exact.', { t: hms(plan.p.time.aim) })}</p>
                </div>
              )}
              {plan.p.warnings.map((w) => <p key={w.k} className="mt-3 rounded-md border border-volt/60 bg-raised px-4 py-3 text-sm">{tx(w.k, w.v)}</p>)}

              <h3 className="mt-6 text-lg font-semibold">{tx('Minutes per week')}</h3>
              <div role="group" aria-label={tx('Week')} className="mt-3 flex h-36 items-end gap-1">
                {plan.p.weeks.map((w) => (
                  <button key={w.week} type="button" aria-pressed={w.week === week} onClick={() => setWeek(w.week)} aria-label={tx('Week {a}: {b} min', { a: w.week, b: w.minutes })} className="group flex h-full min-w-0 flex-1 flex-col justify-end">
                    <span className={`block rounded-t-sm ${w.week === week ? 'bg-ink' : w.light ? 'bg-line group-hover:bg-muted' : w.phase === 'taper' || w.phase === 'race' ? 'bg-volt group-hover:bg-muted' : 'bg-muted/60 group-hover:bg-muted'}`} style={{ height: `${Math.max(6, (w.minutes / top) * 100)}%` }} />
                    <span className={`mt-1 block text-center text-xs tabular-nums ${w.week === week ? 'font-semibold' : 'text-muted'}`}>{w.week}</span>
                  </button>
                ))}
              </div>
              {shown && (
                <>
                  <p className="mt-4"><span className="font-semibold">{tx('Week {a}', { a: shown.week })} · {tx(PHASE[shown.phase])}</span> <span className="text-muted">· {tx('about {k} km', { k: shown.km })}{shown.light ? ` · ${tx('lighter week')}` : ''}</span></p>
                  <p className="mt-1 text-sm text-muted">{tx('Tap an exercise for the explanation and an easier and harder version.')}</p>
                  <ul className="mt-3 space-y-3">
                    {shown.sessions.map((s) => (
                      <li key={s.day} className="rounded-lg border border-line bg-surface">
                        <details open={s === shown.sessions[0]}>
                          <summary className="flex cursor-pointer list-none items-baseline gap-3 px-4 py-4 sm:px-5 [&::-webkit-details-marker]:hidden"><span className="w-8 shrink-0 text-sm text-muted">{tx(DAY[s.day - 1])}</span><span className="min-w-0 flex-1 font-semibold">{exText(s.title)}</span><span className="shrink-0 text-sm tabular-nums text-muted">± {s.minutes} min</span></summary>
                          <ol className="divide-y divide-line border-t border-line px-4 text-sm sm:px-5">
                            {s.items.map((it, i) => (
                              <li key={i} className="py-2.5">
                                <span className="flex items-baseline justify-between gap-3">
                                  {/^(Opwarming|Cooldown|Inlopen|Uitlopen|Lopen|Rustig|\d)/.test(it.exercise_name) ? <span className="min-w-0 font-medium">{exName(it.exercise_name)}</span>
                                    : <button type="button" onClick={() => setInfo(it.exercise_name)} className="min-w-0 text-left font-medium underline decoration-line underline-offset-4 hover:decoration-ink">{exName(it.exercise_name)}</button>}
                                  {!/\d/.test(it.exercise_name) && <span className="shrink-0 tabular-nums text-muted">{prescription(it).filter((f) => f.label !== 'rest').map((f) => f.value).join(' · ')}</span>}
                                </span>
                                {it.notes && <span className="mt-0.5 block text-muted">{exText(it.notes)}</span>}
                              </li>
                            ))}
                          </ol>
                          {s.kind !== 'race' && <div className="border-t border-line px-4 py-3 sm:px-5"><ProgramStretch names={s.items.map((x) => x.exercise_name)} title={s.title} /></div>}
                        </details>
                      </li>
                    ))}
                  </ul>
                </>
              )}
              <div className="mt-6 edge-light glow rounded-lg bg-ink p-5 text-ground">
                {plan.race && <p>{tx('{n} weeks, from {a} until the race on {b}.', { n: plan.p.weeks.length, a: long(plan.race.start), b: long(plan.race.date) })}</p>}
                {!coach && !plan.race && <><DateField label={tx('Start on')} value={start} min={isoDay(new Date())} onChange={setStart} dark /><FirstWeek start={start} slots={slots} days={plan.o.days} className="mt-3" /></>}
                {no && <OwnRisk ok={risk} onChange={setRisk} coach={coach} />}
                <div className="flex flex-wrap gap-x-3">
                  <button type="button" onClick={() => save()} disabled={busy || (no && !risk)} className={`btn btn-volt ${coach && !plan.race ? '' : 'mt-4'}`}><TextMorph>{busy ? tx('Saving…') : coach ? tx('Save and check the program') : tx('Start this program')}</TextMorph></button>
                  {!coach && !plan.race && <SaveLater busy={busy} disabled={!!no && !risk} onSave={() => save(false)} />}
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

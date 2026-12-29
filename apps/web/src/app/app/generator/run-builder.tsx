'use client';
// Running program: answer a few questions, see every week with its heart rates and paces, and save it. A coach gets it
// as a program to check, change and assign; someone who trains on their own starts it straight away.
import { healthFirst } from '@/lib/health-first';
import { TextMorph } from '@/components/motion';
import { type Ground, type RunGoal, type RunInput, type RunLevel, type RunPlan, EASY, GOAL_M, GROWTH, HARD, WEEKS, easyPace, instead, parseRaceTime, raceTime, runPlan } from '@trainbord/core/running';
import { programStart } from '@trainbord/core/schedule';
import { prescription } from '@trainbord/core/workout';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { DateField } from '@/components/date-field';
import { GoalCheck, OwnRisk } from '@/components/goal-check';
import { ModeIcon } from '@/components/modes';
import { SaveLater } from '@/components/save-later';
import { ProgramStretchPart } from '@/components/program-stretch';
import { DayChips, FirstWeek } from '@/components/program-days';
import { type AthleteOption, isoDay, myAthletes } from '@/lib/data';
import { friendly } from '@/lib/errors';
import { dateLocale, useT } from '@/lib/i18n';
import { exName, exText } from '@/lib/i18n/exercises';
import { myAthleteId } from '@/lib/nutrition';
import { useRole } from '@/lib/role';
import { type Known, ZONE_NAME, clock, knownRunner, planTitle, saveRunPlan } from '@/lib/running';
import { Answers, type Step, StepForm, useSteps, keepAnswers, keptAnswers } from './steps';
import { long, toRace, weekdayOf } from '@/lib/race-date';
import { supabase, userId } from '@/lib/supabase';

const GOALS: [RunGoal, string, string][] = [
  ['start', 'Start to run', 'You cannot run for half an hour yet.'], ['5k', '5 km', ''], ['10k', '10 km', ''], ['half', 'Half marathon', ''], ['marathon', 'Marathon', ''], ['base', 'Build endurance', 'No race, just fitter.'],
];
const LEVELS: [RunLevel, string][] = [[1, 'Recreational'], [2, 'Experienced'], [3, 'Competitive']];
const SPEED = [['slower', 'Slower (14 weeks)'], ['normal', 'Normal (10 weeks)'], ['faster', 'Faster (7 weeks)']] as const;
const RACES: [string, string][] = [['', 'No recent result'], ['3000', '3 km'], ['5000', '5 km'], ['10000', '10 km'], ['21097', 'Half marathon'], ['cooper', 'Cooper test (12 min)']];
const AIM: Partial<Record<RunGoal, string>> = { '5k': '25:00', '10k': '50:00', half: '1:45', marathon: '3:30' };   // an example of a time goal
const DAY = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const pill = 'min-h-11 rounded-full border border-line px-4 text-sm hover:border-muted aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface';

type Form = { goal: RunGoal; level: RunLevel; weeks: number; raceOn: string; aim: string; speed: 'slower' | 'normal' | 'faster'; days: number[]; unit: 'km' | 'min'; mins: string; far: string; ground: Ground; easyAt: string; rest: string; max: string; guess: boolean; race: string; time: string; who: string };

export function RunBuilder() {
  const tx = useT();
  const role = useRole();
  const router = useRouter();
  const forWho = useSearchParams().get('who') ?? '';   // straight from the intake: this client is already chosen
  const coach = role === 'coach';
  const [goal, setGoal] = useState<RunGoal>('10k');
  const [level, setLevel] = useState<RunLevel>(1);
  const [weeks, setWeeks] = useState(12);
  const [raceOn, setRaceOn] = useState('');   // date of the race: it decides the number of weeks and the start
  const [aim, setAim] = useState('');         // the time to run the race in, as typed
  const [speed, setSpeed] = useState<'slower' | 'normal' | 'faster'>('normal');
  const [days, setDays] = useState<number[]>([2, 4, 7]);
  const [unit, setUnit] = useState<'km' | 'min'>('km');   // how they say what they run now, and how the easy runs are written
  const [mins, setMins] = useState('15');                 // kilometres or minutes a week
  const [far, setFar] = useState('');                     // the longest run now, in the same unit
  const [ground, setGround] = useState<Ground>('flat');
  const [easyAt, setEasyAt] = useState(clock(EASY));      // easy pace per km, asked when there is no recent result
  const [rest, setRest] = useState('');
  const [max, setMax] = useState('');
  const [guess, setGuess] = useState(false);   // the maximum is an estimate from the age
  const [race, setRace] = useState('');
  const [time, setTime] = useState('');
  const [clients, setClients] = useState<AthleteOption[]>([]);
  const [who, setWho] = useState('');
  const [plan, setPlan] = useState<{ o: RunInput; p: RunPlan; race: { date: string; start: string } | null; form: Form } | null>(null);
  const [week, setWeek] = useState(1);
  const [start, setStart] = useState(isoDay(new Date()));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(''), [jumped, setJumped] = useState(false);
  const [failed, setFailed] = useState('');
  const [risk, setRisk] = useState(false);   // the goal is not achievable and they want to try anyway
  const [old, setOld] = useState<{ id: string; title: string }[]>([]);   // running programs they started themselves: the new one takes their place

  // the answers as they were when the program was made: leaving a step without updating brings them back
  const form: Form = { goal, level, weeks, raceOn, aim, speed, days, unit, mins, far, ground, easyAt, rest, max, guess, race, time, who };
  function put(f: Form) { setGoal(f.goal); setLevel(f.level); setWeeks(f.weeks); setRaceOn(f.raceOn); setAim(f.aim); setSpeed(f.speed); setDays(f.days); setUnit(f.unit); setMins(f.mins); setFar(f.far); setGround(f.ground); setEasyAt(f.easyAt); setRest(f.rest); setMax(f.max); setGuess(f.guess); setRace(f.race); setTime(f.time); setWho(f.who); }

  function fill(k: Known) {
    if (k.days.length >= 2) setDays(k.days.slice(0, 6));
    if (k.level) setLevel(k.level);
    setRest(k.hrRest ? String(k.hrRest) : ''); setMax(k.hrMax ? String(k.hrMax) : ''); setGuess(!!k.hrMax);
    if (!k.race) { setRace(''); setTime(''); return; }
    if (k.race.s === 720 && ![5000, 10000].includes(k.race.m)) { setRace('cooper'); setTime(String(k.race.m)); }
    else { setRace(String(k.race.m)); setTime(clock(Math.round(k.race.s))); }
  }
  useEffect(() => {
    if (!role) return;
    let live = true;
    const back = !!keptAnswers();   // the answers of before stay as they are
    (async () => {
      try {
        if (role === 'coach') { const l = await myAthletes(); if (!live) return; setClients(l); if (!back && l.some((c) => c.athlete === forWho)) await pick(forWho); }
        else {
          const [me, athlete] = await Promise.all([userId(), myAthleteId()]);
          const [k, m] = await Promise.all([knownRunner(athlete), supabase.from('plan_assignments').select('id, plans(title, goal)').eq('athlete_id', athlete).eq('status', 'active').eq('assigned_by', me)]);
          if (!live) return;
          setOld((m.data ?? []).filter((a) => (a.plans as { goal: string } | null)?.goal === 'running').map((a) => ({ id: a.id, title: (a.plans as { title: string }).title })));
          if (!back) fill(k);
        }
      } catch { /* the form also works empty */ }
    })();
    return () => { live = false; };
  }, [role]);
  async function pick(id: string) {
    setWho(id); setError('');
    if (!id) return;
    try { fill(await knownRunner(id)); } catch (e) { setError(friendly(e)); }
  }

  // the pace that turns kilometres into minutes: from the recent result, else as filled in
  const resultOf = (): RunInput['race'] => { if (!race) return null; if (race === 'cooper') { const d = Number(time.replace(/[.\s]/g, '')); return d >= 800 && d <= 4500 ? { m: d, s: 720 } : null; } const s = parseRaceTime(time, Number(race)); return s ? { m: Number(race), s } : null; };
  const typed = /^(\d{1,2})[:.](\d{2})$/.exec(easyAt.trim()), easyS = typed && Number(typed[2]) < 60 ? Number(typed[1]) * 60 + Number(typed[2]) : 0, easyOk = easyS >= 180 && easyS <= 720;
  const known = resultOf(), pacing = easyPace({ race: known, easy: easyOk ? easyS : null });
  const amount = Number(mins.replace(',', '.'));
  function swap(u: 'km' | 'min') {
    if (u === unit) return;
    const f = Number(far.replace(',', '.')); if (far && f > 0) setFar(u === 'km' ? String(Math.round((f * 120) / pacing) / 2).replace('.', ',') : String(Math.round((f * pacing) / 60)));
    setUnit(u); if (amount > 0) setMins(String(u === 'km' ? Math.round((amount * 60) / pacing) : Math.round((amount * pacing) / 300) * 5));
  }
  const begin = goal === 'start', dated = !begin && goal !== 'base';
  const aimS = dated && aim.trim() ? parseRaceTime(aim, GOAL_M[goal]!) : null;
  const until = dated && raceOn ? toRace(raceOn, WEEKS[goal][1]) : null;
  const minutesNow = unit === 'km' ? (amount * pacing) / 60 : amount, restHr = rest ? Number(rest) : null, maxHr = max && (rest || !guess) ? Number(max) : null;   // a maximum that is only our estimate does not oblige anybody
  const longestNow = far.trim() ? Number(far.replace(',', '.')) : null;
  /** What is not right yet in a step; null when it is fine. */
  function problem(k: 'goal' | 'when' | 'now' | 'how'): string | null {
    const [lo] = WEEKS[goal];
    if (k === 'goal') return dated && aim.trim() && !aimS ? tx('Fill in the time goal as hours:minutes or minutes:seconds, for example {a}.', { a: AIM[goal]! }) : null;
    if (k === 'when') {
      if (days.length < 2) return tx('Choose at least two days.');
      if (days.length > 6) return tx('Keep at least one day a week without running.');
      if (until && until.weeks < lo) return tx(until.weeks < 1 ? 'Choose a race date at least a week from now.' : 'Only {n} full weeks are left until the race. This goal needs at least {m}.', { n: until.weeks, m: lo });
      return null;
    }
    if (begin) return null;
    if (k === 'now') {
      if (race && !known) return race === 'cooper' ? tx('Fill in the metres of the Cooper test, for example 2400.') : tx('Fill in the time as minutes:seconds, for example 27:30.');
      if (!(minutesNow >= 30 && minutesNow <= 1200)) return tx(minutesNow < 30 ? 'Less than 30 minutes a week? Then choose Start to run.' : unit === 'km' ? 'Fill in how many kilometres a week you run now.' : 'Fill in how many minutes a week you run now.');
      if (unit === 'km' && !race && !easyOk) return tx('Fill in your easy pace as minutes:seconds per km, for example 6:30.');
      if (longestNow != null && !(longestNow > 0 && longestNow <= amount)) return tx('Your longest run is part of what you run in a week, so it cannot be longer than that.');
      return null;
    }
    if ((restHr == null) !== (maxHr == null)) return tx('For heart rate zones we need both: resting and maximum heart rate. Or leave both empty.');
    if (restHr != null && maxHr != null && !(restHr >= 30 && restHr <= 110 && maxHr >= 120 && maxHr <= 230 && maxHr - restHr >= 40)) return tx('Check the heart rates: resting is usually 40 to 80, maximum 150 to 210.');
    return null;
  }
  const keys = (begin ? ['goal', 'when'] : ['goal', 'when', 'now', 'how']) as ('goal' | 'when' | 'now' | 'how')[];
  const { at, done, changing, go, reach, wantsPlan } = useSteps(keys.length, !!plan);
  const [again, setAgain] = useState<'look' | 'make' | 'no'>('look'), now = JSON.stringify(form);
  useEffect(() => {   // once: put back the answers of before
    const old = keptAnswers<Form>();
    const t = setTimeout(() => { if (!old?.goal) return setAgain('no'); put(old); reach(); setAgain(wantsPlan ? 'make' : 'no'); }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the generator opens
  }, []);
  useEffect(() => { if (again === 'no') keepAnswers(JSON.parse(now)); }, [again, now]);
  useEffect(() => {
    if (again !== 'make') return;
    const t = setTimeout(() => { setAgain('no'); next(true); }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, with the answers that were just put back
  }, [again]);
  // the phone's own back button changes the step too: an error belongs to the step it was made on
  const [errorAt, setErrorAt] = useState(at);
  if (errorAt !== at) { setErrorAt(at); if (error && !jumped) setError(''); setJumped(false); }
  if (done && plan && JSON.stringify(form) !== JSON.stringify(plan.form)) put(plan.form);
  /** `all`: straight to the program, with every answer already there. */
  function next(all = false) {
    setFailed('');
    const wrong = problem(keys[at]); setError(wrong ?? ''); if (wrong) return;
    if (!all && !changing && at < keys.length - 1) return go(at + 1);
    // everything has to fit together, also after changing one step
    const other = keys.findIndex((k) => problem(k)); if (other >= 0) { setError(problem(keys[other])!); setJumped(other !== at); return go(other, changing); }
    const [lo, hi] = WEEKS[goal], one = longestNow;
    show({ goal, level, weeks: until?.weeks ?? Math.min(hi, Math.max(lo, weeks)), raceDay: until ? weekdayOf(raceOn) : null, days, minutes: begin ? 0 : minutesNow, speed, hrRest: restHr, hrMax: maxHr, race: begin ? null : known, target: aimS, ground, longest: !begin && one ? Math.round(unit === 'km' ? one * 1000 : (one * 60000) / pacing) : null, unit, easy: unit === 'km' && !known ? easyS : null }, until ? { date: raceOn, start: until.start } : null);
  }
  function show(o: RunInput, on: { date: string; start: string } | null, now: Partial<Form> = {}) {
    setPlan({ o, p: runPlan(o), race: on, form: { ...form, ...now } }); setWeek(1); setRisk(false); setFailed('');
    if (!done && !wantsPlan) go('plan');
  }

  // not achievable: what does work, one tap away. The form follows, so it keeps showing what the program was made with.
  const other = useMemo(() => (plan?.p.check?.level === 'no' ? instead(plan.o, !!plan.race) : null), [plan]);
  const ways: { label: string; go: () => void }[] = [];
  if (plan && other) {
    const { o, p, race: on } = plan, can = p.target?.verdict === 'hard' ? p.target.can : null;
    if (other.weeks) ways.push({ label: tx('Make it {n} weeks', { n: other.weeks }), go: () => { setWeeks(other.weeks!); show({ ...o, weeks: other.weeks! }, on, { weeks: other.weeks! }); } });
    if (can && p.check!.distance !== 'no') { const to = can >= 3600 ? 60 : 10, s = Math.ceil(can / to) * to; ways.push({ label: tx('Aim for {t}', { t: raceTime(s) }), go: () => { setAim(raceTime(s)); show({ ...o, target: s }, on, { aim: raceTime(s) }); } }); }
    if (other.goal && p.check!.distance === 'no') ways.push({ label: tx('First {goal}', { goal: tx(GOALS.find(([k]) => k === other.goal)![1]) }), go: () => { setGoal(other.goal!); setAim(''); setWeeks(o.weeks); show({ ...o, goal: other.goal!, target: null }, on, { goal: other.goal!, aim: '', weeks: o.weeks }); } });
  }
  const slots = useMemo(() => plan?.p.weeks.flatMap((w) => w.sessions.map((s, i) => ({ id: `${w.week}-${i}`, week: w.week, day: s.day, position: i }))) ?? [], [plan]);
  async function save(now = true) {
    const no = plan?.p.check?.level === 'no';
    if (!plan || (no && !risk)) return;
    setBusy(true); setFailed('');
    try {
      if (!coach && now && !(await healthFirst())) return setBusy(false);
      const name = clients.find((c) => c.athlete === who)?.name.split(' ')[0] ?? '';
      const id = await saveRunPlan(plan.o, plan.p, planTitle(plan.o, plan.p, name), plan.race, no);
      if (coach) return router.push(`/app/programs/edit?id=${id}${plan.race ? `&start=${plan.race.start}` : ''}`);
      if (!now) return router.push(`/app/programs/view?id=${id}&saved=1`);
      const athlete = await myAthleteId();
      const used = plan.race ? plan.o.days : [...new Set(slots.map((s) => s.day))].sort((a, b) => a - b);   // the race itself keeps its own date
      const { data, error } = await supabase.from('plan_assignments').insert({ plan_id: id, athlete_id: athlete, start_date: plan.race?.start ?? programStart(start, slots, used), days: used }).select('id').single();
      if (error || !data) { await supabase.from('plans').delete().eq('id', id); throw new Error(tx('The program could not be started. Check your connection and try again.')); }
      for (const a of old) await supabase.from('plan_assignments').update({ status: 'cancelled' }).eq('id', a.id);
      router.push(`/app/program?a=${data.id}`);
    } catch (e) { setFailed(friendly(e)); setBusy(false); }
  }

  if (!role) return <p className="text-muted">{tx('Loading…')}</p>;
  const [lo, hi, usual] = WEEKS[goal];
  const inKm = plan?.o.unit === 'km' && plan.o.goal !== 'start', size = (w: RunPlan['weeks'][number]) => (inKm ? w.km : w.minutes), dec = (n: number) => n.toLocaleString(dateLocale());
  const top = plan ? Math.max(...plan.p.weeks.map(size)) : 1, shown = plan?.p.weeks.find((w) => w.week === week);
  const taper = plan?.p.weeks.find((w) => w.phase === 'taper' || w.phase === 'race');
  const hr = plan?.p.zones.some((z) => z.hr), pace = plan?.p.zones.some((z) => z.pace);

  const goalName = tx(GOALS.find(([k]) => k === goal)![1]), n = Math.min(hi, Math.max(lo, weeks));
  const dayNames = days.map((d) => tx(DAY[d - 1])).join(', ');
  const all: Record<(typeof keys)[number], Step> = {
    goal: { title: 'Your goal', hint: 'What do you want to work towards?', said: [clients.find((c) => c.athlete === who)?.name, goalName, aimS && tx('Under {t}', { t: raceTime(aimS) }).toLowerCase()].filter(Boolean).join(' · '), body: <>
          {coach && clients.length > 0 && (
            <label className="block"><span className="mb-1.5 block text-sm font-semibold">{tx('For whom')} <span className="font-normal text-muted">{tx('(optional)')}</span></span>
              <select value={who} onChange={(e) => pick(e.target.value)} className="field"><option value="">{tx('Nobody in particular')}</option>{clients.map((c) => <option key={c.athlete} value={c.athlete}>{c.name}</option>)}</select>
              <span className="mt-1.5 block text-xs text-muted">{tx('Days, heart rate and running tests are filled in from the profile.')}</span>
            </label>
          )}
          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold">{tx('Goal')}</legend>
            <div className="flex flex-wrap gap-1.5">{GOALS.map(([k, l]) => <button key={k} type="button" aria-pressed={goal === k} onClick={() => { setGoal(k); setWeeks(WEEKS[k][2]); if (k !== goal) setAim(''); }} className={pill}>{tx(l)}</button>)}</div>
            {GOALS.find(([k]) => k === goal)?.[2] && <p className="mt-2 text-sm text-muted">{tx(GOALS.find(([k]) => k === goal)![2])}</p>}
          </fieldset>
            {dated && (
              <label className="block"><span className="mb-1.5 block text-sm font-semibold">{tx('Time goal')} <span className="font-normal text-muted">{tx('(optional)')}</span></span>
                <span className="flex items-center gap-2"><span className="text-sm">{tx('Under')}</span><input value={aim} onChange={(e) => setAim(e.target.value)} placeholder={AIM[goal]} autoComplete="off" className="field w-32 tabular-nums" /></span>
                <span className="mt-1.5 block text-xs text-muted" aria-live="polite">{aimS ? tx('{t}, that is {p} per km.', { t: raceTime(aimS), p: clock(Math.floor(aimS / (GOAL_M[goal]! / 1000))) }) : tx('Leave it empty if finishing is the goal. With a time you also train at the pace of the race.')}</span>
              </label>
            )}
    </> },
    when: { title: 'When', hint: 'How long, and on which days?', said: [begin ? tx(SPEED.find(([k]) => k === speed)![1]) : until ? tx('{n} weeks, race on {b}', { n: until.weeks, b: long(raceOn) }) : tx('{n} weeks', { n }), dayNames].join(' · '), body: <>
          {begin ? (
            <fieldset>
              <legend className="mb-1.5 text-sm font-semibold">{tx('How fast to build up')}</legend>
              <div className="flex flex-wrap gap-1.5">{SPEED.map(([k, l]) => <button key={k} type="button" aria-pressed={speed === k} onClick={() => setSpeed(k)} className={pill}>{tx(l)}</button>)}</div>
              <p className="mt-2 text-sm text-muted">{tx('Faster only suits someone who ran not long ago.')}</p>
            </fieldset>
          ) : (<>
            {dated && (
              <label className="block"><span className="mb-1.5 block text-sm font-semibold">{tx('Race date')} <span className="font-normal text-muted">{tx('(optional)')}</span></span>
                <input type="date" value={raceOn} min={isoDay(new Date())} onChange={(e) => setRaceOn(e.target.value)} className="field max-w-[260px]" />
                <span className="mt-1.5 block text-xs text-muted">{until && until.weeks >= lo ? tx('{n} weeks, from {a} until the race on {b}.', { n: until.weeks, a: long(until.start), b: long(raceOn) }) : tx('The program then ends exactly on that day, with a taper before it.')}</span>
              </label>
            )}
            {!until && <label className="block"><span className="mb-1.5 block text-sm font-semibold">{tx('Number of weeks')}</span>
              <select value={weeks} onChange={(e) => setWeeks(Number(e.target.value))} className="field max-w-[260px]">{Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).map((n) => <option key={n} value={n}>{tx('{n} weeks', { n })}{n === usual ? ` · ${tx('usual')}` : ''}</option>)}</select>
            </label>}
          </>)}
          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold">{tx('Running days')}</legend>
            <DayChips value={days} onChange={setDays} />
            {begin && days.length > 3 && <p className="mt-2 text-sm text-muted">{tx('This program has three runs a week. We take the days with the most rest in between.')}</p>}
          </fieldset>
    </> },
    now: { title: 'Where you are now', hint: 'The program starts there, so it is not too hard and not too easy.', said: [tx(LEVELS.find(([k]) => k === level)![1]), `${mins} ${tx(unit === 'km' ? 'km a week' : 'minutes a week')}`, longestNow != null && tx('longest {x}', { x: `${far} ${unit}` }), known && race !== 'cooper' && `${tx(RACES.find(([v]) => v === race)![1])}: ${time}`].filter(Boolean).join(' · '), body: <>
              <fieldset>
                <legend className="mb-1.5 text-sm font-semibold">{tx('Level')}</legend>
                <div className="flex flex-wrap gap-1.5">{LEVELS.map(([k, l]) => <button key={k} type="button" aria-pressed={level === k} onClick={() => setLevel(k)} className={pill}>{tx(l)}</button>)}</div>
                <p className="mt-2 text-sm text-muted">{tx('Builds up by at most {p}% a week. Every fourth week is lighter.', { p: Math.round(GROWTH[level] * 100) })} {tx(level === 1 ? 'About {a}% easy and {b}% intensive, counted in runs.' : 'About {a}% easy and {b}% intensive, counted in minutes.', { a: 100 - HARD[level - 1] * 100, b: HARD[level - 1] * 100 })}</p>
              </fieldset>
              <fieldset>
                <legend className="mb-1.5 text-sm font-semibold">{tx('Recent result')} <span className="font-normal text-muted">{tx('(optional)')}</span></legend>
                <div className="grid grid-cols-2 gap-3">
                  <select aria-label={tx('Distance')} value={race} onChange={(e) => { setRace(e.target.value); setTime(''); }} className={`field ${race ? '' : 'col-span-2'}`}>{RACES.map(([v, l]) => <option key={v} value={v}>{tx(l)}</option>)}</select>
                  {race && <input aria-label={race === 'cooper' ? tx('Metres') : tx('Time')} value={time} onChange={(e) => setTime(e.target.value)} inputMode={race === 'cooper' ? 'numeric' : 'text'} placeholder={race === 'cooper' ? '2400 m' : race === '21097' ? '1:55' : '27:30'} className="field" />}
                </div>
                <p className="mt-1.5 text-xs text-muted">{dated && aim.trim() && !race ? tx('Fill this in too: then you see whether the time goal is realistic.') : tx('With a result you also get your own paces per kilometre.')}</p>
              </fieldset>
              <fieldset>
                <legend className="mb-1.5 text-sm font-semibold">{tx('How much running now')} <span className="font-normal text-muted">{tx('a week')}</span></legend>
                <div className="flex flex-wrap items-center gap-2">
                  <input type="text" inputMode="decimal" aria-label={unit === 'km' ? tx('kilometres a week') : tx('minutes a week')} value={mins} onChange={(e) => setMins(e.target.value)} maxLength={5} className="field w-24 tabular-nums" />
                  <div role="group" aria-label={tx('Kilometres or minutes')} className="inline-flex rounded-md border border-line p-1">
                    {([['km', 'Kilometres'], ['min', 'Minutes']] as const).map(([k, l]) => <button key={k} type="button" aria-pressed={unit === k} onClick={() => swap(k)} className="min-h-9 rounded px-3 text-sm text-muted aria-pressed:bg-ink aria-pressed:font-semibold aria-pressed:text-surface">{tx(l)}</button>)}
                  </div>
                </div>
                {unit === 'km' && (known ? <p className="mt-2 text-sm text-muted">{tx('At your easy pace of about {p} per km, from your recent result.', { p: clock(Math.round(pacing)) })}</p> : (
                  <label className="mt-3 flex flex-wrap items-center gap-2 text-sm"><span>{tx('Easy pace')}</span><input value={easyAt} onChange={(e) => setEasyAt(e.target.value)} inputMode="text" autoComplete="off" className="field min-h-10 w-20 tabular-nums" /><span>{tx('per km')}</span></label>
                ))}
                <p className="mt-1.5 text-xs text-muted">{tx('The average of the last four weeks. The program starts there.')}{amount > 0 ? ` ${unit === 'km' ? tx('That is about {n} minutes.', { n: Math.round((amount * pacing) / 60) }) : tx('That is about {n} km.', { n: Math.round((amount * 60) / pacing) })}` : ''}</p>
              </fieldset>
              <label className="block"><span className="mb-1.5 block text-sm font-semibold">{tx('Longest run now')} <span className="font-normal text-muted">{tx('(optional)')}</span></span>
                <span className="flex items-center gap-2"><input type="text" inputMode="decimal" value={far} onChange={(e) => setFar(e.target.value)} maxLength={5} className="field w-24 tabular-nums" /><span className="text-sm">{unit === 'km' ? 'km' : 'min'}</span></span>
                <span className="mt-1.5 block text-xs text-muted">{tx('The long run starts there and grows from it. Empty: it is worked out from your week.')}</span>
              </label>
    </> },
    how: { title: 'Where you run', hint: 'The last questions. Heart rate is only needed if you train with a watch.', said: [tx(ground === 'flat' ? 'Flat' : 'Hilly'), restHr != null && maxHr != null ? tx('heart rate {a}–{b}', { a: restHr, b: maxHr }) : tx('without heart rate')].join(' · '), body: <>
              <fieldset>
                <legend className="mb-1.5 text-sm font-semibold">{tx('Terrain')}</legend>
                <div className="flex flex-wrap gap-1.5">{([['flat', 'Flat'], ['hilly', 'Hilly']] as const).map(([k, l]) => <button key={k} type="button" aria-pressed={ground === k} onClick={() => setGround(k)} className={pill}>{tx(l)}</button>)}</div>
                <p className="mt-2 text-sm text-muted">{ground === 'flat' ? tx('No hill training: you do fartlek instead.') : tx('With hill training, and long runs on a hilly course.')}</p>
              </fieldset>
              <fieldset>
                <legend className="mb-1.5 text-sm font-semibold">{tx('Heart rate')} <span className="font-normal text-muted">{tx('(optional)')}</span></legend>
                <div className="grid grid-cols-2 gap-3">
                  <label><span className="mb-1 block text-xs text-muted">{tx('At rest')}</span><input type="number" inputMode="numeric" value={rest} onChange={(e) => setRest(e.target.value)} placeholder="60" className="field" /></label>
                  <label><span className="mb-1 block text-xs text-muted">{tx('Maximum')}</span><input type="number" inputMode="numeric" value={max} onChange={(e) => { setMax(e.target.value); setGuess(false); }} placeholder="185" className="field" /></label>
                </div>
                <p className="mt-1.5 text-xs text-muted">{guess && max ? tx('The maximum is estimated from the age and can be off by a lot. A measured one is better.') : tx('Measure the resting heart rate lying down, right after waking up.')}</p>
              </fieldset>
    </> },
  };
  const steps = keys.map((k) => all[k]);

  return (
    <>
      <title>{tx('Running generator · Trainbord')}</title>
      <Link href={coach ? '/app/generator' : '/app/programs'} className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline">{coach ? tx('← Generator') : tx('← All programs')}</Link>
      <div className="mt-3 flex items-center gap-3"><ModeIcon k="run" /><h1 className="text-[clamp(32px,4vw,44px)]">{tx('Running generator')}</h1></div>
      <p className="mt-2 max-w-[60ch] text-muted">{coach ? tx('Fill this in with your client. You get every week written out, and you can still change everything before you assign it.') : tx('Answer a few questions and get every week written out, on your own days.')}</p>

      {!done && <StepForm steps={steps} at={at} changing={changing} error={error} onNext={next} onBack={() => { setError(''); go(at - 1); }} onLeave={() => { setError(''); go('plan'); }} />}
      {done && <div className="mt-6 grid items-start gap-8 lg:grid-cols-[340px_minmax(0,1fr)]">
        <div className="lg:sticky lg:top-6"><Answers steps={steps} onChange={(i) => { setError(''); go(i, true); }} /></div>

        <section id="run-plan" aria-label={tx('Program')} className="min-w-0 scroll-mt-20">
          {!plan ? <p className="rounded-lg border border-dashed border-line p-6 text-sm text-muted">{tx('Your program appears here. Nothing is saved until you say so.')}</p> : (
            <>
              <h2 className="text-3xl">{exText(planTitle(plan.o, plan.p))}</h2>
              {plan.p.check && <Achievable p={plan.p} o={plan.o} ways={ways} coach={coach} />}
              {plan.p.warnings.map((w) => <p key={w.k} className="mt-3 rounded-md border border-volt/60 bg-raised px-4 py-3 text-sm">{tx(w.k, w.v)}</p>)}

              <h3 className="mt-6 text-lg font-semibold">{inKm ? tx('Kilometres per week') : tx('Minutes per week')}</h3>
              <div role="group" aria-label={tx('Week')} className="mt-3 flex h-36 items-end gap-1">
                {plan.p.weeks.map((w) => (
                  <button key={w.week} type="button" aria-pressed={w.week === week} onClick={() => setWeek(w.week)} aria-label={inKm ? tx('Week {a}: {b} km', { a: w.week, b: w.km }) : tx('Week {a}: {b} min', { a: w.week, b: w.minutes })} className="group flex h-full min-w-0 flex-1 flex-col justify-end">
                    <span className={`block rounded-t-sm ${w.week === week ? 'bg-ink' : w.phase === 'light' ? 'bg-line group-hover:bg-muted' : w.phase !== 'build' ? 'bg-volt group-hover:bg-muted' : 'bg-muted/60 group-hover:bg-muted'}`} style={{ height: `${Math.max(6, (size(w) / top) * 100)}%` }} />
                    <span className={`mt-1 block text-center text-xs tabular-nums ${w.week === week ? 'font-semibold' : 'text-muted'}`}>{w.week}</span>
                  </button>
                ))}
              </div>
              {taper && <p className="mt-3 flex gap-2 text-sm text-muted"><span className="mt-1 size-3 shrink-0 rounded-sm bg-volt" aria-hidden="true" />{taper.week === plan.p.weeks.length
                ? tx('Tapering in the last week: you run less, so you start the race rested.') : tx('Tapering from week {a}: you run less, so you start the race rested.', { a: taper.week })}</p>}
              {plan.p.split && (
                <div className="mt-4 rounded-lg border border-line bg-surface px-4 py-4">
                  <p className="flex justify-between gap-3 font-semibold tabular-nums"><span>{tx('Easy {n}%', { n: plan.p.split.easy })}</span><span>{tx('Intensive {n}%', { n: plan.p.split.hard })}</span></p>
                  <div className="mt-2 flex h-2.5 gap-0.5" aria-hidden="true"><span className="rounded-l-sm bg-muted/60" style={{ width: `${plan.p.split.easy}%` }} /><span className="flex-1 rounded-r-sm bg-volt" /></div>
                  <p className="mt-2 text-sm text-muted">{plan.p.split.by === 'runs' ? tx('Counted in runs, over the whole program.') : tx('Counted in minutes, over the whole program.')} {tx('In a normal week about {n} minutes are really hard.', { n: plan.p.split.weekly })}</p>
                </div>
              )}
              {shown && (
                <>
                  <p className="mt-4"><span className="font-semibold">{tx('Week {a}', { a: shown.week })}</span> <span className="text-muted">· {inKm ? tx('about {k} km', { k: shown.km }) : `${shown.minutes} min`} ({inKm ? `${shown.minutes} min` : tx('about {k} km', { k: shown.km })}){shown.phase === 'race' ? ` + ${tx('race')}` : ''}{shown.phase === 'light' ? ` · ${tx('lighter week')}` : shown.phase === 'taper' ? ` · ${tx('tapering')}` : shown.phase === 'race' ? ` · ${tx('tapering')}` : ''}{shown.hard ? ` · ${tx('{n} min of it hard', { n: shown.hard })}` : ''}</span></p>
                  <ul className="mt-3 divide-y divide-line rounded-lg border border-line bg-surface">
                    {shown.sessions.map((s) => (
                      <li key={s.day} className="px-4 py-4 sm:px-5">
                        <div className="flex items-baseline gap-3"><span className="w-8 shrink-0 text-sm text-muted">{tx(DAY[s.day - 1])}</span><span className="min-w-0 flex-1 font-semibold">{exText(s.title)}</span>{s.kind !== 'race' && <span className="shrink-0 text-right text-sm tabular-nums text-muted">{inKm ? (s.title.endsWith(' km') ? '' : <>± {dec(Math.round(s.km * 2) / 2)} km<br /></>) : s.title.endsWith(`: ${s.minutes} min`) ? '' : <>{s.minutes} min<br /></>}{inKm ? `± ${s.minutes} min` : `± ${dec(Math.round(s.km * 2) / 2)} km`}</span>}</div>
                        <ol className="mt-2 space-y-2 sm:pl-11">
                          {s.items.map((it, i) => (
                            <li key={i} className="text-sm"><span className="font-medium">{exName(it.exercise_name)}</span>{it.pace_s_per_km ? <span className="tabular-nums text-muted"> · {prescription({ pace_s_per_km: it.pace_s_per_km })[0].value}</span> : null}
                              {it.notes && <span className="block text-muted">{exText(it.notes)}</span>}</li>
                          ))}
                        </ol>
                      </li>
                    ))}
                  </ul>
                </>
              )}

              {/* the same muscles work in every run, so once is enough */}
              <div className="mt-6 space-y-4 rounded-lg border border-line bg-surface p-5">
                <div><h3 className="text-xl">{tx('Around every run')}</h3><p className="mt-1 text-sm text-muted">{tx('These also stand with each training in the app and in the PDF.')}</p></div>
                <ProgramStretchPart part="before" fold names={['Duurloop']} />
                <ProgramStretchPart part="after" names={['Duurloop']} />
              </div>

              {(hr || pace) && (
                <details className="mt-6 rounded-lg border border-line bg-surface">
                  <summary className="cursor-pointer px-5 py-4 font-semibold">{tx('Training zones')}</summary>
                  <table className="w-full border-t border-line text-sm">
                    <thead><tr className="text-left text-muted"><th className="px-4 py-2 font-normal sm:px-5">{tx('Zone')}</th>{hr && <th className="px-2 py-2 font-normal">{tx('Heart rate')}</th>}{pace && <th className="px-2 py-2 pr-4 font-normal">{tx('Per km')}</th>}</tr></thead>
                    <tbody className="divide-y divide-line">
                      {plan.p.zones.map((z) => <tr key={z.k}><th scope="row" className="px-4 py-2 text-left font-medium sm:px-5">{tx(ZONE_NAME[z.k])} <span className="block text-xs font-normal text-muted">{z.pct}</span></th>
                        {hr && <td className="px-2 py-2 tabular-nums">{z.hr ? (z.hr[0] == null ? `< ${z.hr[1]}` : `${z.hr[0]}–${z.hr[1]}`) : ''}</td>}{pace && <td className="px-2 py-2 pr-4 tabular-nums">{z.pace ? `${clock(z.pace[0])}–${clock(z.pace[1])}` : ''}</td>}</tr>)}
                      {plan.p.target && <tr><th scope="row" className="px-4 py-2 text-left font-medium sm:px-5">{tx('Race pace of your goal')}</th>{hr && <td />}{pace && <td className="px-2 py-2 pr-4 tabular-nums">{clock(plan.p.target.pace)}</td>}</tr>}
                    </tbody>
                  </table>
                  <p className="border-t border-line px-5 py-3 text-xs text-muted">{tx('Heart rate by the Karvonen formula: percentages of the range between resting and maximum. Paces are an estimate from your result.')}</p>
                </details>
              )}

              <div className="mt-6 edge-light glow rounded-lg bg-ink p-5 text-ground">
                {plan.race && <p>{tx('{n} weeks, from {a} until the race on {b}.', { n: plan.p.weeks.length, a: long(plan.race.start), b: long(plan.race.date) })}</p>}
                {!coach && !plan.race && <><DateField label={tx('Start on')} value={start} min={isoDay(new Date())} onChange={setStart} dark />
                  <FirstWeek start={start} slots={slots} days={[...new Set(slots.map((s) => s.day))]} className="mt-3" /></>}
                {plan.p.check?.level === 'no' && <OwnRisk ok={risk} onChange={setRisk} coach={coach} />}
                <div className="flex flex-wrap gap-x-3"><button type="button" onClick={() => save()} disabled={busy || (plan.p.check?.level === 'no' && !risk)} className={`btn btn-volt ${coach && !plan.race ? '' : 'mt-4'}`}><TextMorph>{busy ? tx('Saving…') : coach ? tx('Save and check the program') : tx('Start this program')}</TextMorph></button>{!coach && !plan.race && <SaveLater busy={busy} disabled={plan.p.check?.level === 'no' && !risk} onSave={() => save(false)} />}</div>
                <p className="mt-3 text-sm text-ground/70">{!coach && old.length > 0 && `${tx('This replaces {a}.', { a: old.map((x) => exText(x.title)).join(' + ') })} `}{coach ? tx('You go to the program, where you can change every workout and assign it to a client.') : tx('Every workout is put on its own day in your calendar. You can move one to another day yourself.')}</p>
                {failed && <p role="alert" className="mt-2 text-sm text-volt">{failed}</p>}
              </div>
            </>
          )}
        </section>
      </div>}
    </>
  );
}

/** The verdict on the distance and the time goal together, with an honest word about each. */
function Achievable({ p, o, ways, coach }: { p: RunPlan; o: RunInput; ways: { label: string; go: () => void }[]; coach: boolean }) {
  const tx = useT(), c = p.check!, t = p.target, about = (n: number | null) => { const to = (n ?? 0) >= 3600 ? 60 : 10; return raceTime(Math.round((n ?? 0) / to) * to); };   // an estimate is not worth seconds
  const v = { t: t ? raceTime(t.s) : '', now: about(t?.now ?? null), can: about(t?.can ?? null), n: o.weeks, k: about(t?.tenK ?? null) };
  const time = t && tx(t.verdict === 'unknown' ? 'Fill in a recent result and generate again: then you see whether this is realistic, and the pace grows from what you can do now. As a guide: this time matches about {k} on 10 km.'
    : t.verdict === 'easy' ? 'Your recent result already points to about {now}. You can aim for a faster time.'
      : t.verdict === 'hard' ? 'Your recent result now points to about {now}. After this program about {can} is realistic, so {t} is too ambitious for now. That is why the paces in training stop at {can}.'
        : c.time === 'tight' ? 'Your recent result now points to about {now}. If everything goes well, about {can} is possible after this program. So {t} is a close call.'
          : 'Your recent result now points to about {now}. With {n} weeks of training this goal is realistic.', v);
  const title = c.level === 'no' ? (c.distance === 'no' ? tx('Not achievable this way') : tx('{t} is not achievable yet', v))
    : t && !c.time ? (c.level === 'tight' ? tx('The distance is just achievable') : c.level === 'ok' ? tx('The distance is achievable') : tx('The distance is well achievable'))   // the time itself: not known without a result
      : c.level === 'tight' ? tx('Just achievable') : c.level === 'ok' ? tx('Achievable') : tx('Well achievable');
  const far = c.reasons.map((r) => tx(r.k, r.v && Object.fromEntries(Object.entries(r.v).map(([k, x]) => [k, x.toLocaleString(dateLocale())]))));   // 21,1 km
  return <GoalCheck level={c.level} title={title} sub={t ? `${tx('Under {t}', v)} · ${tx('{p} per km', { p: clock(t.pace) })}` : undefined} coach={coach} instead={ways}
    reasons={time ? (c.distance === 'no' || c.time !== 'no' ? [...far, time] : [time, ...far]) : far} small={tx('An estimate: sleep, heat, the course and the day itself count too.')} />;
}

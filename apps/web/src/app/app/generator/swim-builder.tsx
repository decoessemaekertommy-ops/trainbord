'use client';
// Swimming generator: further without stopping, faster, or fit with better technique. From 25 m on.
import { SWIM_TARGETS, SWIM_WEEKS, type SwimGoal, type SwimInput, insteadSwim, swimPlan } from '@trainbord/core/swimming-plan';
import { swimSpeed } from '@trainbord/core/triathlon';
import { useState } from 'react';
import { DayChips } from '@/components/program-days';
import { isoDay } from '@/lib/data';
import { knownGym } from '@/lib/gym';
import { useT } from '@/lib/i18n';
import { long, toRace, weekdayOf } from '@/lib/race-date';
import { type Made, MadeShell, Num, Pills, num } from './made-shell';

const GOALS: [SwimGoal, string, string][] = [['distance', 'Swim further', 'A distance in one go, built up step by step.'], ['faster', 'Get faster', 'Intervals and technique, with a test at the start and the end.'], ['health', 'Fitness and technique', 'Stay fit and swim more easily.']];
const clock = (v: string) => { const m = /^(\d{1,2})[:.](\d{2})$/.exec(v.trim()); return m && Number(m[2]) < 60 ? Number(m[1]) * 60 + Number(m[2]) : null; };

export function SwimBuilder() {
  const tx = useT();
  const [goal, setGoal] = useState<SwimGoal>('distance'), [target, setTarget] = useState(500), [weeks, setWeeks] = useState(12), [raceOn, setRaceOn] = useState('');
  const [days, setDays] = useState<number[]>([2, 5]), [minutes, setMinutes] = useState(45), [far, setFar] = useState('100'), [stroke, setStroke] = useState<'crawl' | 'breast'>('crawl'), [pool, setPool] = useState<25 | 50>(25), [board, setBoard] = useState<'yes' | 'no'>('yes');
  const [t4, setT4] = useState(''), [t2, setT2] = useState('');
  const [made, setMade] = useState<Made | null>(null), [input, setInput] = useState<SwimInput | null>(null), [error, setError] = useState('');
  const until = goal === 'distance' && raceOn ? toRace(raceOn, SWIM_WEEKS[1]) : null;
  async function fill(athlete: string) { const g = await knownGym(athlete); if (g.days.length >= 2 && g.days.length <= 3) setDays(g.days); if (g.minutes) setMinutes(Math.min(60, Math.max(30, g.minutes))); }
  function show(o: SwimInput, race: Made['race']) {
    setInput(o); setMade((x) => ({ key: (x?.key ?? 0) + 1, p: swimPlan(o), days: o.days, race, info: { title: `Zwemmen op maat: ${o.weeks} weken`, goal: 'swimming', kind: 'conditioning', level: o.longest < 100 ? 1 : o.longest < 400 ? 2 : o.longest < 1500 ? 3 : 4,
      description: ['Zwemschema op maat. De afstand die je in één keer zwemt, groeit stap voor stap. Elke vierde week is lichter.', 'Zwem waar een redder is en zwem nooit alleen in open water.'] } }));
  }
  function make() {
    setError(''); const say = (t: string, v?: Record<string, number>) => setError(tx(t, v)), f = num(far), a = clock(t4), b = clock(t2);
    if (days.length < 2) return say('Choose at least two days.');
    if (days.length > 5) return say('Choose at most five days.');
    if (f == null || f > 10000) return say('Fill in how many metres you can swim without stopping.');
    if (f < 25) return say('This program is for people who can swim 25 m. Can you not do that yet? Take lessons with a swimming teacher first.');
    if ((t4.trim() || t2.trim()) && !(a && b && swimSpeed({ t400: a, t200: b }))) return say('Check the two times: 400 m is a bit more than twice the time on 200 m, for example 8:40 and 4:05.');
    if (until && until.weeks < SWIM_WEEKS[0]) return say(until.weeks < 1 ? 'Choose a date in the future.' : 'Only {n} full weeks are left until then. This goal needs at least {m}.', { n: until.weeks, m: SWIM_WEEKS[0] });
    show({ goal, weeks: until?.weeks ?? weeks, days, minutes, longest: f, target: goal === 'distance' ? target : null, stroke, pool, board: board === 'yes', test: a && b ? { t400: a, t200: b } : null, raceDay: until ? weekdayOf(raceOn) : null }, until ? { date: raceOn, start: until.start } : null);
  }
  const bad = made?.p.check.level === 'no' && input, fits = bad && !made.race ? insteadSwim(input) : null, lower = bad ? [...SWIM_TARGETS].reverse().find((t) => t < (input.target ?? 0) && swimPlan({ ...input, target: t }).check.level !== 'no') : null;
  return (
    <MadeShell mode="swim" title="Swimming generator" intro="A plan of weeks in the pool: further, faster or with better technique. You can already swim 25 m." error={error} onSubmit={make} onWho={fill} made={made} replaces={(g) => g === 'swimming'}
      ways={[...(fits ? [{ label: tx('Make it {n} weeks', { n: fits }), go: () => { setWeeks(fits); show({ ...input!, weeks: fits }, null); } }] : []), ...(lower ? [{ label: tx('First {goal}', { goal: `${lower} m` }), go: () => { setTarget(lower); show({ ...input!, target: lower }, made!.race); } }] : [])]}>
      <Pills label="Goal" list={GOALS.map(([k, l]) => [k, l] as const)} value={goal} onChange={setGoal} note={GOALS.find(([k]) => k === goal)![2]} />
      {goal === 'distance' && <Pills label="Distance" list={SWIM_TARGETS.map((t) => [t, `${t} m`] as const)} value={target as (typeof SWIM_TARGETS)[number]} onChange={setTarget} />}
      <Num label="Without stopping now" value={far} onChange={setFar} unit="m" />
      {goal === 'distance' && <label className="block"><span className="mb-1.5 block text-sm font-semibold">{tx('Date')} <span className="font-normal text-muted">{tx('(optional)')}</span></span><input type="date" value={raceOn} min={isoDay(new Date())} onChange={(e) => setRaceOn(e.target.value)} className="field max-w-[260px]" />
        {until && until.weeks >= SWIM_WEEKS[0] && <span className="mt-1.5 block text-xs text-muted">{tx('{n} weeks, from {a} until {b}.', { n: until.weeks, a: long(until.start), b: long(raceOn) })}</span>}</label>}
      {!until && <label className="block"><span className="mb-1.5 block text-sm font-semibold">{tx('Number of weeks')}</span><select value={weeks} onChange={(e) => setWeeks(Number(e.target.value))} className="field max-w-[260px]">{Array.from({ length: SWIM_WEEKS[1] - SWIM_WEEKS[0] + 1 }, (_, i) => SWIM_WEEKS[0] + i).map((n) => <option key={n} value={n}>{tx('{n} weeks', { n })}</option>)}</select></label>}
      <fieldset><legend className="mb-1.5 text-sm font-semibold">{tx('Days in the pool')}</legend><DayChips value={days} onChange={setDays} /></fieldset>
      <Pills label="Time in the water" list={[[30, '30 min'], [45, '45 min'], [60, '60 min']]} value={minutes} onChange={setMinutes} />
      <Pills label="Stroke" list={[['crawl', 'Front crawl'], ['breast', 'Breaststroke']]} value={stroke} onChange={setStroke} />
      <Pills label="Length of the pool" list={[[25, '25 m'], [50, '50 m']]} value={pool} onChange={setPool} />
      <Pills label="Kickboard" list={[['yes', 'Yes'], ['no', 'No']]} value={board} onChange={setBoard} />
      <div className="flex flex-wrap gap-x-4 gap-y-5"><Num label="Time on 400 m" value={t4} onChange={setT4} optional wide placeholder="8:40" /><Num label="Time on 200 m" value={t2} onChange={setT2} optional wide placeholder="4:05" /></div>
      <p className="!mt-1.5 text-xs text-muted">{tx('With both times you get your own paces per 100 m.')}</p>
    </MadeShell>
  );
}

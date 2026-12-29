'use client';
// Swimming generator: start to swim, further without stopping, faster, or fit with better technique.
import { START_TARGETS, SWIM_TARGETS, SWIM_WEEKS, type SwimGoal, type SwimInput, insteadSwim, swimPlan } from '@trainbord/core/swimming-plan';
import { swimSpeed } from '@trainbord/core/triathlon';
import { useState } from 'react';
import { DayChips } from '@/components/program-days';
import { knownGym } from '@/lib/gym';
import { useT } from '@/lib/i18n';
import { long, toRace, weekdayOf } from '@/lib/race-date';
import { DateWeeks, type Made, MadeShell, Num, Pills, num } from './made-shell';
import { type Ask, dayNames, hold, sum, useFlow } from './steps';

const GOALS: [SwimGoal, string, string][] = [['start', 'Start to swim', 'From a few metres to 100, 200 or 400 m in one go, with short stretches and rest. Also when you cannot swim 25 m yet.'], ['distance', 'Swim further', 'A distance in one go, built up step by step.'], ['faster', 'Get faster', 'Intervals and technique, with a test at the start and the end.'], ['health', 'Fitness and technique', 'Stay fit and swim more easily.']];
const clock = (v: string) => { const m = /^(\d{1,2})[:.](\d{2})$/.exec(v.trim()); return m && Number(m[2]) < 60 ? Number(m[1]) * 60 + Number(m[2]) : null; };

export function SwimBuilder() {
  const tx = useT();
  const [goal, setGoal] = useState<SwimGoal>('distance'), [target, setTarget] = useState(500), [first, setFirst] = useState<(typeof START_TARGETS)[number]>(200), [weeks, setWeeks] = useState(12), [raceOn, setRaceOn] = useState('');
  const [days, setDays] = useState<number[]>([2, 5]), [minutes, setMinutes] = useState(45), [far, setFar] = useState('100'), [stroke, setStroke] = useState<'crawl' | 'breast'>('crawl'), [pool, setPool] = useState<25 | 50>(25), [board, setBoard] = useState<'yes' | 'no'>('yes');
  const [t4, setT4] = useState(''), [t2, setT2] = useState('');
  const [made, setMade] = useState<Made | null>(null), [input, setInput] = useState<SwimInput | null>(null), [who, setWho] = useState('');
  const start = goal === 'start', until = goal === 'distance' && raceOn ? toRace(raceOn, SWIM_WEEKS[1]) : null;
  async function fill(athlete: string) { const g = await knownGym(athlete); if (g.days.length >= 2 && g.days.length <= 3) setDays(g.days); if (g.minutes) setMinutes(Math.min(60, Math.max(30, g.minutes))); }
  const say = (t: string, v?: Record<string, number>) => tx(t, v), n = until?.weeks ?? weeks, f = num(far), a = clock(t4), b = clock(t2);
  const asks: Ask[] = [
    { title: 'Your goal', hint: 'What do you want to work towards?', said: sum(tx(GOALS.find(([k]) => k === goal)![1]), goal === 'distance' && `${target} m`, start && `${first} m`), check: () => null, body: <>
      <Pills label="Goal" list={GOALS.map(([k, l]) => [k, l] as const)} value={goal} onChange={(g) => { setGoal(g); if (g === 'start') { if (weeks < 8) setWeeks(12); setMinutes((m) => Math.min(m, 45)); if (far === '100') setFar('25'); } }} note={GOALS.find(([k]) => k === goal)![2]} />
      {start && <Pills label="In one go at the end" list={START_TARGETS.map((t) => [t, `${t} m`] as const)} value={first} onChange={setFirst} />}
      {goal === 'distance' && <Pills label="Distance" list={SWIM_TARGETS.map((t) => [t, `${t} m`] as const)} value={target as (typeof SWIM_TARGETS)[number]} onChange={setTarget} />}
    </> },
    { title: 'When', hint: 'How long, and on which days?', said: sum(until ? tx('{n} weeks, until {b}', { n, b: long(raceOn) }) : tx('{n} weeks', { n }), dayNames(days, tx), `${minutes} min`),
      check: () => (days.length < 2 ? say('Choose at least two days.') : start && days.length > 3 ? say('Choose two or three days: when you start, your body needs the days in between.') : days.length > 5 ? say('Choose at most five days.')
        : until && until.weeks < SWIM_WEEKS[0] ? say(until.weeks < 1 ? 'Choose a date at least a week from now.' : 'Only {n} full weeks are left until then. This goal needs at least {m}.', { n: until.weeks, m: SWIM_WEEKS[0] }) : null), body: <>
      <DateWeeks label={goal === 'distance' ? 'Date' : null} on={raceOn} setOn={setRaceOn} until={until} lo={SWIM_WEEKS[0]} hi={SWIM_WEEKS[1]} weeks={weeks} setWeeks={setWeeks} />
      <fieldset><legend className="mb-1.5 text-sm font-semibold">{tx('Days in the pool')}</legend><DayChips value={days} onChange={setDays} /></fieldset>
      <Pills label="Time in the water" list={[[30, '30 min'], [45, '45 min'], [60, '60 min']]} value={minutes} onChange={setMinutes} />
    </> },
    { title: 'Where you are now', hint: 'The program starts there, so it is not too hard and not too easy.', said: sum(tx('{n} m without stopping', { n: far }), tx(stroke === 'crawl' ? 'Front crawl' : 'Breaststroke'), !!a && !!b && `400 m: ${t4}`),
      check: () => (f == null || f > 10000 ? say('Fill in how many metres you can swim without stopping.') : start ? (f >= first ? say('You can already swim that far. Choose a longer distance, or the goal Swim further.') : null) : f < 25 ? say('This program is for people who can swim 25 m. Can you not do that yet? Choose the goal Start to swim.')
        : (t4.trim() || t2.trim()) && !(a && b && swimSpeed({ t400: a, t200: b })) ? say('Check the two times: 400 m is a bit more than twice the time on 200 m, for example 8:40 and 4:05.') : null), body: <>
      <Num label="Without stopping now" value={far} onChange={setFar} unit="m" />
      {start && <p className="-mt-2 text-xs text-muted">{tx('Not swimming yet? Fill in 0. You then start with four weeks of getting used to the water, next to lessons with a teacher.')}</p>}
      <Pills label="Stroke" list={[['crawl', 'Front crawl'], ['breast', 'Breaststroke']]} value={stroke} onChange={setStroke} />
      {!start && <div><div className="flex flex-wrap gap-x-4 gap-y-5"><Num label="Time on 400 m" value={t4} onChange={setT4} optional wide placeholder="8:40" /><Num label="Time on 200 m" value={t2} onChange={setT2} optional wide placeholder="4:05" /></div>
        <p className="mt-1.5 text-xs text-muted">{tx('With both times you get your own paces per 100 m.')}</p></div>}
    </> },
    { title: 'Your pool', hint: 'The last questions.', said: sum(tx('pool of {n} m', { n: pool }), tx(board === 'yes' ? 'with a kickboard' : 'without a kickboard')), check: () => (start && pool === 50 && (f ?? 0) < 50 ? say('In a pool of 50 m you have to swim 50 m at once. Look for a pool of 25 m to start.') : null), body: <>
      <Pills label="Length of the pool" list={[[25, '25 m'], [50, '50 m']]} value={pool} onChange={setPool} />
      <Pills label="Kickboard" list={[['yes', 'Yes'], ['no', 'No']]} value={board} onChange={setBoard} />
    </> },
  ];
  const flow = useFlow(asks, [hold(who, setWho), hold(goal, setGoal), hold(target, setTarget), hold(first, setFirst), hold(weeks, setWeeks), hold(raceOn, setRaceOn), hold(days, setDays), hold(minutes, setMinutes), hold(far, setFar), hold(stroke, setStroke), hold(pool, setPool), hold(board, setBoard), hold(t4, setT4), hold(t2, setT2)]);
  function show(o: SwimInput, race: Made['race']) {
    flow.keep();
    setInput(o); setMade((x) => ({ key: (x?.key ?? 0) + 1, p: swimPlan(o), days: o.days, race, info: { title: `${o.goal === 'start' ? 'Start to swim' : 'Zwemmen op maat'}: ${o.weeks} weken`, goal: 'swimming', kind: 'conditioning', level: o.longest < 100 ? 1 : o.longest < 400 ? 2 : o.longest < 1500 ? 3 : 4,
      description: [o.goal === 'start' ? 'Je zwemt korte stukken met rust, en die stukken worden stap voor stap langer. Elke vierde week is lichter.' : 'Zwemschema op maat. De afstand die je in één keer zwemt, groeit stap voor stap. Elke vierde week is lichter.', 'Zwem waar een redder is en zwem nooit alleen in open water.'] } }));
  }
  function make() {
    if (f == null) return;
    show({ goal, weeks: n, days, minutes, longest: f, target: goal === 'distance' ? target : start ? first : null, stroke, pool, board: board === 'yes', test: !start && a && b ? { t400: a, t200: b } : null, raceDay: until ? weekdayOf(raceOn) : null }, until ? { date: raceOn, start: until.start } : null);
  }
  const bad = made?.p.check.level === 'no' && input, fits = bad && !made.race ? insteadSwim(input) : null, lower = bad ? [...(input.goal === 'start' ? START_TARGETS : SWIM_TARGETS)].reverse().find((t) => t < (input.target ?? 0) && swimPlan({ ...input, target: t }).check.level !== 'no') : null;
  return (
    <MadeShell mode="swim" title="Swimming generator" intro="A plan of weeks in the pool: learn to swim longer, further, faster or with better technique." flow={flow} make={make} who={who} setWho={setWho} onWho={fill} made={made} replaces={(g) => g === 'swimming'}
      ways={[...(fits ? [{ label: tx('Make it {n} weeks', { n: fits }), go: () => { setWeeks(fits); show({ ...input!, weeks: fits }, null); } }] : []), ...(lower ? [{ label: tx('First {goal}', { goal: `${lower} m` }), go: () => { if (input!.goal === 'start') setFirst(lower as typeof first); else setTarget(lower); show({ ...input!, target: lower }, made!.race); } }] : [])]} />
  );
}

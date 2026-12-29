'use client';
// Running and strength in one program: the days are divided so the legs are rested for the hard and the long run.
import { type ComboFocus, type ComboGym, type ComboInput, type ComboRun, comboDays, comboPlan } from '@trainbord/core/combo-plan';
import { type Ground, WEEKS, instead, parseRaceTime } from '@trainbord/core/running';
import type { Gear } from '@trainbord/core/strength-plan';
import { useState } from 'react';
import { DayChips } from '@/components/program-days';
import { INJURIES } from '@/lib/generator';
import { knownGym } from '@/lib/gym';
import { useT } from '@/lib/i18n';
import { long, toRace, weekdayOf } from '@/lib/race-date';
import { clock, knownRunner } from '@/lib/running';
import { DateWeeks, type Made, MadeShell, Num, Pills, num, pill } from './made-shell';
import { type Ask, dayNames, hold, sum, useFlow } from './steps';

const RUN: [ComboRun, string][] = [['5k', '5 km'], ['10k', '10 km'], ['half', 'Half marathon'], ['marathon', 'Marathon'], ['base', 'Build endurance']];
const GYM: [ComboGym, string, string][] = [['runner', 'Strength for running', 'Legs, calves and core, with small jumps.'], ['fit', 'Get fitter', 'The whole body, not too heavy.'], ['strength', 'Get stronger', 'Works towards heavy sets on the big lifts.'], ['muscle', 'Build muscle', 'More sets, with weights that become heavier.']];
const FOCUS: [ComboFocus, string][] = [['run', 'Mostly running'], ['even', 'Balanced'], ['strength', 'Mostly strength']];
const GEAR: [Gear, string][] = [['dumbbells', 'Dumbbells'], ['kettlebell', 'Kettlebell'], ['bands', 'Resistance bands'], ['pull_up_bar', 'Pull-up bar']];
const LEVELS: [1 | 2 | 3, string][] = [[1, 'Recreational'], [2, 'Experienced'], [3, 'Competitive']];

export function ComboBuilder() {
  const tx = useT();
  const [run, setRun] = useState<ComboRun>('10k'), [gym, setGym] = useState<ComboGym>('runner'), [focus, setFocus] = useState<ComboFocus>('even'), [level, setLevel] = useState<1 | 2 | 3>(1);
  const [weeks, setWeeks] = useState(12), [raceOn, setRaceOn] = useState(''), [days, setDays] = useState<number[]>([1, 3, 5, 7]), [km, setKm] = useState('15'), [far, setFar] = useState(''), [easy, setEasy] = useState('6:30'), [ten, setTen] = useState('');
  const [ground, setGround] = useState<Ground>('flat'), [minutes, setMinutes] = useState(45), [gear, setGear] = useState<Gear[]>(['gym']), [injuries, setInjuries] = useState(''), [sex, setSex] = useState<string | null>(null);
  const [made, setMade] = useState<Made | null>(null), [split, setSplit] = useState<{ runDays: number[]; gymDays: number[] } | null>(null), [input, setInput] = useState<ComboInput | null>(null), [who, setWho] = useState('');
  const [lo, hi] = WEEKS[run], until = run !== 'base' && raceOn ? toRace(raceOn, hi) : null, home = !gear.includes('gym'), [r, g] = comboDays(Math.min(6, days.length), focus);
  async function fill(athlete: string) {
    const [a, b] = await Promise.all([knownGym(athlete), knownRunner(athlete)]);
    if (a.days.length >= 3) setDays(a.days.slice(0, 6));
    if (a.level) setLevel(a.level);
    if (a.minutes) setMinutes(Math.min(60, Math.max(30, a.minutes)));
    if (a.gear) setGear(a.gear.includes('gym') ? ['gym'] : a.gear);
    setSex(a.sex); setTen(b.race?.m === 10000 ? clock(Math.round(b.race.s)) : '');
  }
  const say = (t: string, v?: Record<string, string | number>) => tx(t, v), n = until?.weeks ?? Math.min(hi, Math.max(lo, weeks));
  const a = num(km), f = num(far), m = /^(\d{1,2})[:.](\d{2})$/.exec(easy.trim()), e = m && Number(m[2]) < 60 ? Number(m[1]) * 60 + Number(m[2]) : 0, s = ten.trim() ? parseRaceTime(ten, 10000) : null;
  const asks: Ask[] = [
    { title: 'Your goal', hint: 'What do you want to work towards?', said: sum(tx(RUN.find(([k]) => k === run)![1]), tx(GYM.find(([k]) => k === gym)![1]), tx(FOCUS.find(([k]) => k === focus)![1])), check: () => null, body: <>
      <Pills label="Running goal" list={RUN} value={run} onChange={(k) => { setRun(k); setWeeks(WEEKS[k][2]); }} />
      <Pills label="Strength goal" list={GYM.map(([k, l]) => [k, l] as const)} value={gym} onChange={setGym} note={GYM.find(([k]) => k === gym)![2]} />
      <Pills label="What counts most" list={FOCUS} value={focus} onChange={setFocus} />
    </> },
    { title: 'When', hint: 'How long, and on which days?', said: sum(until ? tx('{n} weeks, until {b}', { n, b: long(raceOn) }) : tx('{n} weeks', { n }), dayNames(days, tx)),
      check: () => (days.length < 3 ? say('Choose at least three days: two to run and one for strength.') : days.length > 6 ? say('Keep at least one day a week without training.')
        : until && until.weeks < lo ? say(until.weeks < 1 ? 'Choose a race date at least a week from now.' : 'Only {n} full weeks are left until the race. This goal needs at least {m}.', { n: until.weeks, m: lo }) : null), body: <>
      <DateWeeks label={run !== 'base' ? 'Race date' : null} on={raceOn} setOn={setRaceOn} until={until} lo={lo} hi={hi} weeks={weeks} setWeeks={setWeeks} />
      <fieldset><legend className="mb-1.5 text-sm font-semibold">{tx('Training days')}</legend><DayChips value={days} onChange={setDays} />
        {days.length >= 3 && <p className="mt-2 text-sm text-muted" aria-live="polite">{tx('{a} days running, {b} strength.', { a: r, b: g })}</p>}</fieldset>
    </> },
    { title: 'Where you are now', hint: 'The program starts there, so it is not too hard and not too easy.', said: sum(tx(LEVELS[level - 1][1]), `${km} ${tx('km a week')}`, f != null && tx('longest {x}', { x: `${far} km` }), !!s && `10 km: ${ten}`),
      check: () => (a == null || a < 5 || a > 150 ? say('Fill in how many kilometres a week you run now, at least 5. Less than that? Start with Start to run.')
        : far.trim() && (f == null || f <= 0 || f > a) ? say('Your longest run is part of what you run in a week, so it cannot be longer than that.') : ten.trim() && !s ? say('Fill in the time as minutes:seconds, for example 27:30.')
          : !s && !(e >= 180 && e <= 720) ? say('Fill in your easy pace as minutes:seconds per km, for example 6:30.') : null), body: <>
      <Pills label="Level" list={LEVELS} value={level} onChange={setLevel} />
      <div className="flex flex-wrap gap-x-4 gap-y-5"><Num label="Running now" value={km} onChange={setKm} unit="km a week" /><Num label="Longest run now" value={far} onChange={setFar} unit="km" optional placeholder="8" /><Num label="Easy pace" value={easy} onChange={setEasy} unit="per km" wide /><Num label="Time on 10 km" value={ten} onChange={setTen} optional wide placeholder="55:00" /></div>
    </> },
    { title: 'Material and injuries', hint: 'The last questions, mostly for the strength workouts.', said: sum(tx(home ? 'At home' : 'Full gym'), home && gear.map((k) => tx(GEAR.find(([x]) => x === k)![1])).join(', '), `${minutes} min`, tx(ground === 'flat' ? 'Flat' : 'Hilly'), INJURIES.filter(([k]) => injuries.includes(k)).map(([, l]) => tx(l)).join(', ') || tx('no injuries')), check: () => null, body: <>
      <fieldset><legend className="mb-1.5 text-sm font-semibold">{tx('Material')}</legend>
        <div className="flex flex-wrap gap-1.5"><button type="button" aria-pressed={!home} onClick={() => setGear(['gym'])} className={pill}>{tx('Full gym')}</button><button type="button" aria-pressed={home} onClick={() => !home && setGear([])} className={pill}>{tx('At home')}</button></div>
        {home && <div className="mt-2 flex flex-wrap gap-1.5">{GEAR.map(([k, l]) => <button key={k} type="button" aria-pressed={gear.includes(k)} onClick={() => setGear(gear.includes(k) ? gear.filter((x) => x !== k) : [...gear, k])} className={pill}>{tx(l)}</button>)}</div>}</fieldset>
      <Pills label="Time per strength workout" list={[[30, '30 min'], [45, '45 min'], [60, '60 min']]} value={minutes} onChange={setMinutes} />
      <Pills label="Terrain" list={[['flat', 'Flat'], ['hilly', 'Hilly']]} value={ground} onChange={setGround} />
      <fieldset><legend className="mb-1.5 text-sm font-semibold">{tx('Spare')} <span className="font-normal text-muted">{tx('(optional)')}</span></legend>
        <div className="flex flex-wrap gap-1.5">{INJURIES.map(([k, l]) => <button key={k} type="button" aria-pressed={injuries.includes(k)} onClick={() => setInjuries(injuries.includes(k) ? injuries.replace(k, '') : injuries + k)} className={pill}>{tx(l)}</button>)}</div></fieldset>
    </> },
  ];
  const flow = useFlow(asks, [hold(who, setWho), hold(run, setRun), hold(gym, setGym), hold(focus, setFocus), hold(level, setLevel), hold(weeks, setWeeks), hold(raceOn, setRaceOn), hold(days, setDays), hold(km, setKm), hold(far, setFar), hold(easy, setEasy), hold(ten, setTen), hold(ground, setGround), hold(minutes, setMinutes), hold(gear, setGear), hold(injuries, setInjuries), hold(sex, setSex)]);
  function show(o: ComboInput, race: Made['race']) {
    flow.keep();
    const { runDays, gymDays, ...p } = comboPlan(o);
    setInput(o); setSplit({ runDays, gymDays });
    setMade((x) => ({ key: (x?.key ?? 0) + 1, p, days: o.days, race, info: { title: `Lopen en kracht op maat: ${o.weeks} weken`, goal: 'running', kind: 'hybrid', level: [2, 3, 4][o.level - 1],
      description: ['Loop- en krachtschema op maat. Je loopt en doet krachttraining op verschillende dagen, met zo fris mogelijke benen voor de zware en de lange loop.', 'Het lopen stijgt met hoogstens 10 à 15% per week en elke vierde week is lichter. Dan doe je ook minder kracht.'] } }));
  }
  function make() {
    if (a == null) return;
    show({ run, gym, focus, level, weeks: n, days: [...days].sort((x, y) => x - y), raceDay: until ? weekdayOf(raceOn) : null, km: a, longest: f, easy: e || null, race: s ? { m: 10000, s } : null, ground, minutes, gear, injuries, sex }, until ? { date: raceOn, start: until.start } : null);
  }
  // what does work, from the running generator
  const other = made?.p.check.level === 'no' && input ? instead({ goal: input.run, level: input.level, weeks: input.weeks, days: split!.runDays, minutes: (input.km * (input.easy ?? 390)) / 60, race: input.race, easy: input.easy, ground: input.ground, longest: input.longest ? input.longest * 1000 : null, unit: 'km' }, !!made.race) : null;
  return (
    <MadeShell mode="combo" note={split ? tx('Running on {a}. Strength on {b}.', { a: dayNames(split.runDays, tx), b: dayNames(split.gymDays, tx) }) : undefined} title="Running + strength" intro="Both in one plan. We divide the days so your legs are as fresh as possible for the hard and the long run." flow={flow} make={make} who={who} setWho={setWho} onWho={fill} made={made} replaces={(x) => ['running', 'strength', 'muscle', 'fat_loss', 'athletic'].includes(x)}
      ways={[...(other?.weeks ? [{ label: tx('Make it {n} weeks', { n: other.weeks }), go: () => { setWeeks(other.weeks!); show({ ...input!, weeks: other.weeks! }, null); } }] : []), ...(other?.goal && other.goal !== 'start' ? [{ label: tx('First {goal}', { goal: tx(RUN.find(([k]) => k === other.goal)![1]) }), go: () => { const x = other.goal as ComboRun; setRun(x); show({ ...input!, run: x }, made!.race); } }] : [])]} />
  );
}

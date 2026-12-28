'use client';
// Running and strength in one program: the days are divided so the legs are rested for the hard and the long run.
import { type ComboFocus, type ComboGym, type ComboInput, type ComboRun, comboDays, comboPlan } from '@trainbord/core/combo-plan';
import { type Ground, WEEKS, instead, parseRaceTime } from '@trainbord/core/running';
import type { Gear } from '@trainbord/core/strength-plan';
import { useState } from 'react';
import { DayChips } from '@/components/program-days';
import { isoDay } from '@/lib/data';
import { INJURIES } from '@/lib/generator';
import { knownGym } from '@/lib/gym';
import { useT } from '@/lib/i18n';
import { long, toRace, weekdayOf } from '@/lib/race-date';
import { clock, knownRunner } from '@/lib/running';
import { type Made, MadeShell, Num, Pills, num, pill } from './made-shell';

const RUN: [ComboRun, string][] = [['5k', '5 km'], ['10k', '10 km'], ['half', 'Half marathon'], ['marathon', 'Marathon'], ['base', 'Build endurance']];
const GYM: [ComboGym, string, string][] = [['runner', 'Strength for running', 'Legs, calves and core, with small jumps.'], ['fit', 'Get fitter', 'The whole body, not too heavy.'], ['strength', 'Get stronger', 'Works towards heavy sets on the big lifts.'], ['muscle', 'Build muscle', 'More sets, with weights that become heavier.']];
const FOCUS: [ComboFocus, string][] = [['run', 'Mostly running'], ['even', 'Balanced'], ['strength', 'Mostly strength']];
const GEAR: [Gear, string][] = [['dumbbells', 'Dumbbells'], ['kettlebell', 'Kettlebell'], ['bands', 'Resistance bands'], ['pull_up_bar', 'Pull-up bar']];
const DAY = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function ComboBuilder() {
  const tx = useT();
  const [run, setRun] = useState<ComboRun>('10k'), [gym, setGym] = useState<ComboGym>('runner'), [focus, setFocus] = useState<ComboFocus>('even'), [level, setLevel] = useState<1 | 2 | 3>(1);
  const [weeks, setWeeks] = useState(12), [raceOn, setRaceOn] = useState(''), [days, setDays] = useState<number[]>([1, 3, 5, 7]), [km, setKm] = useState('15'), [far, setFar] = useState(''), [easy, setEasy] = useState('6:30'), [ten, setTen] = useState('');
  const [ground, setGround] = useState<Ground>('flat'), [minutes, setMinutes] = useState(45), [gear, setGear] = useState<Gear[]>(['gym']), [injuries, setInjuries] = useState(''), [sex, setSex] = useState<string | null>(null);
  const [made, setMade] = useState<Made | null>(null), [split, setSplit] = useState<{ runDays: number[]; gymDays: number[] } | null>(null), [input, setInput] = useState<ComboInput | null>(null), [error, setError] = useState('');
  const [lo, hi] = WEEKS[run], until = run !== 'base' && raceOn ? toRace(raceOn, hi) : null, home = !gear.includes('gym'), [r, g] = comboDays(Math.min(6, days.length), focus);
  async function fill(athlete: string) {
    const [a, b] = await Promise.all([knownGym(athlete), knownRunner(athlete)]);
    if (a.days.length >= 3) setDays(a.days.slice(0, 6));
    if (a.level) setLevel(a.level);
    if (a.minutes) setMinutes(Math.min(60, Math.max(30, a.minutes)));
    if (a.gear) setGear(a.gear.includes('gym') ? ['gym'] : a.gear);
    setSex(a.sex); setTen(b.race?.m === 10000 ? clock(Math.round(b.race.s)) : '');
  }
  function show(o: ComboInput, race: Made['race']) {
    const { runDays, gymDays, ...p } = comboPlan(o);
    setInput(o); setSplit({ runDays, gymDays });
    setMade((x) => ({ key: (x?.key ?? 0) + 1, p, days: o.days, race, info: { title: `Lopen en kracht op maat: ${o.weeks} weken`, goal: 'running', kind: 'hybrid', level: [2, 3, 4][o.level - 1],
      description: ['Loop- en krachtschema op maat. Je loopt en doet krachttraining op verschillende dagen, met zo fris mogelijke benen voor de zware en de lange loop.', 'Het lopen stijgt met hoogstens 10 à 15% per week en elke vierde week is lichter. Dan doe je ook minder kracht.'] } }));
  }
  function make() {
    setError(''); const say = (t: string, v?: Record<string, string | number>) => setError(tx(t, v)), a = num(km), f = num(far), m = /^(\d{1,2})[:.](\d{2})$/.exec(easy.trim()), e = m && Number(m[2]) < 60 ? Number(m[1]) * 60 + Number(m[2]) : 0, s = ten.trim() ? parseRaceTime(ten, 10000) : null;
    if (days.length < 3) return say('Choose at least three days: two to run and one for strength.');
    if (days.length > 6) return say('Keep at least one day a week without training.');
    if (a == null || a < 5 || a > 150) return say('Fill in how many kilometres a week you run now, at least 5. Less than that? Start with Start to run.');
    if (f != null && (f <= 0 || f > a)) return say('Your longest run is part of what you run in a week, so it cannot be longer than that.');
    if (ten.trim() && !s) return say('Fill in the time as minutes:seconds, for example 27:30.');
    if (!s && !(e >= 180 && e <= 720)) return say('Fill in your easy pace as minutes:seconds per km, for example 6:30.');
    if (until && until.weeks < lo) return say(until.weeks < 1 ? 'Choose a race date in the future.' : 'Only {n} full weeks are left until the race. This goal needs at least {m}.', { n: until.weeks, m: lo });
    show({ run, gym, focus, level, weeks: until?.weeks ?? Math.min(hi, Math.max(lo, weeks)), days: [...days].sort((x, y) => x - y), raceDay: until ? weekdayOf(raceOn) : null, km: a, longest: f, easy: e || null, race: s ? { m: 10000, s } : null, ground, minutes, gear, injuries, sex }, until ? { date: raceOn, start: until.start } : null);
  }
  // what does work, from the running generator
  const other = made?.p.check.level === 'no' && input ? instead({ goal: input.run, level: input.level, weeks: input.weeks, days: split!.runDays, minutes: (input.km * (input.easy ?? 390)) / 60, race: input.race, easy: input.easy, ground: input.ground, longest: input.longest ? input.longest * 1000 : null, unit: 'km' }, !!made.race) : null;
  return (
    <MadeShell mode="combo" title="Running + strength" intro="Both in one plan. We divide the days so your legs are as fresh as possible for the hard and the long run." error={error} onSubmit={make} onWho={fill} made={made} replaces={(x) => ['running', 'strength', 'muscle', 'fat_loss', 'athletic'].includes(x)}
      ways={[...(other?.weeks ? [{ label: tx('Make it {n} weeks', { n: other.weeks }), go: () => { setWeeks(other.weeks!); show({ ...input!, weeks: other.weeks! }, null); } }] : []), ...(other?.goal && other.goal !== 'start' ? [{ label: tx('First {goal}', { goal: tx(RUN.find(([k]) => k === other.goal)![1]) }), go: () => { const x = other.goal as ComboRun; setRun(x); show({ ...input!, run: x }, made!.race); } }] : [])]}>
      <Pills label="Running goal" list={RUN} value={run} onChange={(k) => { setRun(k); setWeeks(WEEKS[k][2]); }} />
      <Pills label="Strength goal" list={GYM.map(([k, l]) => [k, l] as const)} value={gym} onChange={setGym} note={GYM.find(([k]) => k === gym)![2]} />
      <fieldset><legend className="mb-1.5 text-sm font-semibold">{tx('Training days')}</legend><DayChips value={days} onChange={setDays} /></fieldset>
      <Pills label="What counts most" list={FOCUS} value={focus} onChange={setFocus} />
      {days.length >= 3 && <p className="!mt-1.5 text-sm text-muted" aria-live="polite">{made && split && !error ? tx('Running on {a}. Strength on {b}.', { a: split.runDays.map((d) => tx(DAY[d - 1])).join(', '), b: split.gymDays.map((d) => tx(DAY[d - 1])).join(', ') }) : tx('{a} days running, {b} strength.', { a: r, b: g })}</p>}
      {run !== 'base' && <label className="block"><span className="mb-1.5 block text-sm font-semibold">{tx('Race date')} <span className="font-normal text-muted">{tx('(optional)')}</span></span><input type="date" value={raceOn} min={isoDay(new Date())} onChange={(e) => setRaceOn(e.target.value)} className="field max-w-[260px]" />
        {until && until.weeks >= lo && <span className="mt-1.5 block text-xs text-muted">{tx('{n} weeks, from {a} until {b}.', { n: until.weeks, a: long(until.start), b: long(raceOn) })}</span>}</label>}
      {!until && <label className="block"><span className="mb-1.5 block text-sm font-semibold">{tx('Number of weeks')}</span><select value={Math.min(hi, Math.max(lo, weeks))} onChange={(e) => setWeeks(Number(e.target.value))} className="field max-w-[260px]">{Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).map((n) => <option key={n} value={n}>{tx('{n} weeks', { n })}</option>)}</select></label>}
      <div className="flex flex-wrap gap-x-4 gap-y-5"><Num label="Running now" value={km} onChange={setKm} unit="km a week" /><Num label="Longest run now" value={far} onChange={setFar} unit="km" optional placeholder="8" /><Num label="Easy pace" value={easy} onChange={setEasy} unit="per km" wide /><Num label="Time on 10 km" value={ten} onChange={setTen} optional wide placeholder="55:00" /></div>
      <Pills label="Terrain" list={[['flat', 'Flat'], ['hilly', 'Hilly']]} value={ground} onChange={setGround} />
      <Pills label="Level" list={[[1, 'Recreational'], [2, 'Experienced'], [3, 'Competitive']]} value={level} onChange={setLevel} />
      <Pills label="Time per strength workout" list={[[30, '30 min'], [45, '45 min'], [60, '60 min']]} value={minutes} onChange={setMinutes} />
      <fieldset><legend className="mb-1.5 text-sm font-semibold">{tx('Material')}</legend>
        <div className="flex flex-wrap gap-1.5"><button type="button" aria-pressed={!home} onClick={() => setGear(['gym'])} className={pill}>{tx('Full gym')}</button><button type="button" aria-pressed={home} onClick={() => !home && setGear([])} className={pill}>{tx('At home')}</button></div>
        {home && <div className="mt-2 flex flex-wrap gap-1.5">{GEAR.map(([k, l]) => <button key={k} type="button" aria-pressed={gear.includes(k)} onClick={() => setGear(gear.includes(k) ? gear.filter((x) => x !== k) : [...gear, k])} className={pill}>{tx(l)}</button>)}</div>}</fieldset>
      <fieldset><legend className="mb-1.5 text-sm font-semibold">{tx('Spare')} <span className="font-normal text-muted">{tx('(optional)')}</span></legend>
        <div className="flex flex-wrap gap-1.5">{INJURIES.map(([k, l]) => <button key={k} type="button" aria-pressed={injuries.includes(k)} onClick={() => setInjuries(injuries.includes(k) ? injuries.replace(k, '') : injuries + k)} className={pill}>{tx(l)}</button>)}</div></fieldset>
    </MadeShell>
  );
}

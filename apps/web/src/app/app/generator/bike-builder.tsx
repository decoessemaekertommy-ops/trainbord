'use client';
// Cycling generator: a distance or a tour, faster, climbing, or fitness and health.
import { type BikeGoal, type BikeInput, BIKE_WEEKS, bikePlan, insteadBike } from '@trainbord/core/cycling-plan';
import { BIKE_PCT } from '@trainbord/core/triathlon';
import { useState } from 'react';
import { DayChips } from '@/components/program-days';
import { isoDay } from '@/lib/data';
import { knownGym } from '@/lib/gym';
import { useT } from '@/lib/i18n';
import { long, toRace, weekdayOf } from '@/lib/race-date';
import { type Made, MadeShell, Num, Pills, num } from './made-shell';

const GOALS: [BikeGoal, string, string][] = [['distance', 'Distance or tour', 'Ride a certain distance, for example 50, 100 or 150 km.'], ['faster', 'Get faster', 'More power, with intervals and a test at the end.'], ['climb', 'Climbing', 'Longer climbs, with strength on the pedals.'], ['health', 'Fitness and health', 'Build up calmly, outside or indoors.']];
const WATT: [string, string][] = [['easy', 'Rustig'], ['steady', 'Stevig'], ['hard', 'Hard'], ['sharp', 'Heel hard']];

export function BikeBuilder() {
  const tx = useT();
  const [goal, setGoal] = useState<BikeGoal>('distance'), [level, setLevel] = useState<1 | 2 | 3>(1), [days, setDays] = useState<number[]>([2, 4, 7]);
  const [weeks, setWeeks] = useState(12), [raceOn, setRaceOn] = useState(''), [km, setKm] = useState('100'), [up, setUp] = useState('');
  const [now, setNow] = useState('3'), [most, setMost] = useState('6'), [far, setFar] = useState('40'), [ftp, setFtp] = useState(''), [inside, setInside] = useState<'out' | 'in'>('out');
  const [made, setMade] = useState<Made | null>(null), [input, setInput] = useState<BikeInput | null>(null), [error, setError] = useState('');
  const dated = goal === 'distance' || goal === 'climb', until = dated && raceOn ? toRace(raceOn, BIKE_WEEKS[1]) : null;
  async function fill(athlete: string) { const g = await knownGym(athlete); if (g.days.length >= 2) setDays(g.days.slice(0, 6)); if (g.level) setLevel(g.level); }
  function show(o: BikeInput, race: Made['race']) {
    const p = bikePlan(o);
    setInput(o); setMade((x) => ({ key: (x?.key ?? 0) + 1, p, days: o.days, race, info: { title: `Fietsen op maat: ${o.weeks} weken`, goal: 'cycling', kind: 'conditioning', level: [2, 3, 4][o.level - 1], description: [
      'Fietsschema op maat. Het volume stijgt met hoogstens 10 à 15% per week en elke vierde week is lichter. Ongeveer 80% van de tijd fiets je rustig.',
      o.ftp ? `Zones\n${WATT.map(([k, n]) => `${n} fietsen: ${Math.round((o.ftp! * BIKE_PCT[k][0]) / 500) * 5}–${Math.round((o.ftp! * BIKE_PCT[k][1]) / 500) * 5} watt`).join('\n')}` : '', 'Draag altijd een helm op de fiets.'] } }));
  }
  function make() {
    setError(''); const say = (t: string, v?: Record<string, number>) => setError(tx(t, v));
    const a = num(now), b = num(most), f = num(far), d = num(km), u = num(up), w = num(ftp);
    if (days.length < 2) return say('Choose at least two days.');
    if (days.length > 6) return say('Keep at least one day a week without training.');
    if (a == null || a < 0 || a > 30 || b == null || b < 1 || b > 30) return say('Fill in how many hours a week you ride now, and how many you can at most.');
    if (b < a) return say('The most hours a week cannot be less than what you ride now.');
    if (f == null || f < 0 || f > 400) return say('Fill in your longest ride in kilometres. Never ridden? Fill in 0.');
    if (goal === 'distance' && (d == null || d < 10 || d > 300)) return say('Fill in a distance between 10 and 300 km.');
    if (u != null && (u < 0 || u > 8000)) return say('Fill in the metres of climbing, at most 8000.');
    if (ftp.trim() && (w == null || w < 60 || w > 500)) return say('An FTP is between 60 and 500 watts.');
    if (until && until.weeks < BIKE_WEEKS[0]) return say(until.weeks < 1 ? 'Choose a date in the future.' : 'Only {n} full weeks are left until then. This goal needs at least {m}.', { n: until.weeks, m: BIKE_WEEKS[0] });
    show({ goal, level, days, weeks: until?.weeks ?? weeks, raceDay: until ? weekdayOf(raceOn) : null, now: a * 60, most: b * 60, longest: f, km: goal === 'distance' ? d : null, up: dated ? u : null, ftp: w, inside: inside === 'in' }, until ? { date: raceOn, start: until.start } : null);
  }
  const fits = made?.p.check.level === 'no' && input && !made.race ? insteadBike(input) : null;
  return (
    <MadeShell mode="bike" title="Cycling generator" intro="A plan of weeks for a tour, more power, climbing or your health, starting from what you ride now." error={error} onSubmit={make} onWho={fill} made={made} replaces={(g) => g === 'cycling'}
      ways={[...(fits ? [{ label: tx('Make it {n} weeks', { n: fits }), go: () => { setWeeks(fits); show({ ...input!, weeks: fits }, null); } }] : []), ...(input?.km && !fits ? [{ label: tx('First {goal}', { goal: `${Math.round(input.km * 0.6 / 5) * 5} km` }), go: () => { const k = Math.round((input.km! * 0.6) / 5) * 5; setKm(String(k)); show({ ...input, km: k }, made!.race); } }] : [])]}>
      <Pills label="Goal" list={GOALS.map(([k, l]) => [k, l] as const)} value={goal} onChange={setGoal} note={GOALS.find(([k]) => k === goal)![2]} />
      {goal === 'distance' && <Num label="Distance" value={km} onChange={setKm} unit="km" />}
      {dated && <Num label="Metres of climbing" value={up} onChange={setUp} unit="m" optional placeholder="800" />}
      {dated && <label className="block"><span className="mb-1.5 block text-sm font-semibold">{tx('Date of the tour')} <span className="font-normal text-muted">{tx('(optional)')}</span></span><input type="date" value={raceOn} min={isoDay(new Date())} onChange={(e) => setRaceOn(e.target.value)} className="field max-w-[260px]" />
        {until && until.weeks >= BIKE_WEEKS[0] && <span className="mt-1.5 block text-xs text-muted">{tx('{n} weeks, from {a} until {b}.', { n: until.weeks, a: long(until.start), b: long(raceOn) })}</span>}</label>}
      {!until && <label className="block"><span className="mb-1.5 block text-sm font-semibold">{tx('Number of weeks')}</span><select value={weeks} onChange={(e) => setWeeks(Number(e.target.value))} className="field max-w-[260px]">{Array.from({ length: BIKE_WEEKS[1] - BIKE_WEEKS[0] + 1 }, (_, i) => BIKE_WEEKS[0] + i).map((n) => <option key={n} value={n}>{tx('{n} weeks', { n })}</option>)}</select></label>}
      <fieldset><legend className="mb-1.5 text-sm font-semibold">{tx('Training days')}</legend><DayChips value={days} onChange={setDays} /></fieldset>
      <div className="flex flex-wrap gap-x-4 gap-y-5"><Num label="Riding now" value={now} onChange={setNow} unit="hours a week" /><Num label="At most" value={most} onChange={setMost} unit="hours a week" /><Num label="Longest ride now" value={far} onChange={setFar} unit="km" /></div>
      <Pills label="Level" list={[[1, 'Recreational'], [2, 'Experienced'], [3, 'Competitive']]} value={level} onChange={setLevel} />
      <Pills label="Where" list={[['out', 'Outside'], ['in', 'On an indoor trainer']]} value={inside} onChange={setInside} />
      <Num label="FTP" value={ftp} onChange={setFtp} unit="watts" optional placeholder="200" />
      <p className="!mt-1.5 text-xs text-muted">{tx('The power you can hold for an hour. Without it you go by feel.')}</p>
    </MadeShell>
  );
}

'use client';
// Cycling generator: a distance or a tour, faster, climbing, or fitness and health.
import { type BikeGoal, type BikeInput, BIKE_WEEKS, bikePlan, insteadBike } from '@trainbord/core/cycling-plan';
import { BIKE_PCT } from '@trainbord/core/triathlon';
import { useState } from 'react';
import { DayChips } from '@/components/program-days';
import { knownGym } from '@/lib/gym';
import { useT } from '@/lib/i18n';
import { long, toRace, weekdayOf } from '@/lib/race-date';
import { DateWeeks, type Made, MadeShell, Num, Pills, num } from './made-shell';
import { type Ask, dayNames, hold, sum, useFlow } from './steps';

const GOALS: [BikeGoal, string, string][] = [['distance', 'Distance or tour', 'Ride a certain distance, for example 50, 100 or 150 km.'], ['faster', 'Get faster', 'More power, with intervals and a test at the end.'], ['climb', 'Climbing', 'Longer climbs, with strength on the pedals.'], ['health', 'Fitness and health', 'Build up calmly, outside or indoors.']];
const WATT: [string, string][] = [['easy', 'Rustig'], ['steady', 'Stevig'], ['hard', 'Hard'], ['sharp', 'Heel hard']];
const LEVELS: [1 | 2 | 3, string][] = [[1, 'Recreational'], [2, 'Experienced'], [3, 'Competitive']];

export function BikeBuilder() {
  const tx = useT();
  const [goal, setGoal] = useState<BikeGoal>('distance'), [level, setLevel] = useState<1 | 2 | 3>(1), [days, setDays] = useState<number[]>([2, 4, 7]);
  const [weeks, setWeeks] = useState(12), [raceOn, setRaceOn] = useState(''), [km, setKm] = useState('100'), [up, setUp] = useState('');
  const [now, setNow] = useState('3'), [most, setMost] = useState('6'), [far, setFar] = useState('40'), [ftp, setFtp] = useState(''), [inside, setInside] = useState<'out' | 'in'>('out');
  const [made, setMade] = useState<Made | null>(null), [input, setInput] = useState<BikeInput | null>(null), [who, setWho] = useState('');
  const dated = goal === 'distance' || goal === 'climb', until = dated && raceOn ? toRace(raceOn, BIKE_WEEKS[1]) : null;
  async function fill(athlete: string) { const g = await knownGym(athlete); if (g.days.length >= 2) setDays(g.days.slice(0, 6)); if (g.level) setLevel(g.level); }
  const say = (t: string, v?: Record<string, number>) => tx(t, v), n = until?.weeks ?? weeks;
  const a = num(now), b = num(most), f = num(far), d = num(km), u = num(up), w = num(ftp);
  const asks: Ask[] = [
    { title: 'Your goal', hint: 'What do you want to work towards?', said: sum(tx(GOALS.find(([k]) => k === goal)![1]), goal === 'distance' && `${km} km`, dated && u != null && tx('{n} m of climbing', { n: u })),
      check: () => (goal === 'distance' && (d == null || d < 10 || d > 300) ? say('Fill in a distance between 10 and 300 km.') : dated && up.trim() && (u == null || u < 0 || u > 8000) ? say('Fill in the metres of climbing, at most 8000.') : null), body: <>
      <Pills label="Goal" list={GOALS.map(([k, l]) => [k, l] as const)} value={goal} onChange={setGoal} note={GOALS.find(([k]) => k === goal)![2]} />
      {goal === 'distance' && <Num label="Distance" value={km} onChange={setKm} unit="km" />}
      {dated && <Num label="Metres of climbing" value={up} onChange={setUp} unit="m" optional placeholder="800" />}
    </> },
    { title: 'When', hint: 'How long, and on which days?', said: sum(until ? tx('{n} weeks, until {b}', { n, b: long(raceOn) }) : tx('{n} weeks', { n }), dayNames(days, tx)),
      check: () => (days.length < 2 ? say('Choose at least two days.') : days.length > 6 ? say('Keep at least one day a week without training.')
        : until && until.weeks < BIKE_WEEKS[0] ? say(until.weeks < 1 ? 'Choose a date at least a week from now.' : 'Only {n} full weeks are left until then. This goal needs at least {m}.', { n: until.weeks, m: BIKE_WEEKS[0] }) : null), body: <>
      <DateWeeks label={dated ? 'Date of the tour' : null} on={raceOn} setOn={setRaceOn} until={until} lo={BIKE_WEEKS[0]} hi={BIKE_WEEKS[1]} weeks={weeks} setWeeks={setWeeks} />
      <fieldset><legend className="mb-1.5 text-sm font-semibold">{tx('Training days')}</legend><DayChips value={days} onChange={setDays} /></fieldset>
    </> },
    { title: 'Where you are now', hint: 'The program starts there, so it is not too hard and not too easy.', said: sum(tx(LEVELS[level - 1][1]), tx('{a} to {b} hours a week', { a: now, b: most }), tx('longest {x}', { x: `${far} km` })),
      check: () => (a == null || a < 0 || a > 30 || b == null || b < 1 || b > 30 ? say('Fill in how many hours a week you ride now, and how many you can at most.') : b < a ? say('The most hours a week cannot be less than what you ride now.')
        : f == null || f < 0 || f > 400 ? say('Fill in your longest ride in kilometres. Never ridden? Fill in 0.') : null), body: <>
      <Pills label="Level" list={LEVELS} value={level} onChange={setLevel} />
      <div className="flex flex-wrap gap-x-4 gap-y-5"><Num label="Riding now" value={now} onChange={setNow} unit="hours a week" /><Num label="At most" value={most} onChange={setMost} unit="hours a week" /><Num label="Longest ride now" value={far} onChange={setFar} unit="km" /></div>
    </> },
    { title: 'Where you ride', hint: 'The last questions. FTP is only needed if you ride with a power meter.', said: sum(tx(inside === 'in' ? 'On an indoor trainer' : 'Outside'), w != null ? `FTP ${w} watt` : tx('without FTP')),
      check: () => (ftp.trim() && (w == null || w < 60 || w > 500) ? say('An FTP is between 60 and 500 watts.') : null), body: <>
      <Pills label="Where" list={[['out', 'Outside'], ['in', 'On an indoor trainer']]} value={inside} onChange={setInside} />
      <div><Num label="FTP" value={ftp} onChange={setFtp} unit="watts" optional placeholder="200" /><p className="mt-1.5 text-xs text-muted">{tx('The power you can hold for an hour. Without it you go by feel.')}</p></div>
    </> },
  ];
  const flow = useFlow(asks, [hold(who, setWho), hold(goal, setGoal), hold(level, setLevel), hold(days, setDays), hold(weeks, setWeeks), hold(raceOn, setRaceOn), hold(km, setKm), hold(up, setUp), hold(now, setNow), hold(most, setMost), hold(far, setFar), hold(ftp, setFtp), hold(inside, setInside)]);
  function show(o: BikeInput, race: Made['race']) {
    flow.keep();
    const p = bikePlan(o);
    setInput(o); setMade((x) => ({ key: (x?.key ?? 0) + 1, p, days: o.days, race, info: { title: `Fietsen op maat: ${o.weeks} weken`, goal: 'cycling', kind: 'conditioning', level: [2, 3, 4][o.level - 1], description: [
      'Fietsschema op maat. Het volume stijgt met hoogstens 10 à 15% per week en elke vierde week is lichter. Ongeveer 80% van de tijd fiets je rustig.',
      o.ftp ? `Zones\n${WATT.map(([k, n]) => `${n} fietsen: ${Math.round((o.ftp! * BIKE_PCT[k][0]) / 500) * 5}–${Math.round((o.ftp! * BIKE_PCT[k][1]) / 500) * 5} watt`).join('\n')}` : '', 'Draag altijd een helm op de fiets.'] } }));
  }
  function make() {
    if (a == null || b == null || f == null) return;
    show({ goal, level, days, weeks: n, raceDay: until ? weekdayOf(raceOn) : null, now: a * 60, most: b * 60, longest: f, km: goal === 'distance' ? d : null, up: dated ? u : null, ftp: w, inside: inside === 'in' }, until ? { date: raceOn, start: until.start } : null);
  }
  const fits = made?.p.check.level === 'no' && input && !made.race ? insteadBike(input) : null;
  return (
    <MadeShell mode="bike" title="Cycling generator" intro="A plan of weeks for a tour, more power, climbing or your health, starting from what you ride now." flow={flow} make={make} who={who} setWho={setWho} onWho={fill} made={made} replaces={(g) => g === 'cycling'}
      ways={[...(fits ? [{ label: tx('Make it {n} weeks', { n: fits }), go: () => { setWeeks(fits); show({ ...input!, weeks: fits }, null); } }] : []), ...(input?.km && !fits ? [{ label: tx('First {goal}', { goal: `${Math.round(input.km * 0.6 / 5) * 5} km` }), go: () => { const k = Math.round((input.km! * 0.6) / 5) * 5; setKm(String(k)); show({ ...input, km: k }, made!.race); } }] : [])]} />
  );
}

'use client';
// Triathlon program: the distance, the days and hours, and what somebody can do now in each sport. Every week is written out:
// swimming, cycling, running, a ride with a run straight after it, and strength. A coach gets it as a program to check, change
// and assign; someone who trains on their own starts it straight away.
import { healthFirst } from '@/lib/health-first';
import { TextMorph } from '@/components/motion';
import { ZONE_NAME as ZONE, parseRaceTime, raceTime } from '@trainbord/core/running';
import { programStart } from '@trainbord/core/schedule';
import { TRI_DIST, TRI_HOURS, TRI_WEEKS, type Sport, type Terrain, type TriGoal, type TriInput, type TriPhase, type TriPlan, type Water, insteadTri, mss, parsePart, triPlan } from '@trainbord/core/triathlon';
import { prescription } from '@trainbord/core/workout';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { DateField } from '@/components/date-field';
import { GoalCheck, OwnRisk } from '@/components/goal-check';
import { ModeIcon } from '@/components/modes';
import { SaveLater } from '@/components/save-later';
import { ProgramStretch } from '@/components/program-stretch';
import { DayChips, FirstWeek } from '@/components/program-days';
import { type AthleteOption, isoDay, myAthletes } from '@/lib/data';
import { friendly } from '@/lib/errors';
import { dateLocale, useT } from '@/lib/i18n';
import { exName, exText } from '@/lib/i18n/exercises';
import { myAthleteId } from '@/lib/nutrition';
import { long, toRace, weekdayOf } from '@/lib/race-date';
import { useRole } from '@/lib/role';
import { type Known, clock, knownRunner } from '@/lib/running';
import { supabase, userId } from '@/lib/supabase';
import { saveTriPlan, triTitle } from '@/lib/triathlon';
import { type Ask, ForWhom, Stepped, dayNames, hold, sum, useFlow, keptAnswers } from './steps';

const GOALS: [TriGoal, string][] = [['sprint', 'Sprint'], ['quarter', 'Quarter'], ['olympic', 'Olympic'], ['half', 'Half'], ['full', 'Full']];
const LEVELS: [1 | 2 | 3, string][] = [[1, 'Recreational'], [2, 'Experienced'], [3, 'Competitive']];
const WEAK: [Sport | '', string][] = [['', 'None'], ['swim', 'Swimming'], ['bike', 'Cycling'], ['run', 'Running']];
const RACES: [string, string][] = [['', 'No recent result'], ['5000', '5 km'], ['10000', '10 km'], ['21097', 'Half marathon']];
const WATER: [Water, string][] = [['pool', 'Swimming pool'], ['lake', 'Lake or canal'], ['sea', 'Sea']];
const TERRAIN: [Terrain, string][] = [['flat', 'Flat'], ['hilly', 'Hilly'], ['mountain', 'Mountains']];
const SPORTS: [Sport, string][] = [['swim', 'Swimming'], ['bike', 'Cycling'], ['run', 'Running']];
const AIM: Record<TriGoal, Record<Sport, string>> = { sprint: { swim: '16:00', bike: '40:00', run: '27:00' }, quarter: { swim: '21:00', bike: '1:20', run: '55:00' }, olympic: { swim: '32:00', bike: '1:20', run: '55:00' }, half: { swim: '42:00', bike: '3:10', run: '2:05' }, full: { swim: '1:25', bike: '6:45', run: '4:40' } };   // examples
const SAY = { no: 'not achievable yet', tight: 'just achievable', ok: 'achievable', ample: 'well achievable' } as const;
const PHASE: Record<TriPhase, [string, string]> = {
  base: ['Base', 'Easy volume and technique. Little hard work.'], build: ['Build-up', 'Longer and harder, with rides you finish with a run.'], peak: ['Race-specific', 'At the pace of the race.'],
  taper: ['Tapering', 'Less training, so you start rested.'], race: ['Race week', 'Short and fresh, then the race.'],
};
const PARTS = [['bike', 'Cycling', 'bg-ink'], ['run', 'Running', 'bg-lane'], ['swim', 'Swimming', 'bg-turf'], ['strength', 'Strength', 'bg-line']] as const;
const BIKE_NAME: Record<string, string> = { easy: 'Easy', steady: 'Steady', race: 'Race pace', hard: 'Hard', sharp: 'Very hard' };
const DAY = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const pill = 'min-h-11 rounded-full border border-line px-4 text-sm hover:border-muted aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface';
const num = (v: string) => Number(v.trim().replace(',', '.') || NaN);
const swimTime = (v: string) => { const m = v.trim().match(/^(\d{1,2})[:.](\d{2})$/); return m && Number(m[2]) < 60 ? Number(m[1]) * 60 + Number(m[2]) : null; };

export function TriBuilder() {
  const tx = useT();
  const role = useRole();
  const router = useRouter();
  const forWho = useSearchParams().get('who') ?? '';   // straight from the intake: this client is already chosen
  const coach = role === 'coach';
  const [goal, setGoal] = useState<TriGoal>('sprint');
  const [level, setLevel] = useState<1 | 2 | 3>(1);
  const [raceOn, setRaceOn] = useState('');
  const [weeks, setWeeks] = useState(TRI_WEEKS.sprint[2]);
  const [days, setDays] = useState<number[]>([2, 4, 6]);
  const [hours, setHours] = useState(TRI_HOURS.sprint);
  const [now, setNow] = useState({ hours: '', swim: '', bike: '', run: '' });   // nothing filled in for them: it decides where the program starts
  const [water, setWater] = useState<Water>('lake');   // the course of the race
  const [upBike, setUpBike] = useState<Terrain>('flat');
  const [sex, setSex] = useState<string | null>(null);   // from the profile, for the speeds when there is no test
  const [upRun, setUpRun] = useState<Terrain>('flat');
  const [aim, setAim] = useState({ swim: '', bike: '', run: '' });   // a time for each part, as typed
  const [speed, setSpeed] = useState('');
  const [weak, setWeak] = useState<Sport | ''>('');
  const [gym, setGym] = useState(true);
  const [pool, setPool] = useState<number[]>([]);
  const [t400, setT400] = useState('');
  const [t200, setT200] = useState('');
  const [ftp, setFtp] = useState('');
  const [rest, setRest] = useState('');
  const [max, setMax] = useState('');
  const [guess, setGuess] = useState(false);   // the maximum is our estimate from the age
  const [race, setRace] = useState('');
  const [time, setTime] = useState('');
  const [clients, setClients] = useState<AthleteOption[]>([]);
  const [who, setWho] = useState('');
  const [plan, setPlan] = useState<{ o: TriInput; p: TriPlan; race: { date: string; start: string } | null } | null>(null);
  const [week, setWeek] = useState(1);
  const [start, setStart] = useState(isoDay(new Date()));
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState('');
  const [risk, setRisk] = useState(false);   // the goal is not achievable and they want to try anyway
  const [old, setOld] = useState<{ id: string; title: string }[]>([]);   // running and triathlon programs they started themselves: the new one takes their place

  function fill(k: Known) {
    setSex(k.sex);
    if (k.days.length >= 3) setDays(k.days);
    if (k.level) setLevel(k.level);
    setRest(k.hrRest ? String(k.hrRest) : ''); setMax(k.hrMax ? String(k.hrMax) : ''); setGuess(!!k.hrMax);
    const known = k.race && k.race.s !== 720 && RACES.some(([v]) => v === String(k.race!.m));
    setRace(known ? String(k.race!.m) : ''); setTime(known ? clock(Math.round(k.race!.s)) : '');
  }
  useEffect(() => {
    if (!role) return;
    let live = true;
    const back = !!keptAnswers();   // the answers of before stay as they are
    (async () => {
      try {
        if (role === 'coach') { const l = await myAthletes(); if (!live) return; setClients(l); if (!back && l.some((c) => c.athlete === forWho)) { setWho(forWho); fill(await knownRunner(forWho)); } }
        else {
          const [me, athlete] = await Promise.all([userId(), myAthleteId()]);
          const [k, m] = await Promise.all([knownRunner(athlete), supabase.from('plan_assignments').select('id, plans(title, goal)').eq('athlete_id', athlete).eq('status', 'active').eq('assigned_by', me)]);
          if (!live) return;
          setOld((m.data ?? []).filter((a) => ['running', 'triathlon'].includes((a.plans as { goal: string } | null)?.goal ?? '')).map((a) => ({ id: a.id, title: (a.plans as { title: string }).title })));
          if (!back) fill(k);
        }
      } catch { /* the form also works empty */ }
    })();
    return () => { live = false; };
  }, [role]);
  const [lo, hi, usual] = TRI_WEEKS[goal], until = raceOn ? toRace(raceOn, hi) : null, n = until?.weeks ?? weeks, nf = (x: number) => x.toLocaleString(dateLocale()), [ds, db, dr] = TRI_DIST[goal];
  const say = (t: string, v?: Record<string, string | number>) => tx(t, v);
  const h = num(now.hours), s = num(now.swim), b = num(now.bike), r = num(now.run), a = t400.trim() ? swimTime(t400) : null, c = t200.trim() ? swimTime(t200) : null;
  const aims = Object.fromEntries(SPORTS.map(([k]) => [k, aim[k].trim() ? parsePart(aim[k], k, goal) : null])) as Record<Sport, number | null>, wrong = SPORTS.find(([k]) => aim[k].trim() && !aims[k]);
  const kmh = speed.trim() ? num(speed) : null, w = ftp.trim() ? num(ftp) : null, restHr = rest ? Number(rest) : null, maxHr = max && (rest || !guess) ? Number(max) : null, ran = race ? parseRaceTime(time, Number(race)) : null;
  const tests = [a && c && 'Swimming test', kmh != null && 'Speed on the bike now', w != null && 'FTP on the bike', ran && 'Recent running result', restHr != null && maxHr != null && 'Heart rate'].filter((x): x is string => !!x);
  const asks: Ask[] = [
    { title: 'Your goal', hint: 'Which race, and how fast?', said: sum(tx(GOALS.find(([k]) => k === goal)![1]), ...SPORTS.map(([k, l]) => aims[k] && `${tx(l)} ${raceTime(aims[k])}`)),
      check: () => (wrong ? say('Check the time goal for {a}: fill it in as minutes or hours:minutes, for example {b}.', { a: tx(wrong[1]).toLowerCase(), b: AIM[goal][wrong[0]] }) : null), body: <>
          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold">{tx('Distance')}</legend>
            <div className="flex flex-wrap gap-1.5">{GOALS.map(([k, l]) => <button key={k} type="button" aria-pressed={goal === k} onClick={() => { setGoal(k); setWeeks(TRI_WEEKS[k][2]); setHours(TRI_HOURS[k]); if (k !== goal) setAim({ swim: '', bike: '', run: '' }); }} className={pill}>{tx(l)}</button>)}</div>
            <p aria-live="polite" className="mt-3 rounded-md bg-raised px-3 py-2.5 text-sm">{tx('{a} swimming, {b} km cycling, {c} km running', { a: ds < 1000 ? `${ds} m` : `${nf(ds / 1000)} km`, b: db, c: nf(dr) })}</p>
          </fieldset>
          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold">{tx('The course of the race')}</legend>
            {([['Swimming', WATER, water, setWater], ['Cycling', TERRAIN, upBike, setUpBike], ['Running', TERRAIN.slice(0, 2), upRun, setUpRun]] as [string, [string, string][], string, (v: never) => void][]).map(([l, list, v, set]) => (
              <div key={l} role="group" aria-label={tx(l)} className="mt-2.5 first-of-type:mt-0"><p className="mb-1 text-xs text-muted">{tx(l)}</p>
                <div className="flex flex-wrap gap-1.5">{list.map(([k, n]) => <button key={k} type="button" aria-pressed={v === k} onClick={() => set(k as never)} className={pill}>{tx(n)}</button>)}</div></div>
            ))}
            <p className="mt-2 text-xs text-muted">{tx('You find this on the website of the race. With hills you also train uphill, with open water you practise that too.')}</p>
          </fieldset>
          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold">{tx('Time goal for each part')} <span className="font-normal text-muted">{tx('(optional)')}</span></legend>
            <div className="grid grid-cols-3 gap-2">{SPORTS.map(([k, l]) => <label key={k}><span className="mb-1 block text-xs text-muted">{tx(l)}</span><input value={aim[k]} onChange={(e) => setAim({ ...aim, [k]: e.target.value })} placeholder={AIM[goal][k]} autoComplete="off" className="field min-w-0 tabular-nums" /></label>)}</div>
            <p className="mt-1.5 text-xs text-muted">{SPORTS.some(([k]) => aim[k].trim()) ? tx('To see whether it is realistic, fill in the swimming test, the speed on the bike and a running result in the last step.') : tx('Leave it empty if finishing is the goal.')}</p>
          </fieldset>
    </> },
    { title: 'When', hint: 'How long, and on which days?', said: sum(until ? tx('{n} weeks, race on {b}', { n, b: long(raceOn) }) : tx('{n} weeks', { n }), dayNames(days, tx), tx('at most {n} hours a week', { n: hours })),
      check: () => (days.length < 3 ? say('Choose at least three days: one for each sport.')
        : until && until.weeks < lo ? say(until.weeks < 1 ? 'Choose a race date at least a week from now.' : 'Only {n} full weeks are left until the race. This goal needs at least {m}.', { n: until.weeks, m: lo }) : null), body: <>
          <label className="block"><span className="mb-1.5 block text-sm font-semibold">{tx('Race date')} <span className="font-normal text-muted">{tx('(optional)')}</span></span>
            <input type="date" value={raceOn} min={isoDay(new Date())} onChange={(e) => setRaceOn(e.target.value)} className="field max-w-[260px]" />
            <span className="mt-1.5 block text-xs text-muted">{until && until.weeks >= lo ? tx('{n} weeks, from {a} until the race on {b}.', { n: until.weeks, a: long(until.start), b: long(raceOn) }) : tx('The program then ends exactly on that day, with a taper before it.')}</span>
          </label>
          {!until && <label className="block"><span className="mb-1.5 block text-sm font-semibold">{tx('Number of weeks')}</span>
            <select value={weeks} onChange={(e) => setWeeks(Number(e.target.value))} className="field max-w-[260px]">{Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).map((n) => <option key={n} value={n}>{tx('{n} weeks', { n })}{n === usual ? ` · ${tx('usual')}` : ''}</option>)}</select>
          </label>}
          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold">{tx('Training days')}</legend>
            <DayChips value={days} onChange={setDays} />
            <p className="mt-1.5 text-xs text-muted">{tx('With many hours, some days get two short workouts.')}</p>
          </fieldset>
          <label className="block"><span className="mb-1.5 block text-sm font-semibold">{tx('Hours a week at most')}</span>
            <select value={hours} onChange={(e) => setHours(Number(e.target.value))} className="field max-w-[260px]">{Array.from({ length: 14 }, (_, i) => i + 3).map((n) => <option key={n} value={n}>{tx('{n} hours', { n })}{n === TRI_HOURS[goal] ? ` · ${tx('usual')}` : ''}</option>)}</select>
            <span className="mt-1.5 block text-xs text-muted">{tx('The program starts from what you do now and grows towards this.')}</span>
          </label>
    </> },
    { title: 'Where you are now', hint: 'The program starts there, so it is not too hard and not too easy.', said: sum(tx(LEVELS[level - 1][1]), `${now.hours} ${tx('hours a week')}`, `${tx('Swimming')} ${now.swim} m`, `${tx('Cycling')} ${now.bike} km`, `${tx('Running')} ${now.run} km`),
      check: () => (![h, s, b, r].every((x) => x >= 0) ? say('Fill in what you can do now: hours a week and the longest distance in each sport. Never done it? Then fill in 0.')
        : h > 25 || s > 10000 || b > 300 || r > 60 ? say('Check what you can do now: swimming is in metres, cycling and running in kilometres.') : null), body: <>
          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold">{coach ? tx('What your client can do now') : tx('What you can do now')}</legend>
            <div className="grid grid-cols-2 gap-3">
              {([['hours', 'Training a week', 'hours', '3'], ['swim', 'Longest swim', 'm', '400'], ['bike', 'Longest ride', 'km', '30'], ['run', 'Longest run', 'km', '5']] as const).map(([k, l, u, eg]) => (
                <label key={k}><span className="mb-1 block text-xs text-muted">{tx(l)}</span><span className="flex items-center gap-2"><input value={now[k]} onChange={(e) => setNow({ ...now, [k]: e.target.value })} inputMode="decimal" placeholder={eg} autoComplete="off" className="field min-w-0" /><span className="shrink-0 text-sm">{u === 'hours' ? tx('hours') : u}</span></span></label>
              ))}
            </div>
            <p className="mt-1.5 text-xs text-muted">{tx('Without stopping, in the last four weeks. Be honest: the program starts there.')}</p>
          </fieldset>
          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold">{tx('Level')}</legend>
            <div className="flex flex-wrap gap-1.5">{LEVELS.map(([k, l]) => <button key={k} type="button" aria-pressed={level === k} onClick={() => setLevel(k)} className={pill}>{tx(l)}</button>)}</div>
          </fieldset>
          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold">{tx('Weakest sport')}</legend>
            <div className="flex flex-wrap gap-1.5">{WEAK.map(([k, l]) => <button key={k} type="button" aria-pressed={weak === k} onClick={() => setWeak(k)} className={pill}>{tx(l)}</button>)}</div>
            <p className="mt-1.5 text-xs text-muted">{tx('That sport gets more time and comes first.')}</p>
          </fieldset>
    </> },
    { title: 'Strength and tests', hint: 'The last questions, all optional. With a test you get your own paces.', said: sum(tx(gym ? 'with strength' : 'without strength'), pool.length > 0 && `${tx('Swimming')}: ${dayNames(pool, tx)}`, tests.length ? tests.map((t) => tx(t)).join(', ') : tx('no tests')),
      check: () => {
        if ((t400.trim() || t200.trim()) && !(a && c)) return say('Fill in both swimming times as minutes:seconds, for example 8:20 and 3:50.');
        if (kmh != null && !(kmh >= 12 && kmh <= 50)) return say('Check the speed on the bike: it is usually between 20 and 40 km per hour.');
        if (w != null && !(w >= 60 && w <= 500)) return say('Check the FTP: it is usually between 100 and 350 watts.');
        if (race && !ran) return say('Fill in the time as minutes:seconds, for example 27:30.');
        if ((restHr == null) !== (maxHr == null)) return say('For heart rate zones we need both: resting and maximum heart rate. Or leave both empty.');
        if (restHr != null && maxHr != null && !(restHr >= 30 && restHr <= 110 && maxHr >= 120 && maxHr <= 230 && maxHr - restHr >= 40)) return say('Check the heart rates: resting is usually 40 to 80, maximum 150 to 210.');
        return null;
      }, body: <>
          <label className="flex min-h-11 items-start gap-3"><input type="checkbox" checked={gym} onChange={(e) => setGym(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-[var(--ink)]" />
            <span className="text-sm"><span className="block font-semibold">{tx('One strength workout a week')}</span><span className="text-muted">{tx('35 to 45 minutes with dumbbells, not in the last weeks before the race.')}</span></span></label>
              <fieldset>
                <legend className="mb-1.5 text-sm font-semibold">{tx('Days you can swim')}</legend>
                <DayChips value={pool} onChange={setPool} />
                <p className="mt-1.5 text-xs text-muted">{tx('Leave this empty if every day is possible.')}</p>
              </fieldset>
              <fieldset>
                <legend className="mb-1.5 text-sm font-semibold">{tx('Swimming test')}</legend>
                <div className="grid grid-cols-2 gap-3">
                  <label><span className="mb-1 block text-xs text-muted">{tx('Time on 400 m')}</span><input value={t400} onChange={(e) => setT400(e.target.value)} placeholder="8:20" autoComplete="off" className="field" /></label>
                  <label><span className="mb-1 block text-xs text-muted">{tx('Time on 200 m')}</span><input value={t200} onChange={(e) => setT200(e.target.value)} placeholder="3:50" autoComplete="off" className="field" /></label>
                </div>
                <p className="mt-1.5 text-xs text-muted">{tx('Swim both as fast as you can, with 10 minutes of rest in between. Then you get your own swimming pace.')}</p>
              </fieldset>
              <label className="block"><span className="mb-1.5 block text-sm font-semibold">{tx('Speed on the bike now')}</span>
                <span className="flex items-center gap-2"><input value={speed} onChange={(e) => setSpeed(e.target.value)} inputMode="decimal" placeholder="28" className="field w-28" /><span className="text-sm">{tx('km per hour')}</span></span>
                <span className="mt-1.5 block text-xs text-muted">{tx('The average over 20 to 40 km, ridden hard on flat roads.')}</span>
              </label>
              <label className="block"><span className="mb-1.5 block text-sm font-semibold">{tx('FTP on the bike')}</span>
                <span className="flex items-center gap-2"><input value={ftp} onChange={(e) => setFtp(e.target.value)} inputMode="numeric" placeholder="200" className="field w-28" /><span className="text-sm">watt</span></span>
                <span className="mt-1.5 block text-xs text-muted">{tx('Only with a power meter: 95% of your average power over 20 minutes as hard as you can.')}</span>
              </label>
              <fieldset>
                <legend className="mb-1.5 text-sm font-semibold">{tx('Recent running result')}</legend>
                <div className="grid grid-cols-2 gap-3">
                  <select aria-label={tx('Distance')} value={race} onChange={(e) => { setRace(e.target.value); setTime(''); }} className={`field ${race ? '' : 'col-span-2'}`}>{RACES.map(([v, l]) => <option key={v} value={v}>{tx(l)}</option>)}</select>
                  {race && <input aria-label={tx('Time')} value={time} onChange={(e) => setTime(e.target.value)} placeholder={race === '21097' ? '1:55' : race === '10000' ? '55:00' : '27:30'} className="field" />}
                </div>
              </fieldset>
              <fieldset>
                <legend className="mb-1.5 text-sm font-semibold">{tx('Heart rate')}</legend>
                <div className="grid grid-cols-2 gap-3">
                  <label><span className="mb-1 block text-xs text-muted">{tx('At rest')}</span><input type="number" inputMode="numeric" value={rest} onChange={(e) => setRest(e.target.value)} placeholder="60" className="field" /></label>
                  <label><span className="mb-1 block text-xs text-muted">{tx('Maximum')}</span><input type="number" inputMode="numeric" value={max} onChange={(e) => { setMax(e.target.value); setGuess(false); }} placeholder="185" className="field" /></label>
                </div>
              </fieldset>
    </> },
  ];
  const flow = useFlow(asks, [hold(who, setWho), hold(goal, setGoal), hold(level, setLevel), hold(raceOn, setRaceOn), hold(weeks, setWeeks), hold(days, setDays), hold(hours, setHours), hold(now, setNow), hold(water, setWater), hold(upBike, setUpBike), hold(upRun, setUpRun), hold(sex, setSex), hold(aim, setAim), hold(speed, setSpeed), hold(weak, setWeak), hold(gym, setGym), hold(pool, setPool), hold(t400, setT400), hold(t200, setT200), hold(ftp, setFtp), hold(rest, setRest), hold(max, setMax), hold(guess, setGuess), hold(race, setRace), hold(time, setTime)]);
  async function pick(id: string) {
    setWho(id); flow.setError(''); setSex(null);
    if (id) try { fill(await knownRunner(id)); } catch (e) { flow.setError(friendly(e)); }
  }
  function make() {
    show({ goal, level, weeks: n, days, hours, now: { minutes: h * 60, swim: s, bike: b, run: r }, weak: weak || null, strength: gym, swimDays: pool.length ? pool : null,
      swimTest: a && c ? { t400: a, t200: c } : null, ftp: w, hrRest: restHr, hrMax: maxHr, race: ran ? { m: Number(race), s: ran } : null, raceDay: until ? weekdayOf(raceOn) : null,
      water, hills: { bike: upBike, run: upRun }, speed: kmh, aim: aims, sex }, until ? { date: raceOn, start: until.start } : null);
  }
  function show(o: TriInput, on: { date: string; start: string } | null) {
    setPlan({ o, p: triPlan(o), race: on }); setWeek(1); setRisk(false); setFailed('');
    flow.keep();
  }

  // not achievable: what does work, one tap away. The form follows.
  const no = plan?.p.check.level === 'no';
  const other = useMemo(() => (plan?.p.check.level === 'no' ? insteadTri(plan.o, !!plan.race) : null), [plan]);
  const name = (g: TriGoal) => tx(GOALS.find(([k]) => k === g)![1]);
  const ways: { label: string; go: () => void }[] = [];
  if (plan && other) {
    const { o, p, race: on } = plan, over = SPORTS.filter(([k]) => p.parts[k].level === 'no');
    if (over.length && p.check.distance !== 'no') ways.push({ label: tx('Take the times that are achievable'), go: () => {
      const to = Object.fromEntries(over.map(([k]) => { const c = p.parts[k].can!, step = c >= 3600 ? 60 : 30; return [k, Math.ceil(c / step) * step]; }));
      setAim({ ...aim, ...Object.fromEntries(Object.entries(to).map(([k, x]) => [k, raceTime(x)])) }); show({ ...o, aim: { ...o.aim, ...to } }, on); } });
    if (other.weeks) ways.push({ label: tx('Make it {n} weeks', { n: other.weeks }), go: () => { setWeeks(other.weeks!); show({ ...o, weeks: other.weeks! }, on); } });
    if (other.hours) ways.push({ label: tx('Go up to {n} hours a week', { n: other.hours }), go: () => { setHours(other.hours!); show({ ...o, hours: other.hours! }, on); } });
    if (other.goal) ways.push({ label: tx('First {goal}', { goal: name(other.goal) }), go: () => {
      const g = other.goal!, d = on ? toRace(on.date, TRI_WEEKS[g][1]) : null, n = d?.weeks ?? Math.min(o.weeks, TRI_WEEKS[g][1]);
      setGoal(g); setWeeks(n); setAim({ swim: '', bike: '', run: '' }); show({ ...o, goal: g, weeks: n, aim: {} }, on && d ? { date: on.date, start: d.start } : on); } });
  }

  const slots = useMemo(() => plan?.p.weeks.flatMap((w) => w.sessions.map((s, i) => ({ id: `${w.week}-${i}`, week: w.week, day: s.day, position: i }))) ?? [], [plan]);
  const used = [...new Set([...(plan?.o.days ?? []), ...slots.map((s) => s.day)])].sort((a, b) => a - b);   // the race can be on a day of its own
  async function save(now = true) {
    if (!plan || (no && !risk)) return;
    setBusy(true); setFailed('');
    try {
      if (!coach && now && !(await healthFirst())) return setBusy(false);
      const first = clients.find((c) => c.athlete === who)?.name.split(' ')[0] ?? '';
      const id = await saveTriPlan(plan.o, plan.p, triTitle(plan.o, first), plan.race, no);
      if (coach) return router.push(`/app/programs/edit?id=${id}${plan.race ? `&start=${plan.race.start}` : ''}`);
      if (!now) return router.push(`/app/programs/view?id=${id}&saved=1`);
      const athlete = await myAthleteId();
      const { data, error } = await supabase.from('plan_assignments').insert({ plan_id: id, athlete_id: athlete, start_date: plan.race?.start ?? programStart(start, slots, used), days: used }).select('id').single();
      if (error || !data) { await supabase.from('plans').delete().eq('id', id); throw new Error(tx('The program could not be started. Check your connection and try again.')); }
      for (const a of old) await supabase.from('plan_assignments').update({ status: 'cancelled' }).eq('id', a.id);
      router.push(`/app/program?a=${data.id}`);
    } catch (e) { setFailed(friendly(e)); setBusy(false); }
  }

  const [one, ...later] = asks, client = clients.find((c) => c.athlete === who)?.name;
  const steps = [{ ...one, said: sum(client, one.said), body: <>{coach && clients.length > 0 && <ForWhom clients={clients} who={who} onPick={pick} note="Days, heart rate and running tests are filled in from the profile." />}{one.body}</> }, ...later];

  if (!role) return <p className="text-muted">{tx('Loading…')}</p>;
  const untold = !!plan && SPORTS.some(([k]) => plan.p.parts[k].aim && !plan.p.parts[k].level);   // a time goal nobody can judge without a test
  const about = (n: number) => { const to = n >= 3600 ? 60 : 15; return raceTime(Math.round(n / to) * to); };   // an estimate is not worth seconds
  const hm = (m: number) => (m >= 60 ? `${Math.floor(m / 60)} ${tx('h')}${m % 60 ? ` ${String(m % 60).padStart(2, '0')}` : ''}` : `${m} min`);
  const shown = plan?.p.weeks.find((w) => w.week === week), top = plan ? Math.max(...plan.p.weeks.map((w) => w.minutes)) : 1;
  const hr = plan?.p.runZones.some((z) => z.hr), pace = plan?.p.runZones.some((z) => z.pace), watts = plan?.p.bikeZones.some((z) => z.watt);

  return (
    <>
      <title>{tx('Triathlon generator · Trainbord')}</title>
      <Link href={coach ? '/app/generator' : '/app/programs'} className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline">{coach ? tx('← Generator') : tx('← All programs')}</Link>
      <div className="mt-3 flex items-center gap-3"><ModeIcon k="tri" /><h1 className="text-[clamp(32px,4vw,44px)]">{tx('Triathlon generator')}</h1></div>
      <p className="mt-2 max-w-[60ch] text-muted">{coach ? tx('Fill this in with your client. You get every week written out, and you can still change everything before you assign it.') : tx('Answer a few questions and get every week written out, on your own days.')}</p>

      <Stepped flow={flow} steps={steps} make={make}>
        <section id="tri-plan" aria-label={tx('Program')} className="min-w-0 scroll-mt-20">
          {!plan ? <p className="rounded-lg border border-dashed border-line p-6 text-sm text-muted">{tx('Your program appears here. Nothing is saved until you say so.')}</p> : (
            <>
              <h2 className="text-3xl">{exText(triTitle(plan.o))}</h2>
              <GoalCheck level={plan.p.check.level} title={no ? (plan.p.check.distance === 'no' ? tx('Not achievable this way') : tx('The time goal is not achievable yet')) : untold ? (plan.p.check.level === 'tight' ? tx('The distance is just achievable') : plan.p.check.level === 'ok' ? tx('The distance is achievable') : tx('The distance is well achievable')) : plan.p.check.level === 'tight' ? tx('Just achievable') : plan.p.check.level === 'ok' ? tx('Achievable') : tx('Well achievable')} coach={coach} instead={ways}
                reasons={[...(no && plan.p.check.distance !== 'no' ? [tx('The distance itself works out, the times do not. In the table you see what is realistic.')] : []), ...plan.p.check.reasons.map((r) => tx(r.k, r.v && Object.fromEntries(Object.entries(r.v).map(([k, x]) => [k, x.toLocaleString(dateLocale())]))))]} small={tx('An estimate: sleep, heat, the course and the day itself count too.')} />
              {plan.p.warnings.map((w) => <p key={w.k} className="mt-3 rounded-md border border-volt/60 bg-raised px-4 py-3 text-sm">{tx(w.k, w.v)}</p>)}

              {SPORTS.some(([k]) => plan.p.parts[k].now || plan.p.parts[k].aim) && (
                <>
                  <h3 className="mt-6 text-lg font-semibold">{tx('Times on this course')}</h3>
                  <table className="mt-2 w-full text-sm">
                    <thead><tr className="border-b border-line text-left text-muted"><th className="py-2 pr-2 font-normal"><span className="sr-only">{tx('Part')}</span></th><th className="px-2 py-2 text-right font-normal">{tx('Now')}</th><th className="px-2 py-2 text-right font-normal">{tx('After the program')}</th><th className="py-2 pl-2 text-right font-normal">{tx('Goal')}</th></tr></thead>
                    <tbody className="divide-y divide-line">{SPORTS.map(([k, l]) => { const x = plan.p.parts[k]; return (
                      <tr key={k} className="align-top"><th scope="row" className="py-2.5 pr-2 text-left font-medium">{tx(l)}</th><td className="whitespace-nowrap px-1 py-2.5 text-right tabular-nums text-muted">{x.now ? `± ${about(x.now)}` : '–'}</td><td className="whitespace-nowrap px-1 py-2.5 text-right tabular-nums">{x.can ? `± ${about(x.can)}` : '–'}</td>
                        <td className="py-2.5 pl-2 text-right tabular-nums"><span className="font-semibold">{x.aim ? raceTime(x.aim) : '–'}</span>{x.aim ? <span className={`block text-xs ${x.level === 'no' ? 'font-semibold text-danger' : 'text-muted'}`}>{x.level ? tx(SAY[x.level]) : tx('not known: a test is missing')}</span> : null}</td></tr>); })}</tbody>
                  </table>
                  {SPORTS.every(([k]) => plan.p.parts[k].aim) && <p className="mt-2 text-sm">{tx('Together {t}, plus the time to change over.', { t: raceTime(SPORTS.reduce((a, [k]) => a + plan.p.parts[k].aim!, 0)) })}</p>}
                  <p className="mt-2 text-xs text-muted">{tx('A rough estimate for the course you chose. Wind, waves, the steepness and the exact distance can change it by minutes. Always look at the course of the race itself.')}</p>
                </>
              )}
              <h3 className="mt-6 text-lg font-semibold">{tx('Time per week')}</h3>
              <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">{PARTS.filter(([k]) => plan.p.weeks.some((w) => w.by[k])).map(([k, l, c]) => <li key={k} className="flex items-center gap-1.5"><span className={`size-3 rounded-sm ${c}`} aria-hidden="true" />{tx(l)}</li>)}</ul>
              <div role="group" aria-label={tx('Week')} className="mt-3 flex h-44 items-end gap-1">
                {plan.p.weeks.map((w) => (
                  <button key={w.week} type="button" aria-pressed={w.week === week} onClick={() => setWeek(w.week)} aria-label={tx('Week {a}: {b} min', { a: w.week, b: w.minutes })} className="group flex h-full min-w-0 flex-1 flex-col justify-end">
                    <span className={`flex flex-col-reverse gap-px overflow-hidden rounded-t-sm ${w.week === week ? '' : 'opacity-55 group-hover:opacity-100'}`} style={{ height: `${Math.max(6, (w.minutes / top) * 100)}%` }}>
                      {PARTS.map(([k, , c]) => (w.by[k] ? <span key={k} className={`block min-h-0 ${c}`} style={{ flexGrow: w.by[k], flexBasis: 0 }} /> : null))}
                    </span>
                    <span className={`mt-1 block text-center text-xs tabular-nums ${plan.p.weeks.length > 20 ? 'max-sm:text-[9px]' : ''} ${w.week === week ? 'font-semibold' : 'text-muted'}`}>{w.week}</span>
                  </button>
                ))}
              </div>
              {shown && (
                <>
                  <p className="mt-4"><span className="font-semibold">{tx('Week {a}', { a: shown.week })}</span> <span className="text-muted">· {hm(shown.minutes)}{shown.phase === 'race' ? ` + ${tx('race')}` : ''}{shown.light ? ` · ${tx('lighter week')}` : ''}</span></p>
                  <p className="text-sm text-muted">{PARTS.filter(([k]) => shown.by[k]).map(([k, l]) => `${tx(l)} ${hm(shown.by[k])}`).join(' · ')}</p>
                  <p className="mt-2 text-sm"><span className="font-semibold">{tx(PHASE[shown.phase][0])}:</span> {tx(PHASE[shown.phase][1])}</p>
                  <ul className="mt-3 divide-y divide-line rounded-lg border border-line bg-surface">
                    {shown.sessions.map((s, i) => (
                      <li key={i} className="px-4 py-4 sm:px-5">
                        <div className="flex items-baseline gap-3"><span className="w-8 shrink-0 text-sm text-muted">{s.day !== shown.sessions[i - 1]?.day ? tx(DAY[s.day - 1]) : ''}</span><span className="min-w-0 flex-1 font-semibold">{exText(s.title)}</span>{s.kind !== 'race' && !s.title.endsWith(` ${s.minutes} min`) && <span className="shrink-0 text-sm tabular-nums text-muted">{s.minutes} min</span>}</div>
                        <ol className="mt-2 space-y-2 sm:pl-11">
                          {s.items.map((it, j) => (
                            <li key={j} className="text-sm"><span className="font-medium">{exName(it.exercise_name)}</span>{it.sets && (it.reps_min || !/\d/.test(it.exercise_name)) ? <span className="tabular-nums text-muted"> · {prescription({ sets: it.sets, reps_min: it.reps_min, reps_max: it.reps_max, duration_s: it.duration_s })[0].value}</span> : it.pace_s_per_km ? <span className="tabular-nums text-muted"> · {clock(it.pace_s_per_km)} /km</span> : null}
                              {it.notes && <span className="block text-muted">{exText(it.notes)}</span>}</li>
                          ))}
                        </ol>
                        {s.kind !== 'race' && <div className="mt-3 sm:pl-11"><ProgramStretch names={s.items.map((x) => x.exercise_name)} title={s.title} /></div>}
                      </li>
                    ))}
                  </ul>
                </>
              )}

              {(hr || pace || watts || plan.p.css) && (
                <details className="mt-6 rounded-lg border border-line bg-surface">
                  <summary className="cursor-pointer px-5 py-4 font-semibold">{tx('Training zones')}</summary>
                  <div className="space-y-4 border-t border-line px-5 py-4 text-sm">
                    {plan.p.css && <p><span className="font-semibold">{tx('Swimming')}:</span> {tx('a pace you can hold for long is {t} per 100 m.', { t: mss(plan.p.css) })}</p>}
                    {watts && <div><p className="font-semibold">{tx('Cycling')}</p><ul className="mt-1 divide-y divide-line">{plan.p.bikeZones.map((z) => <li key={z.k} className="flex gap-3 py-1.5"><span className="flex-1">{tx(BIKE_NAME[z.k])}</span><span className="text-muted">{z.pct} FTP</span><span className="w-28 text-right tabular-nums">{z.watt![0]}–{z.watt![1]} watt</span></li>)}</ul></div>}
                    {(hr || pace) && <div><p className="font-semibold">{tx('Running')}</p><ul className="mt-1 divide-y divide-line">{plan.p.runZones.map((z) => <li key={z.k} className="flex gap-3 py-1.5"><span className="flex-1">{tx(ZONE[z.k])}</span>{z.hr && <span className="tabular-nums text-muted">{z.hr[0] == null ? `< ${z.hr[1]}` : `${z.hr[0]}–${z.hr[1]}`}</span>}{z.pace && <span className="w-28 text-right tabular-nums">{raceTime(z.pace[0])}–{raceTime(z.pace[1])} /km</span>}</li>)}</ul></div>}
                    {hr && <p className="text-xs text-muted">{tx('These heart rates are for running. On the bike they are usually 5 to 10 beats lower.')}</p>}
                  </div>
                </details>
              )}

              <div className="mt-6 edge-light glow rounded-lg bg-ink p-5 text-ground">
                {plan.race && <p>{tx('{n} weeks, from {a} until the race on {b}.', { n: plan.p.weeks.length, a: long(plan.race.start), b: long(plan.race.date) })}</p>}
                {!coach && !plan.race && <><DateField label={tx('Start on')} value={start} min={isoDay(new Date())} onChange={setStart} dark />
                  <FirstWeek start={start} slots={slots} days={used} className="mt-3" /></>}
                {no && <OwnRisk ok={risk} onChange={setRisk} coach={coach} />}
                <div className="flex flex-wrap gap-x-3"><button type="button" onClick={() => save()} disabled={busy || (no && !risk)} className={`btn btn-volt ${coach && !plan.race ? '' : 'mt-4'}`}><TextMorph>{busy ? tx('Saving…') : coach ? tx('Save and check the program') : tx('Start this program')}</TextMorph></button>{!coach && !plan.race && <SaveLater busy={busy} disabled={no && !risk} onSave={() => save(false)} />}</div>
                <p className="mt-3 text-sm text-ground/70">{!coach && old.length > 0 && `${tx('This replaces {a}.', { a: old.map((x) => exText(x.title)).join(' + ') })} `}{coach ? tx('You go to the program, where you can change every workout and assign it to a client.') : tx('Every workout is put on its own day in your calendar. You can move one to another day yourself.')}</p>
                {failed && <p role="alert" className="mt-2 text-sm text-volt">{failed}</p>}
              </div>
            </>
          )}
        </section>
      </Stepped>
    </>
  );
}

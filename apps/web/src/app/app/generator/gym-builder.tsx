'use client';
// Program generator: choose a goal and a number of weeks, see every workout of every week, and save it. A coach gets it
// as a program to check, change and assign; someone who trains on their own starts it straight away.
import { healthFirst } from '@/lib/health-first';
import { TextMorph } from '@/components/motion';
import { type Begin, type Gear, type GymGoal, type GymInput, type GymPlan, GYM_WEEKS, OWN_START, canTest, gymPlan, phasesWith } from '@trainbord/core/strength-plan';
import type { Room } from '@trainbord/core/sprint';
import { gymCheck, insteadGym } from '@trainbord/core/gym-check';
import { programStart } from '@trainbord/core/schedule';
import { prescription } from '@trainbord/core/workout';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { DateField } from '@/components/date-field';
import { ExerciseInfo } from '@/components/exercise-info';
import { GoalCheck, OwnRisk } from '@/components/goal-check';
import { ModeIcon } from '@/components/modes';
import { SaveLater } from '@/components/save-later';
import { ProgramStretch } from '@/components/program-stretch';
import { PhasePlan } from '@/components/phase-plan';
import { DayChips, FirstWeek, TimeChips } from '@/components/program-days';
import { type AthleteOption, isoDay, myAthletes } from '@/lib/data';
import { friendly } from '@/lib/errors';
import { INJURIES } from '@/lib/generator';
import { type KnownGym, gymTitle, knownBegin, knownGym, replaces, saveGymPlan } from '@/lib/gym';
import { dateLocale, useT } from '@/lib/i18n';
import { exName, exText } from '@/lib/i18n/exercises';
import { myAthleteId } from '@/lib/nutrition';
import { MaterialPick, gearLabel } from '@/components/material-pick';
import { useRole } from '@/lib/role';
import { long } from '@/lib/race-date';
import { supabase, userId } from '@/lib/supabase';
import { type Ask, ForWhom, Stepped, dayNames, hold, sum, useFlow, keptAnswers } from './steps';

type Goal = [GymGoal, string, string];
const GOALS: [string, Goal[]][] = [
  ['General', [['fit', 'Get fitter', 'Stronger and fitter in general, the whole body.'], ['cardio', 'Better fitness', 'Strength training with longer intervals at the end, for heart and lungs.'],
    ['restart', 'Getting back into it', 'After a break: light and calm for the first weeks, then build up.'], ['senior', 'Fit and strong from 55', 'Strength and balance, never to the limit.']]],
  ['Body', [['fat_loss', 'Lose weight', 'Strength training with a short piece of intervals at the end. What you eat counts most.'], ['athletic', 'Athletic build', 'Muscular, explosive and fit, like an athlete. Heavy lifts, jumps, throws, carries and short conditioning. No machines.'], ['muscle', 'Build muscle', 'More sets per muscle, with weights that become heavier.'],
    ['glutes', 'Glutes and legs', 'Two or three days for glutes and legs, the upper body stays in it.'], ['upper', 'Chest, back and arms', 'More work for the upper body, the legs stay in it.'],
    ['core', 'Strong core', 'The whole body, with three core exercises in every workout.'], ['posture', 'Better posture', 'More work for the upper back and shoulders, and a supple spine.']]],
  ['Strength and sport', [['strength', 'Get stronger', 'Works towards heavy sets of 3 to 5 reps on the big lifts.'], ['power', 'Become more explosive', 'First strength, then heavy lifts together with jumps and throws.'], ['jump', 'Jump higher', 'First learn to land, then strong legs and jumps that get harder step by step.'],
    ['speed', 'Get faster', 'Short sprints with a full rest, strong legs and hamstrings that can take it. First your start, then your top speed.'], ['speed_jump', 'Faster and higher', 'Sprints and jumps together, a little less of each. For football, basketball, volleyball and more.'],
    ['runner', 'Strength for runners', 'Legs, calves and core, with small jumps. Next to your running.'], ['cyclist', 'Strength for cyclists', 'Strong legs and a stable core. Next to your cycling.'],
    ['team_sport', 'Strength for team sports', 'Legs, hamstrings and groin, with jumps. For football, basketball, volleyball and more.'], ['hyrox', 'Strength for Hyrox', 'Strength with running and race stations at the end.']]],
];
const ALL = GOALS.flatMap(([, l]) => l);
const LEVELS: [1 | 2 | 3, string][] = [[1, 'Beginner'], [2, 'Intermediate'], [3, 'Advanced']];
const DAY = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const RACES: GymGoal[] = ['hyrox', 'runner', 'cyclist'];   // goals with a race date
const ROOM: [Room | 0, string][] = [[60, '60 m or more'], [40, 'About 40 m'], [20, 'About 20 m'], [0, 'Nowhere']];   // for sprints: a straight line, room to slow down included
const pill = 'min-h-11 rounded-full border border-line px-4 text-sm hover:border-muted aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface';

export function GymBuilder() {
  const tx = useT();
  const role = useRole();
  const router = useRouter();
  const forWho = useSearchParams().get('who') ?? '';   // straight from the intake: this client is already chosen
  const q = useSearchParams(), asked = q.get('goal') as GymGoal | null, up = q.get('up') === '1' ? 1 : 0;   // from the evaluation: the next cycle, one level higher when it was too easy
  const coach = role === 'coach';
  const [goal, setGoal] = useState<GymGoal>(ALL.some(([k]) => k === asked) ? asked! : 'fit');
  const [level, setLevel] = useState<1 | 2 | 3>(1);
  const [weeks, setWeeks] = useState(12);
  const [days, setDays] = useState<number[]>([1, 3, 5]);
  const [minutes, setMinutes] = useState(60);
  const [gear, setGear] = useState<Gear[]>(['gym']);
  const [injuries, setInjuries] = useState('');
  const [mine, setMine] = useState<string | null>(null);   // the athlete who makes a program for themselves
  const [sex, setSex] = useState<string | null>(null);   // from the profile: which version of an exercise fits
  const [limits, setLimits] = useState('');   // what the profile says, in their own words
  const [begin, setBegin] = useState<Begin | null>(null);   // null: the level decides
  const [before, setBefore] = useState<Awaited<ReturnType<typeof knownBegin>>>(null);   // what the workouts of the last months say about it
  const [test, setTest] = useState(true);   // strength: a test in the last week
  const [clients, setClients] = useState<AthleteOption[]>([]);
  const [who, setWho] = useState('');
  const [plan, setPlan] = useState<{ o: GymInput; p: GymPlan; race: string; runKm: number | null } | null>(null);
  const [week, setWeek] = useState(1);
  const [start, setStart] = useState(isoDay(new Date()));
  const [busy, setBusy] = useState(false);
  const [info, setInfo] = useState('');
  const [failed, setFailed] = useState('');
  const [raceOn, setRaceOn] = useState('');   // race goals: the date, and for Hyrox the longest run now
  const [runKm, setRunKm] = useState('');
  const [room, setRoom] = useState<Room | 0 | null>(null);   // speed: how many metres there are to sprint
  const [risk, setRisk] = useState(false);   // the goal is not achievable and they want to try anyway
  const [old, setOld] = useState<{ id: string; title: string; goal: string }[]>([]);   // gym programs they started themselves: the new one takes their place

  function fill(k: KnownGym) {
    if (k.days.length >= 2) setDays(k.days.slice(0, 6));
    if (k.level || up) setLevel(Math.min(3, (k.level ?? 1) + up) as 1 | 2 | 3);
    if (k.minutes) setMinutes(k.minutes);
    if (k.gear) setGear(k.gear.includes('gym') ? ['gym'] : k.gear);
    setLimits(k.limitations); setSex(k.sex);
  }
  // proposes the start; a choice made by hand comes after it
  const history = async (athlete: string, keep = false) => { const h = await knownBegin(athlete, isoDay(new Date())).catch(() => null); setBefore(h); if (!keep) setBegin(h?.begin ?? null); };
  useEffect(() => {
    if (!role) return;
    let live = true;
    const back = !!keptAnswers();   // the answers of before stay as they are
    (async () => {
      try {
        if (role === 'coach') { const l = await myAthletes(); if (!live) return; setClients(l); if (!back && l.some((c) => c.athlete === forWho)) { setWho(forWho); fill(await knownGym(forWho)); void history(forWho); } }
        else {
          const [me, athlete] = await Promise.all([userId(), myAthleteId()]);
          const [k, m] = await Promise.all([knownGym(athlete), supabase.from('plan_assignments').select('id, plans(title, goal)').eq('athlete_id', athlete).eq('status', 'active').eq('assigned_by', me)]);
          if (!live) return;
          setMine(athlete);
          setOld((m.data ?? []).filter((a) => a.plans).map((a) => ({ id: a.id, ...(a.plans as { title: string; goal: string }) })));
          if (!back) fill(k);
          void history(athlete, back);
        }
      } catch { /* the form also works empty */ }
    })();
    return () => { live = false; };
  }, [role]);
  const gym = gear.includes('gym'), sprints = goal === 'speed' || goal === 'speed_jump', dated = RACES.includes(goal), km = goal === 'hyrox' && runKm ? Number(runKm.replace(',', '.')) : null;
  const asks: Ask[] = [
    { title: 'Your goal', hint: 'What do you want to work towards?', said: sum(tx(ALL.find(([k]) => k === goal)![1]), sprints && !!room && tx(ROOM.find(([k]) => k === room)![1])), check: () => (sprints && room == null ? tx('Choose how much room you have to sprint.') : sprints && !room ? tx('Without a place to sprint you cannot train your speed. Take Jump higher: that makes your legs explosive too.') : null), body: <>
          <fieldset>
            <legend className="text-sm font-semibold">{tx('Goal')}</legend>
            {GOALS.map(([g, list]) => (
              <div key={g} role="group" aria-label={tx(g)} className="mt-3">
                <p className="mb-1.5 text-sm text-muted">{tx(g)}</p>
                <div className="flex flex-wrap gap-1.5">{list.map(([k, l]) => <button key={k} type="button" aria-pressed={goal === k} onClick={() => setGoal(k)} className={pill}>{tx(l)}</button>)}</div>
              </div>
            ))}
            <p aria-live="polite" className="mt-3 rounded-md bg-raised px-3 py-2.5 text-sm">{tx(ALL.find(([k]) => k === goal)![2])}{goal === 'hyrox' && <> <Link href="/app/generator?m=hyroxplan" className="font-semibold underline underline-offset-4">{tx('With running and stations too? Take the Hyrox generator.')}</Link></>}</p>
          </fieldset>
          {sprints && <fieldset>
            <legend className="mb-1.5 text-sm font-semibold">{tx('Where can you sprint?')}</legend>
            <div className="flex flex-wrap gap-1.5">{ROOM.map(([k, l]) => <button key={k} type="button" aria-pressed={room === k} onClick={() => { setRoom(k); flow.setError(''); }} className={pill}>{tx(l)}</button>)}</div>
            <p className="mt-2 text-xs text-muted">{tx('In a straight line, with room to slow down. A pitch, a track, a sports hall or a quiet flat path.')}</p>
            {room === 0 && <div role="status" className="mt-3 rounded-md border border-volt/60 bg-raised px-4 py-3 text-sm"><p>{tx('Without a place to sprint you cannot train your speed. Take Jump higher: that makes your legs explosive too.')}</p><button type="button" onClick={() => { setGoal('jump'); flow.setError(''); }} className="btn btn-primary mt-3">{tx('Take Jump higher')}</button></div>}
          </fieldset>}
    </> },
    { title: 'When', hint: 'How long, and on which days?', said: sum(tx('{n} weeks', { n: weeks }), dayNames(days, tx), `${minutes} min`, dated && !!raceOn && tx('race on {b}', { b: long(raceOn) }), km != null && tx('longest {x}', { x: `${runKm} km` })),
      check: () => (days.length < 2 ? tx('Choose at least two days.') : days.length > 6 ? tx('Keep at least one day a week without training.') : km != null && !(km >= 0 && km <= 60) ? tx('Fill in the longest run in kilometres, for example 5.') : null), body: <>
          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold">{tx('Number of weeks')}</legend>
            <div className="grid max-w-md grid-cols-6 gap-1">{GYM_WEEKS.map((n) => <button key={n} type="button" aria-pressed={weeks === n} aria-label={tx('{n} weeks', { n })} onClick={() => setWeeks(n)}
              className="min-h-11 min-w-0 rounded-md border border-line text-sm font-semibold hover:border-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface">{n}</button>)}</div>
          </fieldset>
          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold">{tx('Training days')}</legend>
            <DayChips value={days} onChange={setDays} />
          </fieldset>
          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold">{tx('Time per workout')}</legend>
            <TimeChips value={minutes} onChange={setMinutes} />
          </fieldset>
          {dated && (
            <div className="flex flex-wrap gap-x-4 gap-y-5">
              <label className="block"><span className="mb-1.5 block text-sm font-semibold">{tx('Race date')} <span className="font-normal text-muted">{tx('(optional)')}</span></span>
                <input type="date" value={raceOn} min={isoDay(new Date())} onChange={(e) => setRaceOn(e.target.value)} className="field w-44" /></label>
              {goal === 'hyrox' && <label className="block"><span className="mb-1.5 block text-sm font-semibold">{tx('Longest run now')} <span className="font-normal text-muted">{tx('(optional)')}</span></span>
                <span className="flex items-center gap-2"><input value={runKm} onChange={(e) => setRunKm(e.target.value)} inputMode="decimal" placeholder="5" className="field w-24" /><span className="text-sm">km</span></span></label>}
              <p className="w-full text-xs text-muted">{goal === 'hyrox' ? tx('With these two you see whether the race is achievable.') : tx('Then you see whether the program is finished in time.')}</p>
            </div>
          )}
    </> },
    { title: 'Level, material and injuries', hint: 'The exercises are chosen to fit this.', said: sum(tx(LEVELS[level - 1][1]), sex === 'female' ? tx('Woman') : sex === 'male' && tx('Man'), tx(gym ? 'Full gym' : 'At home'), !gym && gear.map((k) => tx(gearLabel(k))).join(', '), INJURIES.filter(([k]) => injuries.includes(k)).map(([, l]) => tx(l)).join(', ') || tx('no injuries')), check: () => null, body: <>
          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold">{tx('Level')}</legend>
            <div className="flex flex-wrap gap-1.5">{LEVELS.map(([k, l]) => <button key={k} type="button" aria-pressed={level === k} onClick={() => setLevel(k)} className={pill}>{tx(l)}</button>)}</div>
          </fieldset>
          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold">{tx('Man or woman')} <span className="font-normal text-muted">{tx('(optional)')}</span></legend>
            <div className="flex flex-wrap gap-1.5">{([['female', 'Woman'], ['male', 'Man']] as const).map(([k, l]) => <button key={k} type="button" aria-pressed={sex === k} onClick={() => setSex(sex === k ? null : k)} className={pill}>{tx(l)}</button>)}</div>
            <p className="mt-2 text-xs text-muted">{sex === 'female' ? tx('Pull-ups, dips and push-ups begin as a version that is easier to do. The number of sets stays the same: compared with where they start, women build muscle about as fast as men.') : tx('This decides which version of pull-ups, dips and push-ups you get.')}</p>
          </fieldset>
          {!OWN_START.includes(goal) && <fieldset>
            <legend className="mb-1.5 text-sm font-semibold">{tx('How to begin')}</legend>
            <div className="flex flex-wrap gap-1.5">{([['base', 'Calm base first'], ['on', 'Build on a previous program']] as const).map(([k, l]) => <button key={k} type="button" aria-pressed={(begin ?? (phasesWith(goal, level, 3)[0] === 1 ? 'base' : '')) === k} onClick={() => setBegin(k)} className={pill}>{tx(l)}</button>)}</div>
            <p className="mt-2 text-xs text-muted">{before && begin === before.begin ? tx(before.why.k, before.why.v) : tx('New, back after a month or more, or pain? Take the calm base: technique, balance and light weights. Just finished a program? Then build on, with one calm week first.')}</p>
          </fieldset>}
          {canTest({ goal, level, weeks, gear, injuries, begin }) && <label className="flex cursor-pointer items-start gap-3 text-sm"><input type="checkbox" checked={test} onChange={(e) => setTest(e.target.checked)} className="mt-0.5 size-5 accent-ink" /><span><span className="block font-semibold">{tx('Test in the last week')}</span><span className="text-muted">{tx('One heavy set of 3 to 5 reps for squat, bench press and deadlift, so you see how much stronger you became. No maximum of one rep.')}</span></span></label>}
          <MaterialPick key={coach ? who : 'me'} athlete={coach ? who || null : mine} gear={gear} setGear={setGear} />
          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold">{tx('Spare')} <span className="font-normal text-muted">{tx('(optional)')}</span></legend>
            <div className="flex flex-wrap gap-1.5">{INJURIES.map(([k, l]) => <button key={k} type="button" aria-pressed={injuries.includes(k)} onClick={() => setInjuries(injuries.includes(k) ? injuries.replace(k, '') : injuries + k)} className={pill}>{tx(l)}</button>)}</div>
            {limits && <p className="mt-2 text-sm">{tx('In the profile:')} <span className="text-muted">{limits}</span></p>}
          </fieldset>
    </> },
  ];
  const flow = useFlow(asks, [hold(who, setWho), hold(goal, setGoal), hold(level, setLevel), hold(weeks, setWeeks), hold(days, setDays), hold(minutes, setMinutes), hold(gear, setGear), hold(injuries, setInjuries), hold(sex, setSex), hold(limits, setLimits), hold(raceOn, setRaceOn), hold(runKm, setRunKm), hold(begin, setBegin), hold(test, setTest), hold(room, setRoom)]);
  async function pick(id: string) {
    setWho(id); flow.setError(''); setLimits(''); setInjuries(''); setSex(null); setBegin(null); setBefore(null);
    if (id) try { fill(await knownGym(id)); void history(id); } catch (e) { flow.setError(friendly(e)); }
  }

  function make() { show({ goal, level, weeks, days, minutes, gear, injuries, sex, begin: OWN_START.includes(goal) ? null : begin, test, seed: 0, ...(sprints && room ? { room } : {}) }, dated ? raceOn : '', km); setWeek(1); }
  function show(o: GymInput, race: string, km: number | null) { setPlan({ o, p: gymPlan(o), race, runKm: km }); setRisk(false); setFailed(''); flow.keep(); }

  // achievable or not; it follows the start date, because that decides how many weeks are left until the race
  const from = coach ? isoDay(new Date()) : start;
  const left = plan?.race ? Math.max(0, Math.floor((new Date(`${plan.race}T12:00`).getTime() - new Date(`${from}T12:00`).getTime()) / 6048e5)) : null;
  const race = { weeksLeft: left, runKm: plan?.runKm ?? null }, check = plan && gymCheck(plan.o, race), no = check?.level === 'no';
  const fits = plan && no ? insteadGym(plan.o, race) : null;
  const ways = plan && fits ? [{ label: tx('Make it {n} weeks', { n: fits }), go: () => { setWeeks(fits); setWeek(1); show({ ...plan.o, weeks: fits }, plan.race, plan.runKm); } }] : [];
  const gone = plan ? old.filter((a) => replaces(plan.o.goal, a.goal)) : [];
  const slots = useMemo(() => plan?.p.weeks.flatMap((w) => w.sessions.map((s, i) => ({ id: `${w.week}-${i}`, week: w.week, day: s.day, position: i }))) ?? [], [plan]);
  async function save(now = true) {
    if (!plan || (no && !risk)) return;
    setBusy(true); setFailed('');
    try {
      if (!coach && now && !(await healthFirst())) return setBusy(false);
      const name = clients.find((c) => c.athlete === who)?.name.split(' ')[0] ?? '';
      const id = await saveGymPlan(plan.o, gymTitle(plan.o, name), !coach, no, plan.race);
      if (coach) return router.push(`/app/programs/edit?id=${id}`);
      if (!now) return router.push(`/app/programs/view?id=${id}&saved=1`);
      const athlete = await myAthleteId();
      const { data, error } = await supabase.from('plan_assignments').insert({ plan_id: id, athlete_id: athlete, start_date: programStart(start, slots, plan.o.days), days: plan.o.days, minutes: plan.o.minutes }).select('id').single();
      if (error || !data) { await supabase.from('plans').delete().eq('id', id); throw new Error(tx('The program could not be started. Check your connection and try again.')); }
      for (const a of gone) await supabase.from('plan_assignments').update({ status: 'cancelled' }).eq('id', a.id);
      router.push(`/app/program?a=${data.id}`);
    } catch (e) { setFailed(friendly(e)); setBusy(false); }
  }

  const [one, ...later] = asks, client = clients.find((c) => c.athlete === who)?.name;
  const steps = [{ ...one, said: sum(client, one.said), body: <>{coach && clients.length > 0 && <ForWhom clients={clients} who={who} onPick={pick} note="Level, days, time and material are filled in from the profile." />}{one.body}</> }, ...later];

  if (!role) return <p className="text-muted">{tx('Loading…')}</p>;
  const shown = plan?.p.weeks.find((w) => w.week === week);

  return (
    <>
      <title>{tx('Program generator · Trainbord')}</title>
      <Link href={coach ? '/app/generator' : '/app/programs'} className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline">{coach ? tx('← Generator') : tx('← All programs')}</Link>
      <div className="mt-3 flex items-center gap-3"><ModeIcon k="program" /><h1 className="text-[clamp(32px,4vw,44px)]">{tx('Program generator')}</h1></div>
      <p className="mt-2 max-w-[60ch] text-muted">{coach ? tx('Fill this in with your client. You get every week written out, and you can still change everything before you assign it.') : tx('Choose a goal and a number of weeks, and get every workout written out on your own days.')}</p>

      <Stepped flow={flow} steps={steps} make={make} under={plan && <button type="button" onClick={() => show({ ...plan.o, seed: (plan.o.seed ?? 0) + 1 }, plan.race, plan.runKm)} className="btn btn-quiet mt-4 w-full">{tx('Other exercises')}</button>}>
        <section id="gym-plan" aria-label={tx('Program')} className="min-w-0 scroll-mt-20">
          {!plan ? <p className="rounded-lg border border-dashed border-line p-6 text-sm text-muted">{tx('Your program appears here. Nothing is saved until you say so.')}</p> : (
            <>
              <h2 className="text-3xl">{exText(gymTitle(plan.o))}</h2>
              {check && <GoalCheck level={check.level} title={no ? tx('Not achievable this way') : check.level === 'tight' ? tx('Just achievable') : check.level === 'ok' ? tx('Achievable') : tx('Well achievable')} coach={coach} instead={ways}
                sub={plan.race ? tx('Race on {a}, {n} full weeks left', { a: new Date(`${plan.race}T12:00`).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'long', year: 'numeric' }), n: left! }) : undefined}
                reasons={check.reasons.map((r) => tx(r.k, r.v))} small={tx('An estimate from averages: sleep, food and how regularly you train decide a lot.')} />}
              {plan.p.warnings.map((w) => <p key={w.k} className="mt-3 rounded-md border border-volt/60 bg-raised px-4 py-3 text-sm">{tx(w.k, w.v)}</p>)}
              <PhasePlan weeks={plan.p.weeks.map((w) => ({ week: w.week, phase: w.phase }))} week={week} onWeek={setWeek} plain={!coach} />

              <div role="group" aria-label={tx('Week')} className="mt-6 flex flex-wrap gap-1.5">
                {plan.p.weeks.map((w) => <button key={w.week} type="button" aria-pressed={w.week === week} onClick={() => setWeek(w.week)} aria-label={tx('Week {a}', { a: w.week })}
                  className="size-11 rounded-md border border-line bg-surface text-sm font-semibold tabular-nums hover:border-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface">{w.week}</button>)}
              </div>
              {shown && (
                <>
                  <p className="mt-4"><span className="font-semibold">{tx('Week {a}', { a: shown.week })}</span> <span className="text-muted">· {tx('{n} sets', { n: shown.sets })}{shown.test ? ` · ${tx('test week')}` : shown.light ? ` · ${tx('lighter week')}` : ''}</span></p>
                  <p className="mt-1 text-sm text-muted">{tx('Tap an exercise for the explanation and an easier and harder version.')}</p>
                  <ul className="mt-3 space-y-3">
                    {shown.sessions.map((s) => (
                      <li key={s.day} className="rounded-lg border border-line bg-surface px-4 py-4 sm:px-5">
                        <div className="flex items-baseline gap-3"><span className="w-8 shrink-0 text-sm text-muted">{tx(DAY[s.day - 1])}</span><h3 className="min-w-0 flex-1 text-base font-semibold">{exText(s.title)}</h3><span className="shrink-0 text-sm tabular-nums text-muted">{s.minutes} min</span></div>
                        <ol className="mt-3 divide-y divide-line text-sm">
                          {s.items.map((it) => (
                            <li key={it.position} className="flex items-baseline gap-3 py-2">
                              <span className="w-8 shrink-0 text-muted">{it.group_label}</span>
                              {it.sets ? <button type="button" onClick={() => setInfo(it.exercise_name)} className="min-w-0 flex-1 text-left underline decoration-line underline-offset-4 hover:decoration-ink">{exName(it.exercise_name)}</button> : <span className="min-w-0 flex-1">{exName(it.exercise_name)}</span>}
                              {it.sets ? <span className="shrink-0 tabular-nums text-muted">{prescription({ sets: it.sets, reps_min: it.reps_min, reps_max: it.reps_max, duration_s: it.duration_s })[0].value}</span> : null}
                            </li>
                          ))}
                        </ol>
                        <div className="mt-3 border-t border-line pt-3"><ProgramStretch names={s.items.map((x) => x.exercise_name)} title={s.title} /></div>
                      </li>
                    ))}
                  </ul>
                  {shown.sessions.some((s) => s.items.some((i) => i.group_label)) && <p className="mt-3 text-sm text-muted">{tx('A1 and A2 go together: do them one after the other, then rest.')}</p>}
                </>
              )}

              <div className="mt-6 edge-light glow rounded-lg bg-ink p-5 text-ground">
                {!coach && <><DateField label={tx('Start on')} value={start} min={isoDay(new Date())} onChange={setStart} dark />
                  <FirstWeek start={start} slots={slots} days={plan.o.days} className="mt-3" /></>}
                {no && <OwnRisk ok={risk} onChange={setRisk} coach={coach} />}
                <div className="flex flex-wrap gap-x-3"><button type="button" onClick={() => save()} disabled={busy || (no && !risk)} className={`btn btn-volt ${coach ? '' : 'mt-4'}`}><TextMorph>{busy ? tx('Saving…') : coach ? tx('Save and check the program') : tx('Start this program')}</TextMorph></button>{!coach && <SaveLater busy={busy} disabled={!!no && !risk} onSave={() => save(false)} />}</div>
                <p className="mt-3 text-sm text-ground/70">{!coach && gone.length > 0 && `${tx('This replaces {a}.', { a: gone.map((x) => exText(x.title)).join(' + ') })} `}{coach ? tx('You go to the program, where you can change every workout and assign it to a client.') : tx('Every workout is put on its own day in your calendar. You can move one to another day yourself.')}</p>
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

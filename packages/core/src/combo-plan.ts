// Running and strength in one program. Both come from their own generator; what happens here is putting them together: which days
// for what, no heavy strength on the day before a hard or a long run, less strength in lighter weeks and towards the race.
import { type MadeItem, type MadePhase, type MadePlan, type MadeSession, apart, item, week } from './plan-kit.ts';
import { type Ground, type RunGoal, type RunPlan, type RunSession, runPlan } from './running.ts';
import { GYM_WEEKS, type Gear, type GymGoal, gymPlan } from './strength-plan.ts';

export type ComboRun = Exclude<RunGoal, 'start'>;
export type ComboGym = Extract<GymGoal, 'runner' | 'strength' | 'muscle' | 'fit'>;
export type ComboFocus = 'run' | 'even' | 'strength';
export type ComboInput = {
  run: ComboRun; gym: ComboGym; focus: ComboFocus; level: 1 | 2 | 3; weeks: number; days: number[]; raceDay?: number | null;
  km: number; longest: number | null; easy: number | null; race: { m: number; s: number } | null; target?: number | null; ground: Ground;   // km a week and the longest run in km; easy: seconds per km
  minutes: number; gear: Gear[]; injuries: string; sex?: string | null;   // minutes: of a strength workout
};
/** How many days for running and for strength. Running needs two days at least. */
export function comboDays(n: number, focus: ComboFocus): [run: number, gym: number] {
  const gym = n <= 3 ? 1 : n === 4 ? (focus === 'run' ? 1 : 2) : n === 5 ? (focus === 'strength' ? 3 : 2) : focus === 'strength' ? 4 : focus === 'even' ? 3 : 2;
  return [n - gym, gym];
}
const hard = (s: RunSession) => s.hard > 0;

export function comboPlan(o: ComboInput): MadePlan & { runDays: number[]; gymDays: number[]; run: RunPlan } {
  const days = [...new Set(o.days)].sort((a, b) => a - b).slice(0, 6), [nr] = comboDays(days.length, o.focus);
  const pace = o.race ? null : o.easy ?? 390, make = (on: number[]) => runPlan({ goal: o.run, level: o.level, weeks: o.weeks, days: on, raceDay: o.raceDay ?? null, minutes: minutesOf(o), unit: 'km', easy: pace, race: o.race, target: o.target ?? null, ground: o.ground, longest: o.longest ? o.longest * 1000 : null });
  // every way to divide the days; the best one has rested legs for the hard and the long run
  const sets: number[][] = [], walk = (i: number, got: number[]) => { if (got.length === nr) { sets.push(got); return; } for (let k = i; k < days.length; k++) walk(k + 1, [...got, days[k]]); };
  walk(0, []);
  const weekend = days.some((d) => d > 5);
  const judged = sets.map((on) => {
    const p = make(on), w = p.weeks.find((x, i) => i >= 2 && x.phase === 'build') ?? p.weeks[0], gym = days.filter((d) => !on.includes(d));
    let c = 0;
    for (const g of gym) for (const r of w.sessions) { const after = (r.day - g + 7) % 7; if (after === 1) c += r.kind === 'lsd' ? 8 : hard(r) ? 6 : 0; if (after === 6 && r.kind === 'lsd') c += 3; }
    gym.forEach((a, i) => gym.slice(i + 1).forEach((b) => { if (apart(a, b) === 1) c += 5; }));
    on.forEach((a, i) => on.slice(i + 1).forEach((b) => { if (apart(a, b) === 1) c += 2; }));
    // running and strength in turns through the week, also from Sunday to Monday: two of the same after each other costs more
    days.forEach((a, i) => { const b = days[(i + 1) % days.length]; if (on.includes(a) === on.includes(b)) c += (b - a + 7) % 7 > 2 ? 3 : 4; });
    const long = w.sessions.find((s) => s.kind === 'lsd')?.day; if (weekend && long && long < 6) c += 9;
    if (long) c += (7 - long) * 0.1;   // otherwise as late in the week as possible
    if (o.raceDay && !on.includes(o.raceDay) && gym.includes(o.raceDay)) c += 1;
    return { on, gym, p, c };
  }).sort((a, b) => a.c - b.c)[0];
  const { on, gym, p } = judged;

  const size = GYM_WEEKS.find((x) => x >= o.weeks) ?? 16, lift = gymPlan({ goal: o.gym, level: o.level, weeks: size, days: gym.length > 1 ? gym : [gym[0], ((gym[0] + 2) % 7) + 1], minutes: o.minutes, gear: o.gear, injuries: o.injuries, sex: o.sex ?? null, test: false, seed: 0 });
  const race = p.weeks.at(-1)!.phase === 'race', on1 = race ? p.weeks.at(-1)!.sessions.at(-1)!.day : 8;
  const weeks = p.weeks.map((rw, i) => {
    const last = race && i === p.weeks.length - 1, near = race && i === p.weeks.length - 2, gw = lift.weeks[i < lift.weeks.length ? i : lift.weeks.length - 4 + (i % 4)], less = rw.phase === 'light' || rw.phase === 'taper' || near || last;
    const strength = gw.sessions.map((s, k) => ({ s, day: gym.length > 1 ? s.day : gym[0], k })).filter(({ s, k }) => (gym.length > 1 ? gym.includes(s.day) : gw.sessions.length < 2 || k === i % gw.sessions.length))
      .filter(({ day }) => !last || on1 - day >= 5).filter((_, k) => !(last && k) ).map(({ s, day }): MadeSession => {
        // the running is the conditioning: no intervals or cycling after the weights
        const keep = s.items.filter((x) => !/^(Rustig fietsen|Intervallen|AMRAP|EMOM|Tabata)/.test(x.exercise_name)), gone = s.items.filter((x) => !keep.includes(x)).reduce((a, x) => a + (x.duration_s ?? 0) / 60, 0);
        let cut = 0;
        const items = keep.map((x): MadeItem => { const sets = less && x.sets && x.sets > 2 ? x.sets - 1 : x.sets; if (x.sets && sets !== x.sets) cut += (45 + (x.rest_s ?? 60)) / 60; return item(x.exercise_name, { sets, reps_min: x.reps_min, reps_max: x.reps_max, duration_s: x.duration_s, rest_s: x.rest_s, notes: x.notes, rpe: x.rpe, tempo: x.tempo, group_label: x.group_label }); });
        return { day, kind: 'strength', title: s.title, minutes: Math.max(20, Math.round(s.minutes - gone - cut)), amount: 0, items };
      });
    const runs = rw.sessions.map((s): MadeSession => ({ day: s.day, kind: 'run', title: s.title, minutes: s.minutes, amount: s.kind === 'race' ? 0 : s.km, race: s.kind === 'race', items: s.items.map((x) => item(x.exercise_name, { sets: x.sets, duration_s: x.duration_s, distance_m: x.distance_m, pace_s_per_km: x.pace_s_per_km, rest_s: x.rest_s, notes: x.notes })) }));
    const third = i < o.weeks * 0.4 ? 'base' : i < o.weeks * 0.75 ? 'build' : 'special', phase: MadePhase = rw.phase === 'race' ? 'race' : rw.phase === 'taper' ? 'taper' : third;
    return week(i + 1, phase, rw.phase === 'light', [...runs, ...strength.filter((x) => !(last && x.day === on1))]);
  });
  const says = p.check?.reasons ?? [], level = p.check?.level ?? 'ok';
  const extra = o.gym === 'muscle' ? { k: 'Building muscle goes slower when you also run a lot. Eat enough and take your protein.' } : { k: 'Strength next to running makes you stronger and helps you run more economically.' };
  return { weeks, check: { level, reasons: [...says, extra] }, warnings: [...(judged.c >= 6 ? [{ k: 'With these days one strength workout falls the day before a hard or long run. Keep a few reps in reserve for your legs that day.' }] : []), ...p.warnings, ...lift.warnings], unit: 'km', runDays: on, gymDays: gym, run: p };
}
/** The kilometres a week as minutes, at the easy pace. */
function minutesOf(o: ComboInput): number {
  const pace = o.race ? (o.race.s / o.race.m) * 1000 * (o.race.m <= 5000 ? 1.3 : 1.25) : o.easy ?? 390;
  return (o.km * pace) / 60;
}

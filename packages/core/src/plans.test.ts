import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bikePlan, insteadBike } from './cycling-plan.ts';
import { comboDays, comboPlan } from './combo-plan.ts';
import { hyroxPlan, hyroxTime } from './hyrox-plan.ts';
import { mobilityPlan } from './mobility-plan.ts';
import type { MadePlan } from './plan-kit.ts';
import { swimPlan } from './swimming-plan.ts';

const DAYS = [[2, 6], [1, 3, 5], [1, 2, 3], [2, 4, 6, 7], [1, 2, 4, 6, 7], [1, 2, 3, 4, 5, 6]];
/** What every program must be: whole numbers, one workout a day, on the chosen days, and short enough to save. */
function sound(p: MadePlan, days: number[], name: string) {
  let n = 0;
  for (const w of p.weeks) {
    assert.ok(w.sessions.length, `${name} w${w.week}`); assert.equal(new Set(w.sessions.map((s) => s.day)).size, w.sessions.length, `${name} w${w.week}: two on a day`);
    for (const s of w.sessions) {
      n++; assert.ok(s.race || days.includes(s.day), `${name} w${w.week} day ${s.day}`); assert.ok(s.minutes >= 10 && s.minutes <= 600 && Number.isInteger(s.minutes), `${name} w${w.week} ${s.title} ${s.minutes}`);
      assert.ok(s.title.length <= 120 && s.items.length >= 1 && s.items.length <= 40, `${name} ${s.title}`);
      for (const i of s.items) for (const v of [i.sets, i.reps_min, i.duration_s, i.distance_m]) if (v != null && (!Number.isInteger(v) || v <= 0 || (i.sets ?? 0) > 30)) assert.fail(`${name} w${w.week}: ${JSON.stringify(i)}`);
    }
  }
  assert.ok(n <= 400, name); assert.ok(p.check.reasons.length, name);
}
const grows = (p: MadePlan, by: number, room: number, name: string) => { let top = 0; for (const w of p.weeks) { if (w.phase === 'race') continue; if (top) assert.ok(w.minutes <= top * by + room, `${name} w${w.week}: ${top} → ${w.minutes}`); top = Math.max(top, w.minutes); } };

test('cycling: every goal, on the chosen days, growing slowly, a lighter fourth week', () => {
  for (const goal of ['distance', 'faster', 'climb', 'health'] as const) for (const level of [1, 2, 3] as const) for (const weeks of [4, 7, 12, 16]) for (const days of DAYS) for (const [now, most, longest] of [[30, 120, 5], [150, 300, 30], [400, 720, 90]]) for (const inside of [false, true]) {
    const o = { goal, level, weeks, days, now, most, longest, inside, km: goal === 'distance' ? 100 : null, ftp: level === 3 ? 280 : null }, p = bikePlan(o), name = JSON.stringify(o);
    sound(p, days, name); assert.equal(p.weeks.length, weeks); grows(p, 1.16, 25, name);
    if (weeks >= 7 && now >= 150) assert.ok(p.weeks[3].minutes < p.weeks[2].minutes, `${name}: ${p.weeks.map((w) => w.minutes)}`);
    if (inside) for (const w of p.weeks) for (const s of w.sessions) if (!s.race) assert.ok(s.minutes <= 125, name);
  }
  const far = { goal: 'distance' as const, level: 1 as const, weeks: 4, days: [2, 6], now: 60, most: 150, longest: 15, km: 150 };
  assert.equal(bikePlan(far).check.level, 'no'); const w = insteadBike({ ...far, most: 600, days: [2, 4, 7] }); assert.ok(w === null || w > 4);
  assert.equal(bikePlan({ ...far, level: 2, weeks: 16, days: [2, 4, 7], now: 240, most: 480, longest: 70, km: 100, raceDay: 6 }).weeks.at(-1)!.sessions.at(-1)!.day, 6);
});
test('swimming: from 25 m on, never further in one go than is realistic, inside the time of a workout', () => {
  for (const goal of ['distance', 'faster', 'health'] as const) for (const weeks of [4, 8, 12, 16]) for (const days of DAYS.slice(0, 5)) for (const minutes of [30, 45, 60]) for (const longest of [25, 50, 150, 400, 1500]) for (const pool of [25, 50] as const) for (const stroke of ['crawl', 'breast'] as const) {
    const o = { goal, weeks, days, minutes, longest, target: Math.max(500, longest * 2), stroke, pool, board: true }, p = swimPlan(o), name = JSON.stringify(o);
    sound(p, days, name); let far = Math.max(longest, pool);
    for (const w of p.weeks) for (const s of w.sessions) { if (s.race) continue; assert.ok(s.minutes <= minutes + 12, `${name} w${w.week} ${s.title}: ${s.minutes}`);
      const d = Number(/uithouding (\d+) m/.exec(s.title)?.[1] ?? 0); if (d) { assert.ok(d <= Math.max(far + 50, far * 1.2) + 1, `${name} w${w.week}: ${far} → ${d}`); far = Math.max(far, d); } }
  }
  assert.equal(swimPlan({ goal: 'distance', weeks: 4, days: [2, 5], minutes: 45, longest: 50, target: 2000, stroke: 'crawl', pool: 25, board: false }).check.level, 'no');
});
test('mobility: the time that was asked, holds that grow, and nothing twice in a workout', () => {
  for (const goal of ['all', 'hips', 'shoulders', 'hamstrings', 'split', 'desk'] as const) for (const level of [1, 2, 3] as const) for (const weeks of [4, 6, 12]) for (const days of [...DAYS, [1, 2, 3, 4, 5, 6, 7]]) for (const minutes of [10, 15, 20, 30]) {
    const o = { goal, level, weeks, days, minutes }, p = mobilityPlan(o), name = JSON.stringify(o); sound(p, days, name);
    for (const w of p.weeks) for (const s of w.sessions) { assert.ok(Math.abs(s.minutes - minutes) <= 4, `${name} w${w.week}: ${s.minutes}`); assert.equal(new Set(s.items.map((i) => i.exercise_name)).size, s.items.length, name); assert.ok(s.items.filter((i) => (i.sets ?? 0) >= 2 && i.duration_s).length >= 2, `${name} w${w.week}`); }
    assert.ok(Math.max(...p.weeks.at(-1)!.sessions[0].items.map((i) => (i.sets ? i.duration_s ?? 0 : 0))) > 30 || weeks < 4);
  }
});
test('running with strength: every day one of the two, nothing heavy just before the race, rested legs when the days allow it', () => {
  for (const run of ['5k', '10k', 'half', 'marathon', 'base'] as const) for (const gym of ['runner', 'strength', 'muscle', 'fit'] as const) for (const focus of ['run', 'even', 'strength'] as const) for (const days of [[1, 3, 6], [1, 2, 4, 6], [1, 2, 4, 5, 7], [1, 2, 3, 4, 6, 7]]) for (const weeks of [8, 14]) {
    const o = { run, gym, focus, level: 2 as const, weeks, days, km: 25, longest: 9, easy: 370, race: null, ground: 'flat' as const, minutes: 45, gear: ['gym' as const], injuries: '' }, p = comboPlan(o), name = JSON.stringify(o);
    sound(p, days, name); const [r, g] = comboDays(days.length, focus); assert.equal(p.runDays.length, r); assert.equal(p.gymDays.length, g);
    const w = p.weeks[1]; assert.equal(w.sessions.filter((s) => s.kind === 'run').length, r, name); assert.equal(w.sessions.filter((s) => s.kind === 'strength').length, g, name);
    const last = p.weeks.at(-1)!, race = last.sessions.find((s) => s.race); if (race) assert.ok(last.sessions.every((s) => s.kind !== 'strength' || race.day - s.day >= 5), name);
    assert.ok(!p.weeks.some((x) => x.sessions.some((s) => s.kind === 'strength' && s.items.some((i) => /^(Intervallen|Rustig fietsen)/.test(i.exercise_name)))), name);
  }
});
test('Hyrox: an earlier race gives the pace and the next realistic time', () => {
  const o = { level: 2 as const, weeks: 12, days: [1, 3, 5, 6], minutes: 75, gear: 'race' as const, cls: 'men' as const, runKm: 8, fiveK: null, raceDay: 6 };
  const t = hyroxTime({ ...o, prev: { cls: 'men', s: 5700 }, target: 5500 })!; assert.ok(t.can < 5700 && t.can > 5300); assert.equal(t.level === 'no', false); assert.ok(Math.abs(t.run * 8 + t.work + t.walk - t.aim) < 20);
  assert.equal(hyroxPlan({ ...o, prev: { cls: 'men', s: 5700 }, target: 4500 }).check.level, 'no');
  assert.equal(hyroxTime({ ...o, prev: { cls: 'women', s: 5700 } }), null); assert.ok(hyroxPlan({ ...o, prev: { cls: 'men_duo', s: 4800 } }).pace < hyroxPlan({ ...o, prev: { cls: 'men_duo', s: 6000 } }).pace);
  const relay = hyroxPlan({ ...o, prev: { cls: 'relay', s: 4000 } }); assert.equal(relay.pace, hyroxPlan(o).pace); assert.ok(relay.warnings.some((w) => /relay/.test(w.k)));
  for (const s of [3600, 5400, 9000]) for (const level of [1, 2, 3] as const) for (const w of hyroxPlan({ ...o, level, prev: { cls: 'men', s } }).weeks) for (const x of w.sessions) if (x.kind !== 'race') assert.ok(x.minutes <= 80, `${s} ${level} ${x.title} ${x.minutes}`);
  assert.match(hyroxPlan({ ...o, prev: { cls: 'men', s: 5700 } }).weeks.at(-1)!.sessions.at(-1)!.items[0].notes, /^Doel: 1:\d\d:\d\d\. Loop ongeveer 5:\d\d per km\./);
});

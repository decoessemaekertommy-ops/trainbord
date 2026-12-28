import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type HyroxPlanInput, HYROX_WEEKS, hyroxCheck, hyroxPlan, insteadHyrox, RACE_WEIGHTS } from './hyrox-plan.ts';

const base: HyroxPlanInput = { level: 2, weeks: 12, days: [1, 2, 4, 5, 7], minutes: 75, gear: 'race', cls: 'men', runKm: 8, fiveK: 1500 };
test('every Hyrox program keeps to the time, the days and the rules', () => {
  let n = 0;
  for (const level of [1, 2, 3] as const) for (const weeks of [4, 5, 7, 9, ...HYROX_WEEKS]) for (const days of [[1, 3, 5], [1, 2, 3], [1, 2, 4, 5, 7], [1, 2, 3, 4, 5, 6]]) for (const minutes of [45, 90]) for (const gear of ['race', 'gym', 'home', 'none'] as const) for (const runKm of [null, 2, 12]) {
    const p = hyroxPlan({ ...base, level, weeks, days, minutes, gear, runKm, fiveK: null }); n++;
    assert.equal(p.weeks.length, weeks); assert.equal(p.weeks.at(-1)!.sessions.at(-1)!.kind, 'race');
    for (const w of p.weeks) for (const s of w.sessions) {
      const name = `${level} ${weeks} ${days.length} ${minutes} ${gear} ${runKm} w${w.week} ${s.title}`;
      if (s.kind !== 'race') assert.ok(s.minutes >= 15 && s.minutes <= minutes + 3, `${name}: ${s.minutes}`);
      assert.ok(s.items.length && s.items.length <= 40, name); assert.ok(s.title.length <= 120);
      for (const i of s.items) for (const v of [i.sets, i.reps_min, i.duration_s, i.distance_m, i.rest_s]) if (v != null && (!Number.isInteger(v) || v <= 0 || (i.sets ?? 0) > 30)) assert.fail(`${name}: ${JSON.stringify(i)}`);
    }
    if (weeks < 7) continue;
    const full = p.weeks.filter((w) => !w.light && w.phase !== 'race' && w.phase !== 'taper').map((w) => w.minutes);
    for (const w of p.weeks.filter((x) => x.light || x.phase === 'taper')) assert.ok(w.minutes < Math.max(...full) * 0.97, `${weeks} w${w.week}`);
  }
  assert.ok(n > 900);
});
test('the race is the real race: eight times a kilometre and the eight stations, with the weights of the division', () => {
  const race = hyroxPlan({ ...base, raceDay: 6 }).weeks.at(-1)!.sessions.at(-1)!;
  assert.equal(race.day, 6); assert.equal(race.items.length, 16); assert.equal(race.items.filter((i) => i.exercise_name === 'Lopen 1 km').length, 8);
  assert.match(race.items[3].notes, /^Gewicht: 152 kg, slee inbegrepen/); assert.equal(RACE_WEIGHTS.women.wallballs, 4); assert.equal(RACE_WEIGHTS.men_pro.push, 202);
  assert.ok(hyroxPlan({ ...base, raceDay: 6 }).weeks.at(-1)!.sessions.slice(0, -1).every((s) => s.day < 5));   // free the day before
});
test('a last simulation in the last full week, and running that grows', () => {
  const p = hyroxPlan(base), full = p.weeks.filter((w) => w.phase !== 'taper' && w.phase !== 'race');
  assert.ok(full.at(-1)!.sessions.some((s) => s.title.startsWith('Hyrox-simulatie'))); assert.ok(full.at(-1)!.km > full[0].km);
});
test('achievable or not, and what does work', () => {
  assert.equal(hyroxCheck({ ...base, runKm: 2, weeks: 6 }).level, 'no'); assert.equal(hyroxCheck({ ...base, weeks: 12 }).level, 'ample'); assert.equal(hyroxCheck({ ...base, weeks: 6 }).level, 'tight');
  const w = insteadHyrox({ ...base, runKm: 2, weeks: 6 }); assert.ok(w === null || w > 6);
});

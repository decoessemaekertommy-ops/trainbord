import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { exerciseName, exerciseText } from './exercise-text.ts';
import { type RunGoal, type RunInput, WEEKS, estimateMaxHr, karvonen, repPace, roles, runPlan, volume, zones } from './running.ts';

const KRIS: RunInput = { goal: 'marathon', level: 2, weeks: 12, days: [2, 3, 4, 6, 7], minutes: 245, hrRest: 50, hrMax: 185, race: { m: 10000, s: 2540 } };
function* cases(): Generator<RunInput> {
  for (const goal of ['5k', '10k', 'half', 'marathon', 'base'] as RunGoal[]) for (const level of [1, 2, 3] as const) for (const minutes of [45, 90, 180, 320, 500])
    for (const days of [[3, 7], [1, 3, 5], [2, 4, 7], [1, 3, 4, 6], [2, 4, 5, 7], [2, 3, 4, 6, 7], [1, 2, 3, 4, 6, 7]]) for (const known of [false, true])
      for (const weeks of WEEKS[goal]) yield { goal, level, minutes, days, weeks, ...(known ? { hrRest: 60, hrMax: 190, race: { m: 5000, s: 1500 } } : {}) };
}

test('Karvonen: the worked example of the course (rest 60, max 180)', () => {
  const z = zones({ hrRest: 60, hrMax: 180 });
  assert.deepEqual(z.map((x) => x.hr), [[null, 138], [138, 144], [144, 150], [150, 162], [162, 168], [168, 174]]);
  assert.equal(karvonen(60, 180, 70), 144);
  assert.deepEqual([estimateMaxHr(40, 'female', false), estimateMaxHr(40, 'male', false), estimateMaxHr(40, 'male', true)], [186, 180, 185]);
});
test('interval paces from the 10 km time: the examples of the course', () => {
  assert.deepEqual([2000, 1600].map((m) => repPace(2530, m)), [261, 257]);          // 42:10 → 4:21 and 4:17
  assert.ok(repPace(2530, 1000) >= 248 && repPace(2530, 1000) <= 253); assert.ok(repPace(2530, 800) >= 245 && repPace(2530, 800) <= 249);
});
test('volume: starts at the current volume, at most 15% more, lighter in week 4 and 8, less before the race', () => {
  const v = volume(245, 12, 'marathon', 2, 600);
  assert.equal(v[0].minutes, 245); assert.deepEqual([v[3], v[7], v[10], v[11]].map((x) => x.phase), ['light', 'light', 'taper', 'race']);
  assert.deepEqual(volume(120, 8, '10k', 1, 600).map((x) => x.phase).slice(-2), ['build', 'race']); assert.ok(volume(120, 8, 'base', 1, 600).every((x) => x.phase !== 'race' && x.phase !== 'taper'));
  for (let i = 1; i < 10; i++) assert.ok(v[i].minutes / v[i - 1].minutes <= 1.151);
  assert.ok(Math.abs(v[9].minutes / v[0].minutes - 78 / 44) < 0.1);                  // the marathon case: 44 → 78 km
});
test('days: long run in the weekend, rest before the hardest one, as in the tables of the course', () => {
  assert.deepEqual(roles([2, 4, 5, 7]).map((x) => x.role), ['Q', 'E', 'R', 'L']);
  assert.deepEqual(roles([2, 3, 4, 6, 7]).map((x) => x.role), ['Q', 'R', 'I', 'E', 'L']);
  assert.deepEqual(roles([1, 3, 5]).map((x) => x.role), ['Q', 'E', 'L']);
  assert.deepEqual(roles([1, 2, 4, 5, 7]).map((x) => x.role), ['R', 'Q', 'E', 'I', 'L']);
});
test('start to run: the scheme of the course', () => {
  const p = runPlan({ goal: 'start', level: 1, weeks: 10, days: [1, 3, 6], minutes: 0 });
  assert.deepEqual(p.weeks.map((w) => w.sessions[0].minutes), [20, 24, 27, 29, 30, 32, 33, 35, 39, 28]);
  assert.deepEqual(p.weeks[0].sessions[0].items.map((i) => i.exercise_name), ['1× 1 min lopen, 1 min wandelen', '4× 2 min lopen, 2 min wandelen', '1× 1 min lopen, 1 min wandelen']);
  assert.equal(p.weeks[9].sessions[2].kind, 'race');
  assert.deepEqual(runPlan({ goal: 'start', level: 1, weeks: 10, days: [1, 2, 3, 5, 6], minutes: 0 }).weeks[0].sessions.map((s) => s.day), [1, 3, 5]);
});
test('every program keeps to the rules', () => {
  let n = 0;
  for (const o of cases()) {
    const p = runPlan(o), name = JSON.stringify(o); n++;
    assert.equal(p.weeks.length, o.weeks);
    for (const [i, w] of p.weeks.entries()) {
      if (w.phase !== 'race') assert.deepEqual(w.sessions.map((s) => s.day), [...o.days].sort((a, b) => a - b), name);
      assert.ok(w.hard <= w.minutes * [0.3, 0.2, 0.1][o.level - 1] + 1.5 || w.sessions.some((s) => s.kind === 'race'), `${name} week ${w.week}: ${w.hard}/${w.minutes}`);
      const before = Math.max(...p.weeks.slice(0, i).map((x) => x.minutes), 0);
      if (i && !w.sessions.some((s) => s.kind === 'race')) assert.ok(w.minutes <= before * 1.15 + 16, `${name} week ${w.week}: ${before} → ${w.minutes}`);
      for (const s of w.sessions) {
        assert.ok(s.minutes >= 1 && s.minutes <= 600 && s.items.length); assert.ok(s.title.length <= 120);
        if (s.kind === 'recovery') assert.ok(s.minutes <= 45);
        if (s.kind === 'lsd') assert.ok(s.minutes <= 180);
        if (s.kind === 'ext') assert.ok(s.minutes <= 90);
        for (const it of s.items) { assert.ok(it.exercise_name.length <= 120 && (it.sets ?? 1) >= 1 && (it.sets ?? 1) <= 30); assert.ok(it.duration_s == null || (Number.isInteger(it.duration_s) && it.duration_s > 0)); assert.ok(it.pace_s_per_km == null || (Number.isInteger(it.pace_s_per_km) && it.pace_s_per_km >= 60)); }
        const real = s.items.reduce((a, x) => a + (x.sets ?? 1) * (x.duration_s ?? ((x.distance_m ?? 0) / (x.sets ?? 1) / 1000) * (x.pace_s_per_km ?? 0)) + ((x.sets ?? 1)) * (x.rest_s ?? 0), 0) / 60;
        if (s.kind !== 'race') assert.ok(Math.abs(real - s.minutes) <= 6, `${name} ${s.title}: ${real} / ${s.minutes}`);
      }
    }
  }
  assert.ok(n > 1000);
});
test('the marathon case of the course: intervals, recovery, intensive, extensive and long, at the paces of the course', () => {
  const p = runPlan(KRIS), w = p.weeks[0];
  assert.deepEqual(w.sessions.map((s) => s.kind), ['tempo', 'recovery', 'int', 'ext', 'lsd']);
  assert.equal(p.weeks[11].sessions.at(-1)!.kind, 'race'); assert.equal(p.warnings.length, 0);
  assert.equal(p.weeks[0].sessions[0].items[1].pace_s_per_km, 262);
});
test('working towards a race: less running at the end, some speed stays, and the race on its own day', () => {
  const p = runPlan(KRIS), [w10, w11, w12] = p.weeks.slice(-3);
  assert.deepEqual([w10.phase, w11.phase, w12.phase], ['build', 'taper', 'race']);
  assert.ok(w11.minutes < w10.minutes * 0.86 && w11.hard > 0);
  const easy = w12.sessions.filter((s) => s.kind !== 'race').reduce((a, s) => a + s.minutes, 0); assert.ok(easy < w10.minutes * 0.35, String(easy));
  for (let raceDay = 1; raceDay <= 7; raceDay++) for (const days of [[2, 4], [2, 4, 6], [1, 3, 5, 6], [2, 3, 4, 6, 7]]) {
    const last = runPlan({ ...KRIS, days, raceDay }).weeks.at(-1)!;
    assert.equal(last.sessions.at(-1)!.kind, 'race'); assert.equal(last.sessions.at(-1)!.day, raceDay); assert.ok(last.sessions.slice(0, -1).every((s) => s.day < raceDay));
  }
});
test('all texts exist in English and French', () => {
  const d = Object.fromEntries((['en', 'fr'] as const).map((l) => [l, JSON.parse(readFileSync(new URL(`../../../apps/web/public/exercises-${l}.json`, import.meta.url), 'utf8'))]));
  const names = new Set<string>(), texts = new Set<string>();
  const all = [...cases()].filter((_, i) => i % 7 === 0).concat([KRIS, { goal: 'start', level: 1, weeks: 10, days: [1, 3, 5], minutes: 0 }]);
  for (const o of all) for (const w of runPlan(o).weeks) for (const s of w.sessions) { texts.add(s.title); for (const i of s.items) { names.add(i.exercise_name); if (i.notes) texts.add(i.notes); } }
  const DUTCH = /\b(lopen|inlopen|uitlopen|duur|duurloop|rustig|hartslag|je|joggen|wandelen|wedstrijd|heuvels|herhaling|versnellingen|weken)\b/i;
  const bad: string[] = [];
  for (const l of ['en', 'fr'] as const) {
    for (const x of names) { const h = exerciseName(x, d[l]), t = h === x ? exerciseText(x, l, d[l]) : h; if (DUTCH.test(t)) bad.push(`${l}: ${x} → ${t}`); }
    for (const x of texts) { const t = exerciseText(x, l, d[l]); if (DUTCH.test(t)) bad.push(`${l}: ${x} → ${t}`); }
  }
  assert.deepEqual(bad.slice(0, 12), []);
});

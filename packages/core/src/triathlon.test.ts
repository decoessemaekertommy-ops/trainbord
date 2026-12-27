import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { exerciseName, exerciseText } from './exercise-text.ts';
import { TRI_DIST, TRI_HOURS, TRI_WEEKS, type TriGoal, type TriInput, distText, insteadTri, parsePart, partTimes, place, swimSpeed, triPlan } from './triathlon.ts';

const NOW = { sprint: { minutes: 150, swim: 300, bike: 20, run: 4 }, quarter: { minutes: 240, swim: 500, bike: 35, run: 7 }, olympic: { minutes: 240, swim: 600, bike: 35, run: 7 }, half: { minutes: 360, swim: 1000, bike: 55, run: 12 }, full: { minutes: 540, swim: 1800, bike: 90, run: 18 } };
const GOALS = Object.keys(TRI_DIST) as TriGoal[];
const base = (goal: TriGoal, o: Partial<TriInput> = {}): TriInput => ({ goal, level: 1, weeks: TRI_WEEKS[goal][2], days: [2, 3, 4, 6, 7], hours: TRI_HOURS[goal], now: NOW[goal], strength: true, ...o });
function* cases(): Generator<TriInput> {
  for (const goal of GOALS) for (const level of [1, 2, 3] as const) for (const days of [[2, 4, 6], [1, 3, 5], [2, 3, 5, 6], [1, 2, 3, 4, 5], [1, 2, 3, 4, 5, 6, 7], [2, 3, 4, 5, 6, 7]]) for (const weeks of TRI_WEEKS[goal])
    for (const x of [{}, { weak: 'swim' as const, swimTest: { t400: 440, t200: 205 }, ftp: 230, hrRest: 50, hrMax: 188, race: { m: 10000, s: 2700 } }, { weak: 'run' as const, strength: false, hours: 4, raceDay: 7 }, { weak: 'bike' as const, hours: 16, swimDays: [2, 5] },
      { water: 'sea' as const, hills: { bike: 'mountain' as const, run: 'hilly' as const }, speed: 28, swimTest: { t400: 440, t200: 205 }, race: { m: 10000, s: 2900 }, aim: { swim: TRI_DIST[goal][0] * 1.3, bike: TRI_DIST[goal][1] / 24 * 3600, run: TRI_DIST[goal][2] * 320 } },
      { water: 'pool' as const, hills: { bike: 'hilly' as const, run: 'flat' as const } }]) yield base(goal, { level, days, weeks, ...x });
}
const all = [...cases()];
test('every program: numbers that can be used, on the chosen days', () => {
  for (const o of all) {
    const p = triPlan(o); assert.equal(p.weeks.length, o.weeks);
    for (const w of p.weeks) {
      const race = w.sessions.find((s) => s.kind === 'race');
      assert.equal(!!race, w.week === o.weeks); if (race) { assert.equal(race.day, o.raceDay ?? o.days.at(-1)); assert.ok(w.sessions.every((s) => s === race || s.day < race.day)); }
      for (const s of w.sessions) {
        assert.ok(s === race || o.days.includes(s.day)); assert.ok(s.title.length <= 120 && s.items.length <= 40 && Number.isInteger(s.minutes) && s.minutes >= 15 && s.minutes <= 600, `${s.title} ${s.minutes}`);
        for (const i of s.items) for (const v of [i.sets, i.rest_s, i.duration_s, i.distance_m, i.reps_min]) assert.ok(v == null || (Number.isInteger(v) && v > 0), `${i.exercise_name} ${v}`);
      }
      for (const d of o.days) assert.ok(w.sessions.filter((s) => s.day === d).length <= 2);
    }
  }
});
test('it builds up slowly, stays mostly easy, and rests every fourth week and before the race', () => {
  for (const o of all) {
    const p = triPlan(o); let top = 0, ride = (o.now.bike / 24) * 60, long = (o.now.run * 400) / 60;   // from the longest run they do now
    for (const w of p.weeks) {
      assert.ok(w.hard <= w.minutes * 0.22 + 2, `${o.goal} week ${w.week}: ${w.hard} of ${w.minutes}`);
      const r = Math.max(0, ...w.sessions.filter((s) => s.by.bike && s.kind !== 'race').map((s) => s.by.bike)), l = Math.max(0, ...w.sessions.filter((s) => s.kind === 'run').map((s) => s.minutes));
      if (top) { assert.ok(w.minutes <= top * 1.16 + 45, `${o.goal} ${o.level} ${o.days} week ${w.week}: ${top} → ${w.minutes}`); assert.ok(r <= ride + 35); assert.ok(l <= long + 13, `${long} → ${l}`); }
      if (w.light && w.week > 4) assert.ok(w.minutes < top * 0.95);
      top = Math.max(top, w.minutes); ride = Math.max(ride, r); long = Math.max(long, l);
    }
    assert.ok(p.weeks.at(-1)!.minutes <= top * 0.75);
  }
});
test('never two hard ones on one day, no hard run next to the long run when that can be avoided', () => {
  for (const o of all.filter((x) => x.days.length >= 5)) for (const w of triPlan(o).weeks) {
    for (const d of o.days) assert.ok(w.sessions.filter((s) => s.day === d && s.hard > 0).length <= 1, `${o.goal} ${o.days} week ${w.week} day ${d}`);
    for (const d of o.days) { const s = w.sessions.filter((x) => x.day === d); assert.ok(new Set(s.map((x) => (x.kind === 'brick' ? 'bike' : x.kind))).size === s.length); }
  }
  const x = place(['bikeL', 'runL', 'swimL', 'bikeQ', 'swimT', 'runQ'], [2, 3, 4, 5, 6, 7]);
  assert.ok((x.get('bikeL')! >= 6)); assert.ok(Math.abs(x.get('runL')! - x.get('runQ')!) >= 2);
  const pool = place(['bikeL', 'runL', 'swimL', 'bikeQ', 'swimT'], [1, 2, 3, 5, 6], [2, 5]); assert.deepEqual([pool.get('swimL'), pool.get('swimT')].sort(), [2, 5]);
});
test('swim speed, bike power and the paces come from the tests', () => {
  assert.equal(swimSpeed({ t400: 400, t200: 180 }), 110); assert.equal(swimSpeed({ t400: 300, t200: 200 }), null); assert.equal(swimSpeed(null), null);
  const p = triPlan(base('olympic', { ftp: 200, swimTest: { t400: 400, t200: 180 }, race: { m: 10000, s: 3000 } })), t = JSON.stringify(p.weeks);
  assert.match(t, /Vermogen 110–150 watt/); assert.match(t, /Tempo 1:50 per 100 m/); assert.match(t, /per km/); assert.deepEqual(p.bikeZones.find((z) => z.k === 'race')!.watt, [160, 170]);
  assert.doesNotMatch(JSON.stringify(triPlan(base('olympic')).weeks), /watt|per 100 m/);
});
test('achievable or not, and what does work', () => {
  for (const g of GOALS) assert.notEqual(triPlan(base(g, { level: 2, days: [2, 3, 4, 5, 6, 7] })).check.level, 'no', g);
  const o = base('full', { hours: 6, weeks: 16, now: { minutes: 120, swim: 100, bike: 10, run: 3 } }), c = triPlan(o).check;
  assert.equal(c.level, 'no'); assert.ok(c.reasons.length >= 3);
  const i = insteadTri(o, true); assert.equal(i.weeks, null); assert.ok(i.goal);
  assert.notEqual(triPlan({ ...o, goal: i.goal!, weeks: Math.min(o.weeks, TRI_WEEKS[i.goal!][1]) }).check.level, 'no');
});
test('the course and a time for each part: in the estimate, the verdict and the training', () => {
  const o = base('olympic', { level: 2, days: [2, 3, 4, 5, 6, 7], hours: 8, swimTest: { t400: 400, t200: 190 }, speed: 30, race: { m: 10000, s: 2700 } }), flat = partTimes(o);
  const up = partTimes({ ...o, water: 'sea', hills: { bike: 'hilly', run: 'hilly' } });
  for (const k of ['swim', 'bike', 'run'] as const) { assert.ok(up[k].now! > flat[k].now!); assert.ok(flat[k].can! < flat[k].now!); assert.equal(flat[k].level, null); }
  assert.equal(triPlan({ ...o, aim: { run: flat.run.can! - 120 } }).check.time, 'no'); assert.equal(triPlan({ ...o, aim: { run: flat.run.now! } }).check.time, 'ample');
  assert.equal(triPlan({ ...o, aim: { run: 2000 }, race: null }).check.time, null);   // no result: nothing to say about it
  const all = (x: TriInput) => JSON.stringify(triPlan(x).weeks);
  assert.doesNotMatch(all(o), /bergop|heuvelachtig/); assert.match(all({ ...o, hills: { bike: 'hilly', run: 'flat' } }), /Fietsen: [^"]*bergop/); assert.match(all({ ...o, hills: { bike: 'flat', run: 'hilly' } }), /Lopen: [^"]*bergop/);
  assert.doesNotMatch(all({ ...o, water: 'pool' }), /open water/); assert.match(all({ ...o, water: 'sea' }), /Oefen in zee/);
  // a goal that is too fast is not trained at: the pace stops at what is realistic
  const fast = triPlan({ ...o, aim: { run: 1800 } }).weeks.flatMap((w) => w.sessions.flatMap((s) => s.items.flatMap((i) => i.pace_s_per_km ?? []))); assert.ok(fast.length && fast.every((p) => p >= Math.floor(flat.run.can! / 10)));
  assert.equal(insteadTri({ ...o, aim: { run: 1800 } }, true).goal, null);
  assert.deepEqual([parsePart('35', 'swim', 'half'), parsePart('1:15', 'bike', 'olympic'), parsePart('2:45', 'bike', 'half'), parsePart('1:15', 'swim', 'full'), parsePart('x', 'run', 'sprint')], [2100, 4500, 9900, 4500, null]);
});
test('all texts exist in English and French', () => {
  const d = Object.fromEntries((['en', 'fr'] as const).map((l) => [l, JSON.parse(readFileSync(new URL(`../../../apps/web/public/exercises-${l}.json`, import.meta.url), 'utf8'))]));
  const names = new Set<string>(), texts = new Set<string>(GOALS.map(distText));
  for (const [n, o] of all.entries()) if (n % 5 === 0) for (const w of triPlan(o).weeks) for (const s of w.sessions) { texts.add(s.title); for (const i of s.items) { names.add(i.exercise_name); if (i.notes) texts.add(i.notes); } }
  const bad = new Set<string>();
  for (const l of ['en', 'fr'] as const) {
    const miss = (x: string) => bad.add(`${l}: ${x}`);
    for (const x of names) if (exerciseName(x, d[l]) === x) exerciseText(x, l, d[l], undefined, miss);
    for (const x of texts) exerciseText(x, l, d[l], undefined, miss);
  }
  assert.deepEqual([...bad].slice(0, 60), []);
});

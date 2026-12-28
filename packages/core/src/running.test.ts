import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { exerciseName, exerciseText } from './exercise-text.ts';
import { easyPace, GROWTH, type RunGoal, type RunInput, WEEKS, estimateMaxHr, instead, karvonen, parseRaceTime, raceTime, repPace, roles, runPlan, target, volume, zones } from './running.ts';

const KRIS: RunInput = { goal: 'marathon', level: 2, weeks: 12, days: [2, 3, 4, 6, 7], minutes: 245, hrRest: 50, hrMax: 185, race: { m: 10000, s: 2540 } };
function* cases(): Generator<RunInput> {
  for (const goal of ['5k', '10k', 'half', 'marathon', 'base'] as RunGoal[]) for (const level of [1, 2, 3] as const) for (const minutes of [45, 90, 180, 320, 500])
    for (const days of [[3, 7], [1, 3, 5], [2, 4, 7], [1, 3, 4, 6], [2, 4, 5, 7], [2, 3, 4, 6, 7], [1, 2, 3, 4, 6, 7]]) for (const known of [false, true])
      for (const weeks of WEEKS[goal]) yield { goal, level, minutes, days, weeks, ...(known ? { hrRest: 60, hrMax: 190, race: { m: 5000, s: 1500 } } : {}),
        ...(goal !== 'base' && weeks !== WEEKS[goal][1] ? { target: { '5k': 1440, '10k': 3000, half: 6600, marathon: 14000 }[goal as '5k'] } : {}) };   // most with a time goal, some without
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
      assert.ok(w.hard <= w.minutes * [0.3, 0.26, 0.13][o.level - 1] + 3 || w.sessions.some((s) => s.kind === 'race'), `${name} week ${w.week}: ${w.hard}/${w.minutes}`);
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
test('a time as people type it: 3:00 is three hours for a marathon and 25 is 25 minutes for 5 km', () => {
  const t = (v: string, m: number) => parseRaceTime(v, m);
  assert.deepEqual(['3:00', '3', '180', '3:00:00', '3u', '3u15', '3h', '2:59:59', '3 uur'].map((v) => t(v, 42195)), [10800, 10800, 10800, 10800, 10800, 11700, 10800, 10799, 10800]);
  assert.deepEqual(['1:45', '105', '1:45:30'].map((v) => t(v, 21097)), [6300, 6300, 6330]);
  assert.deepEqual(['25', '25:00', '19:30', '25 min'].map((v) => t(v, 5000)), [1500, 1500, 1170, 1500]);
  assert.deepEqual(['', 'abc', '5', '3:75', '1:00', '-3'].map((v) => t(v, 42195)), [null, null, 18000, null, null, null]);
  assert.deepEqual([10800, 1500, 6330].map(raceTime), ['3:00:00', '25:00', '1:45:30']);
});
test('a marathon under 3 hours: race pace in training, growing towards the goal, never faster than realistic', () => {
  const p = runPlan({ ...KRIS, race: { m: 10000, s: 2400 }, target: 10800 }), t = p.target!;   // 40:00 on 10 km
  assert.equal(t.pace, 255); assert.ok(t.pace * 42.195 < 10800); assert.equal(t.verdict, 'ok');
  const runs = p.weeks.flatMap((w) => w.sessions.flatMap((s) => s.items.filter((i) => /wedstrijdtempo/.test(i.exercise_name)).map((i) => ({ w: w.week, kind: s.kind, pace: i.pace_s_per_km! }))));
  assert.ok(runs.length >= 5, String(runs.length)); assert.ok(runs.some((x) => x.kind === 'lsd') && runs.some((x) => x.kind === 'pace'));
  assert.ok(runs.every((x, i) => x.pace >= 255 && (!i || x.pace <= runs[i - 1].pace))); assert.equal(runs.at(-1)!.pace, 255);
  assert.match(p.weeks.at(-1)!.sessions.at(-1)!.items[0].notes, /onder 3:00:00, dat is 4:15 per km/);
  // too ambitious: said so, and the training paces stop at what is realistic
  const hard = runPlan({ ...KRIS, target: 10800 }), slowest = Math.floor(hard.target!.can! / 42.195);
  assert.equal(hard.target!.verdict, 'hard');
  assert.ok(hard.weeks.flatMap((w) => w.sessions).filter((s) => s.kind === 'pace' || s.kind === 'lsd').every((s) => s.items.every((i) => i.pace_s_per_km == null || i.pace_s_per_km >= slowest)));
  assert.equal(runPlan({ ...KRIS, race: null, target: 10800 }).target!.verdict, 'unknown'); assert.equal(target({ ...KRIS, target: 14400 })!.verdict, 'easy');
  assert.equal(runPlan(KRIS).target, null); assert.equal(target({ ...KRIS, goal: 'base', target: 10800 }), null);
});
test('achievable or not: distance and time each have their say, and the worst one counts', () => {
  const c = (o: Partial<RunInput>) => runPlan({ ...KRIS, ...o }).check!;
  assert.deepEqual([c({}).distance, c({}).time], ['ample', null]);
  const little: Partial<RunInput> = { level: 1, minutes: 60, days: [2, 4, 7], race: null, hrRest: null, hrMax: null };
  assert.equal(c(little).level, 'no'); assert.match(c(little).reasons[0].k, /too short/);
  assert.equal(c({ target: 10800 }).time, 'no'); assert.equal(c({ target: 10800 }).level, 'no'); assert.equal(c({ target: 10800 }).distance, 'ample');
  assert.equal(c({ target: 11400 }).time, 'ok'); assert.equal(c({ target: 11700 }).time, 'ample'); assert.equal(c({ target: Math.round(runPlan({ ...KRIS, target: 10800 }).target!.can! + 30) }).time, 'tight');
  assert.equal(runPlan({ ...KRIS, goal: 'base' }).check, null);
  // what does work instead
  const s = instead({ ...KRIS, ...little }, false); assert.ok(s.goal && s.goal !== 'marathon');
  assert.notEqual(runPlan({ ...KRIS, ...little, goal: s.goal! }).check!.level, 'no'); if (s.weeks) assert.notEqual(c({ ...little, weeks: s.weeks }).level, 'no');
  assert.equal(instead({ ...KRIS, ...little }, true).weeks, null);
});
test('without a time goal nothing changes', () => {
  assert.ok(runPlan(KRIS).weeks.every((w) => w.sessions.every((s) => s.kind !== 'pace' && s.items.every((i) => !/wedstrijdtempo/.test(i.exercise_name)))));
});
test('all texts exist in English and French', () => {
  const d = Object.fromEntries((['en', 'fr'] as const).map((l) => [l, JSON.parse(readFileSync(new URL(`../../../apps/web/public/exercises-${l}.json`, import.meta.url), 'utf8'))]));
  const names = new Set<string>(), texts = new Set<string>();
  const all = [...cases()].filter((_, i) => i % 7 === 0).flatMap((o): RunInput[] => [o, { ...o, unit: 'km' }]).concat([{ ...KRIS, target: 11400, unit: 'km' }, { ...KRIS, ground: 'hilly' }, { ...KRIS, level: 1, race: null, ground: 'hilly', unit: 'km', longest: 12000 }, KRIS, { ...KRIS, target: 11400 }, { ...KRIS, target: 10800 }, { goal: 'start', level: 1, weeks: 10, days: [1, 3, 5], minutes: 0 }]);
  for (const o of all) for (const w of runPlan(o).weeks) for (const s of w.sessions) { texts.add(s.title); for (const i of s.items) { names.add(i.exercise_name); if (i.notes) texts.add(i.notes); } }
  const DUTCH = /\b(lopen|inlopen|uitlopen|duur|duurloop|rustig|hartslag|je|joggen|wandelen|wedstrijd|heuvels|herhaling|versnellingen|weken|wedstrijdtempo|doel|laatste)\b/i;
  const bad: string[] = [];
  for (const l of ['en', 'fr'] as const) {
    for (const x of names) { const h = exerciseName(x, d[l]), t = h === x ? exerciseText(x, l, d[l]) : h; if (DUTCH.test(t)) bad.push(`${l}: ${x} → ${t}`); }
    for (const x of texts) { const t = exerciseText(x, l, d[l]); if (DUTCH.test(t)) bad.push(`${l}: ${x} → ${t}`); }
  }
  assert.deepEqual(bad.slice(0, 12), []);
});

test('kilometres: starts at the kilometres somebody runs now, easy runs on the half, and grows no faster than the level allows', () => {
  let n = 0;
  for (const level of [1, 2, 3] as const) for (const now of [10, 15, 25, 40, 60]) for (const days of [[2, 4, 7], [2, 4, 5, 7], [2, 3, 4, 6, 7]]) for (const easy of [330, 390, 450]) for (const race of [null, { m: 10000, s: 3000 }]) {
    if (now / days.length < 3.5) continue;   // very short runs: rounding on the half weighs too much
    const pace = easyPace({ easy, race }), o: RunInput = { goal: 'half', level, weeks: 12, days, minutes: (now * pace) / 60, unit: 'km', easy, race }, p = runPlan(o), name = JSON.stringify({ level, now, days, easy, race }); n++;
    if (p.warnings.some((w) => /does not fit/.test(w.k))) { assert.ok(p.weeks[0].km < now); continue; }
    assert.ok(Math.abs(p.weeks[0].km - now) <= Math.max(3, now * 0.17), `${name}: week 1 is ${p.weeks[0].km} km`);
    let most = p.weeks[0].km;
    for (const w of p.weeks.filter((x) => x.phase !== 'race')) {
      assert.ok(w.km <= most * (1 + GROWTH[level]) + 3, `${name} week ${w.week}: ${most} → ${w.km}`); most = Math.max(most, w.km);
      for (const s of w.sessions) for (const i of s.items) if (i.distance_m && /km/.test(i.exercise_name)) assert.equal(i.distance_m % 500, 0, i.exercise_name);
    }
    assert.ok(p.weeks[0].sessions.some((s) => /km$/.test(s.title)), name);
  }
  assert.ok(n > 100);
  // in minutes nothing changed, except that the kilometres are known
  const a = runPlan(KRIS); assert.ok(a.weeks[0].km > 35 && a.weeks[0].km < 55, String(a.weeks[0].km)); assert.match(a.weeks[0].sessions.at(-1)!.title, /min$/);
});
test('the fourth week is lighter, also when the runs are at their longest', () => {
  for (const unit of ['min', 'km'] as const) for (const days of [[1, 4], [2, 4, 7], [2, 3, 4, 6, 7]]) for (const minutes of [160, 300, 500]) {
    const p = runPlan({ goal: 'half', level: 1, weeks: 12, days, minutes, unit });
    for (const w of p.weeks.filter((x) => x.phase === 'light')) assert.ok(w.minutes <= p.weeks[w.week - 2].minutes * 0.96, `${unit} ${days} ${minutes} week ${w.week}: ${p.weeks[w.week - 2].minutes} → ${w.minutes}`);
  }
});
test('four steps: not, just, achievable and well achievable, in that order when somebody runs more', () => {
  const RANK = ['no', 'tight', 'ok', 'ample'];
  for (const goal of ['5k', '10k', 'half', 'marathon'] as const) {
    const seen = Array.from({ length: 90 }, (_, i) => runPlan({ goal, level: 1, weeks: goal === 'marathon' ? 16 : 12, days: [2, 3, 5, 7], minutes: (i + 5) * 5.5, unit: 'km', easy: 330 }).check!);   // 5:30 per km: slower runners do not reach 29 km within three hours
    const at = seen.map((c) => RANK.indexOf(c.level));
    for (let i = 1; i < at.length; i++) assert.ok(at[i] - at[i - 1] <= 1 && at[i] >= at[i - 1] - 1, `${goal} at ${i + 5} km: ${RANK[at[i - 1]]} → ${RANK[at[i]]}`);
    assert.ok(new Set(at).size >= (goal === '5k' ? 3 : 4), `${goal}: ${[...new Set(at)].map((x) => RANK[x])}`);
    assert.ok(seen.every((c) => c.reasons.length > 0));
  }
});
test('the long run starts at the longest run of now, grows step by step and is the longest of the week', () => {
  for (const unit of ['min', 'km'] as const) for (const days of [[2, 6], [2, 4, 7], [2, 4, 5, 7], [2, 3, 4, 6, 7]]) for (const level of [1, 2, 3] as const) for (const longest of [8000, 10000, 15000]) {
    const p = runPlan({ goal: 'half', level, weeks: 12, days, minutes: 30 * 6.5, unit, easy: 390, longest }), name = JSON.stringify({ unit, days, level, longest });
    const long = p.weeks.filter((w) => w.phase === 'build').map((w) => w.sessions.find((s) => s.kind === 'lsd')!.minutes);
    assert.ok(long[0] <= (longest / 1000) * 6.5 + 4, `${name}: starts at ${long[0]} min`);
    for (let i = 1; i < long.length; i++) { const best = Math.max(...long.slice(0, i)); assert.ok(long[i] <= Math.max(best * (1 + GROWTH[level]), best + 8) + 5, `${name}: ${best} → ${long[i]}`); }
    for (const w of p.weeks.filter((x) => x.phase === 'build')) { const l = w.sessions.find((s) => s.kind === 'lsd')!; assert.ok(w.sessions.filter((s) => s.kind === 'ext' || s.kind === 'recovery').every((s) => s.km <= l.km * 1.12 + 0.6), `${name} week ${w.week}: ${w.sessions.map((s) => s.km)}`); }
  }
});
test('no hills on the flat; on hilly ground there are, also for somebody with a recent result', () => {
  const has = (o: Partial<RunInput>) => runPlan({ ...KRIS, ...o }).weeks.flatMap((w) => w.sessions).some((s) => s.kind === 'hills' || s.items.some((i) => /bergop/.test(i.exercise_name)));
  for (const race of [KRIS.race, null]) for (const level of [1, 2, 3] as const) for (const goal of ['5k', '10k', 'half', 'marathon', 'base'] as const) {
    const o = { race, level, goal, weeks: 12 }; assert.equal(has({ ...o, ground: 'flat' }), false, JSON.stringify(o)); assert.equal(has({ ...o, ground: 'hilly' }), true, JSON.stringify(o));
  }
  const t = (ground: 'flat' | 'hilly') => target({ ...KRIS, target: 12000, ground })!; assert.ok(t('hilly').now! > t('flat').now!);
});

test('easy and hard: 70/30 in runs, 80/20 and 90/10 in minutes, and a beginner builds the hard minutes up', () => {
  const at = (level: 1 | 2 | 3, days: number[], minutes: number, goal: 'half' | 'marathon' | '10k' = 'half', weeks = 12) => runPlan({ goal, level, weeks, days, minutes, race: { m: 10000, s: 2820 } });
  for (const days of [[2, 6], [2, 4, 7], [2, 4, 6, 7], [1, 2, 4, 6, 7]]) for (const goal of ['10k', 'half', 'marathon'] as const) {
    const p = at(1, days, 180, goal), s = p.split!; assert.equal(s.by, 'runs'); assert.ok(s.hard >= 23 && s.hard <= 34, `${goal} ${days.length}: ${s.hard}`);
    let top = 9; for (const w of p.weeks) for (const x of w.sessions) if (x.kind !== 'race') { assert.ok(x.hard <= Math.min(30, top + 5) + 1, `${goal} ${w.week}: ${top} → ${x.hard}`); top = Math.max(top, x.hard); }
  }
  for (const [days, m] of [[[2, 4, 7], 180], [[2, 4, 5, 7], 240], [[1, 2, 4, 5, 7], 300]] as [number[], number][]) { const s = at(2, days, m).split!; assert.equal(s.by, 'minutes'); assert.ok(s.hard >= 15 && s.hard <= 22, `${days.length}: ${s.hard}`); }
  for (const [days, m] of [[[1, 2, 4, 5, 7], 350], [[1, 2, 3, 4, 6, 7], 420]] as [number[], number][]) { const s = at(3, days, m, 'marathon', 16).split!; assert.ok(s.hard >= 8 && s.hard <= 11, `${days.length}: ${s.hard}`); }
});
test('the week before the race week the long run is clearly shorter', () => {
  const w = runPlan({ goal: 'marathon', level: 3, weeks: 16, days: [1, 2, 3, 4, 6, 7], minutes: 420, race: { m: 10000, s: 2220 } }).weeks, long = (i: number) => w[i].sessions.at(-1)!.minutes;
  assert.ok(long(14) <= long(13) * 0.7 && w[14].minutes <= w[13].minutes * 0.85, `${long(13)} → ${long(14)}`);
});

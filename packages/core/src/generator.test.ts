import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { type GenData, type Options, GOALS, generate, materialFit, retime, names, similarGroup, similarTo, swap, timeline } from './generator.ts';

const data: GenData = JSON.parse(readFileSync(new URL('../../../apps/web/public/generator.json', import.meta.url), 'utf8'));
const byName = new Map(data.ex.concat(data.stretch).map((e) => [e.n, e]));
const base: Options = {
  mode: 'pt', people: 1, warmup: 10, core: 40, cooldown: 8, space: 'fitness', level: 'gemengd', injuries: '',
  mats: { matten: 1, db: 2, kb: 1, el: 1, bank: 1 },
  blocks: [{ form: 'klassikaal', goal: 'kracht', focus: 'full', rounds: 3, count: 5 }, { form: 'emom', goal: 'uithouding', focus: 'full', rounds: 2, count: 4 }],
};
const all = (s: ReturnType<typeof generate>) => s.blocks.flatMap((b) => b.items);

test('same seed, same session; another seed, another session', () => {
  assert.deepEqual(generate(base, data, 7), generate(base, data, 7));
  assert.notDeepEqual(names(generate(base, data, 7)), names(generate(base, data, 8)));
});

test('a full-body strength block is balanced: no main muscle twice in a row, compound lifts first', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const b = generate(base, data, seed).blocks[0];
    assert.equal(b.items.length, 5);
    const mains = b.items.map((i) => byName.get(i.name)!.mu[0]);
    assert.equal(new Set(mains).size >= 4, true, `varied muscles: ${mains}`);
    const mc = b.items.map((i) => (byName.get(i.name)!.mc ? 1 : 0));
    assert.deepEqual(mc, [...mc].sort((x, y) => y - x), 'compound lifts first');
    assert.match(b.items[0].dose, /^3 × \d+/);
  }
});

test('no exercise twice in one session', () => {
  for (let seed = 1; seed <= 20; seed++) { const n = all(generate(base, data, seed)).map((i) => i.name); assert.equal(new Set(n).size, n.length); }
});

test('only material that is there, and only exercises that suit the space', () => {
  const o: Options = { ...base, mats: {}, space: 'klein' };
  for (let seed = 1; seed <= 20; seed++) for (const it of all(generate(o, data, seed))) {
    const e = byName.get(it.name)!;
    assert.deepEqual(e.m, [], `${it.name} needs nothing`);
    assert.equal(/[rmo]/.test(e.f ?? ''), false, `${it.name} fits a small room`);
  }
});

test('injuries are respected', () => {
  const o: Options = { ...base, injuries: 'kj' };
  for (let seed = 1; seed <= 20; seed++) for (const it of all(generate(o, data, seed))) assert.equal(/[kj]/.test(byName.get(it.name)!.x ?? ''), false, it.name);
});

test('a group circuit fills the chosen minutes and splits into groups', () => {
  const o: Options = { ...base, mode: 'group', people: 14, space: 'turnzaal', mats: { matten: 14, kegels: 20, touw: 6, kb: 4, db: 8 },
    blocks: [{ form: 'circuit', goal: 'uithouding', focus: 'full', rounds: 3, count: 0 }, { form: 'tabata', goal: 'cardio', focus: 'full', rounds: 2, count: 2 }] };
  for (let seed = 1; seed <= 10; seed++) {
    const s = generate(o, data, seed);
    assert.equal(s.blocks[0].items.length, 7, 'about two per station');
    assert.match(s.blocks[0].how, /7 groepjes van 2/);
    assert.ok(Math.abs(s.coreSeconds - 35 * 60) < 60 || Math.abs(s.coreSeconds - 40 * 60) < 60, `core ${s.coreSeconds}`);
    assert.ok(Math.abs(s.seconds - (10 + 40 + 8) * 60) < 90, `total ${s.seconds}`);
    // material for all stations at once never exceeds what is there
    for (const m of s.materials) assert.ok(m.count <= (o.mats[m.key] ?? 0), `${m.key}: ${m.count}`);
    assert.ok(s.warmup.some((w) => w.game), 'a group gets a game in the warm-up');
  }
});

test('timed forms: the timer adds up to the session', () => {
  const o: Options = { ...base, mode: 'group', people: 8, space: 'turnzaal', mats: { matten: 8 },
    blocks: [{ form: 'circuit', goal: 'uithouding', focus: 'full', rounds: 2, count: 6 }, { form: 'emom', goal: 'cardio', focus: 'core', rounds: 2, count: 3 }] };
  const s = generate(o, data, 3);
  const t = timeline(s, o).reduce((a, x) => a + (x.seconds ?? 0), 0);
  assert.equal(t, s.seconds);
});

test('recent exercises come back less often', () => {
  const first = generate(base, data, 11);
  let overlap = 0, without = 0;
  for (let seed = 12; seed < 32; seed++) {
    const seen = new Set(names(first));
    overlap += all(generate({ ...base, recent: names(first) }, data, seed)).filter((i) => seen.has(i.name)).length;
    without += all(generate(base, data, seed)).filter((i) => seen.has(i.name)).length;
  }
  assert.ok(overlap < without / 2, `${overlap} vs ${without}`);
});

test('doses follow goal and level; one-sided exercises say per side', () => {
  const s = generate({ ...base, level: 'beginner' }, data, 5);
  for (const it of s.blocks[0].items) assert.equal(it.reps, GOALS.kracht.reps[0]);
  const side = all(generate(base, data, 1)).concat(...Array.from({ length: 30 }, (_, i) => all(generate(base, data, i + 2)))).find((i) => i.perSide);
  assert.ok(side && /per kant/.test(side.dose), 'per side');
});

test('swap changes one exercise for the same pattern', () => {
  const s = generate(base, data, 9), t = swap(s, base, data, 0, 1, 99);
  assert.notEqual(t.blocks[0].items[1].name, s.blocks[0].items[1].name);
  assert.equal(t.blocks[0].items[1].slot, s.blocks[0].items[1].slot);
  assert.deepEqual(t.blocks[0].items.filter((_, i) => i !== 1), s.blocks[0].items.filter((_, i) => i !== 1));
});

test('hanging exercises only when there is something to hang from', () => {
  const o: Options = { ...base, mode: 'group', people: 12, space: 'turnzaal', mats: { matten: 12, kb: 4, bank: 4 },
    blocks: [{ form: 'circuit', goal: 'uithouding', focus: 'pull', rounds: 2, count: 6 }] };
  for (let seed = 1; seed <= 30; seed++) for (const it of all(generate(o, data, seed))) assert.equal(/pull-?up|chin-?up|optrekken/i.test(it.name), false, it.name);
});

test('the cool-down does not stretch the same muscle twice', () => {
  for (let seed = 1; seed <= 30; seed++) {
    const first = generate(base, data, seed).cooldown.map((c) => c.name.toLowerCase().split(/[\s(]/)[0]);
    assert.equal(new Set(first).size, first.length, first.join(', '));
  }
});

test('a cardio machine in a circuit is one person: two at a station need two machines', () => {
  const o: Options = { mode: 'group', people: 6, warmup: 10, core: 40, cooldown: 8, space: 'fitness', level: 'gemengd', injuries: '',
    mats: { matten: 6, db: 6, loopband: 1, roei: 1, fiets: 1, box: 1 }, blocks: [{ form: 'circuit', goal: 'cardio', focus: 'full', rounds: 8, count: 3 }] };
  const isCardio = (k: string) => (data as GenData).cardioMachines.includes(k);
  for (let seed = 1; seed <= 30; seed++) {
    const s = generate(o, data, seed);
    for (const it of s.blocks[0].items) assert.ok(!it.use.some(isCardio), `${it.name} on one machine for 2 people`);
  }
  // one person per station: the machines are back in
  const six = Array.from({ length: 30 }, (_, k) => generate({ ...o, blocks: [{ ...o.blocks[0], count: 6 }] }, data, k + 1)).flatMap((s) => s.blocks[0].items);
  assert.ok(six.some((it) => it.use.some(isCardio)));
});

test('a swap first offers a similar movement: burpees become devil press or squat thrusts, not a curl', () => {
  const o: Options = { mode: 'pt', people: 1, warmup: 10, core: 30, cooldown: 8, space: 'fitness', level: 'gemengd', injuries: '',
    mats: { matten: 1, db: 2, kb: 1, mb: 1, box: 1 }, blocks: [{ form: 'amrap', goal: 'cardio', focus: 'full', rounds: 12, count: 4 }] };
  const ex = (n: string) => (data as GenData).ex.find((e) => e.n === n)!;
  let checked = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const s = generate(o, data, seed);
    s.blocks[0].items.forEach((it, ii) => {
      const me = ex(it.name), g = me ? similarGroup(me) : -1;
      if (g < 0) return;
      const t = swap(s, o, data, 0, ii, seed * 7);
      const got = ex(t.blocks[0].items[ii].name);
      // a similar one when there is one that fits the material and is not in the session yet
      const others = (data as GenData).ex.filter((e) => similarGroup(e) === g && e.n !== it.name && !s.blocks[0].items.some((x) => x.name === e.n)
        && e.m.every((grp) => grp.split('|').some((k) => (o.mats[k] ?? 0) > 0)) && !/hold|static/i.test(e.n) && e.fo !== 'static' && e.lvl !== 'expert' && !(e.f ?? '').includes('r'));
      if (others.length) { assert.equal(similarGroup(got), g, `${it.name} → ${got.n}`); checked++; }
    });
  }
  assert.ok(checked > 20, `checked ${checked}`);
  // the examples: burpees, devil press and squat thrusts belong together, thrusters and wall balls too
  assert.equal(similarGroup(ex('Burpees')), similarGroup(ex('Devil press')));
  assert.equal(similarGroup(ex('Squat thrusts')), similarGroup(ex('Burpees')));
  assert.equal(similarGroup(ex('Thrusters')), similarGroup(ex('Wall balls')));
  assert.notEqual(similarGroup(ex('Hip thrust op een bank')), similarGroup(ex('Thrusters')));
  assert.equal(similarGroup(ex('Roeien')), 99);
});

test('similar exercises for a swap during a workout: same movement, the busy material not needed', () => {
  const s = similarTo('Burpees', data as GenData).map((e) => e.n);
  assert.ok(s.includes('Squat thrusts') || s.includes('Sprawls'), s.join(', '));
  assert.ok(!s.includes('Burpees'));
  const squat = similarTo('Back squat', data as GenData);
  assert.ok(squat.length >= 3, 'there are alternatives to a back squat');
  for (const e of squat) assert.match(e.n, /squat|beenpers/i, 'all squats');
  assert.ok(squat.some((e) => e.m.length === 0 || !e.m.some((g) => g.includes('rack'))), 'one without the rack');
  assert.ok(similarTo('Bankdrukken', data as GenData).some((e) => /bench press/i.test(e.n)), 'a Dutch name finds the English list');
  assert.deepEqual(similarTo('Not an exercise', data as GenData), []);
});

import { lessonSplit, warmShare } from './generator.ts';

test('lesson split: 10–20% warm-up, most of the time for the main part', () => {
  assert.deepEqual(lessonSplit(60), { warmup: 12, core: 43, cooldown: 5 });
  assert.deepEqual(lessonSplit(45), { warmup: 9, core: 32, cooldown: 4 });
  for (const t of [30, 45, 60, 75, 90]) {
    const x = lessonSplit(t);
    assert.equal(x.warmup + x.core + x.cooldown, t);
    assert.ok(warmShare(x).ok, `${t} min: warm-up ${x.warmup}`);
  }
  assert.deepEqual(warmShare({ warmup: 5, core: 50, cooldown: 5 }), { pct: 8, ok: false });
});

test('a personal session gets a short fun moment after the first easy minutes, and the warm-up keeps its time', () => {
  for (let seed = 1; seed <= 10; seed++) {
    const s = generate({ ...base, warmup: 12, core: 43, cooldown: 5 }, data, seed);
    assert.equal(s.warmup.reduce((a, w) => a + w.seconds, 0), 12 * 60);
    assert.equal(s.warmup[1].game, true);
    assert.equal(s.warmup[1].seconds, 120);
    assert.ok(!/burpee/i.test(s.warmup.map((w) => w.name).join(' ')));
  }
  // a very short warm-up has no room for it
  assert.ok(!generate({ ...base, warmup: 4 }, data, 1).warmup.some((w) => w.game));
});

test('HIIT: fixed work and rest per level, exercises one after another, the timer follows it', () => {
  const o: Options = { ...base, level: 'gemengd', blocks: [{ form: 'hiit', goal: 'cardio', focus: 'full', rounds: 3, count: 5 }] };
  const s = generate(o, data, 3);
  const b = s.blocks[0];
  assert.equal(b.items.length, 5);
  assert.deepEqual([b.work, b.rest], [40, 20]);
  assert.match(b.items[0].dose, /^40 s alles geven \/ 20 s rust/);
  assert.match(b.how, /^HIIT: 40 s/);
  // 3 rounds × (5 × 40 + 4 × 20) + 2 round rests of 60 s
  assert.equal(b.seconds, 3 * (5 * 40 + 4 * 20) + 2 * 60);
  const steps = timeline(s, o).filter((x) => x.part === 'Blok 1' && !x.rest);
  assert.equal(steps.length, 15);
  assert.ok(steps.every((x) => x.seconds === 40));
  const beg = generate({ ...o, level: 'beginner' }, data, 3).blocks[0];
  assert.deepEqual([beg.work, beg.rest], [30, 30]);
});

test('a block with several goals takes turns between them; form and dose follow the main goal', () => {
  const o: Options = { ...base, blocks: [{ form: 'circuit', goal: 'kracht', goals: ['cardio', 'balans'], focus: 'full', rounds: 2, count: 6 }] };
  for (let seed = 1; seed <= 6; seed++) {
    const b = generate(o, data, seed).blocks[0];
    assert.deepEqual(b.goals, ['cardio', 'balans']);
    assert.deepEqual(b.items.map((i) => i.goal), ['kracht', 'cardio', 'balans', 'kracht', 'cardio', 'balans']);
    assert.ok(b.items.every((i) => /s/.test(i.dose)), 'timed dose of the circuit');
  }
  // one goal: nothing changes
  const one = generate({ ...o, blocks: [{ ...o.blocks[0], goals: [] }] }, data, 1).blocks[0];
  assert.equal(one.goals, undefined);
  assert.ok(one.items.every((i) => i.goal === undefined));
});

test('a block with several focus areas takes turns between them, each exercise from its own area', () => {
  const o: Options = { ...base, blocks: [{ form: 'klassikaal', goal: 'uithouding', focus: 'upper', focuses: ['lower', 'core'], rounds: 3, count: 6 }] };
  for (let seed = 1; seed <= 6; seed++) {
    const b = generate(o, data, seed).blocks[0];
    assert.deepEqual(b.focuses, ['lower', 'core']);
    assert.deepEqual(b.items.map((i) => i.focus), ['upper', 'lower', 'core', 'upper', 'lower', 'core']);
    assert.equal(new Set(b.items.map((i) => i.name)).size, 6, 'no exercise twice');
    const s = swap(generate(o, data, seed), o, data, 0, 1, seed + 99);
    assert.equal(s.blocks[0].items[1].focus, 'lower', 'a swap stays in the same area');
  }
  const one = generate({ ...o, blocks: [{ ...o.blocks[0], focuses: [] }] }, data, 1).blocks[0];
  assert.equal(one.focuses, undefined);
  assert.ok(one.items.every((i) => i.focus === undefined));
});

test('a block with the coach\'s own work and rest keeps them; the other blocks fill the time', () => {
  const o: Options = { ...base, core: 40, blocks: [
    { form: 'circuit', goal: 'uithouding', focus: 'full', rounds: 3, count: 5, work: 40, rest: 20 },
    { form: 'klassikaal', goal: 'uithouding', focus: 'upper', rounds: 2, count: 4 },
  ] };
  const s = generate(o, data, 3);
  assert.equal(s.blocks[0].work, 40);
  assert.equal(s.blocks[0].rest, 20);
  const auto = generate({ ...o, blocks: [{ ...o.blocks[0], work: undefined, rest: undefined }, o.blocks[1]] }, data, 3);
  assert.notDeepEqual([auto.blocks[0].work, auto.blocks[0].rest], [40, 20], 'without a choice the generator picks its own');
  const coreSec = (x: typeof s) => x.blocks.reduce((a, b) => a + b.seconds, 0);
  assert.ok(Math.abs(coreSec(s) - coreSec(auto)) < 240, 'the core keeps about the same length');
  // strength: the coach sets the rest between sets
  const k = generate({ ...base, blocks: [{ form: 'klassikaal', goal: 'kracht', focus: 'full', rounds: 3, count: 4, work: 0, rest: 150 }] }, data, 1);
  assert.equal(k.blocks[0].rest, 150);
  // hiit: own work and rest instead of the level's
  const h = generate({ ...base, blocks: [{ form: 'hiit', goal: 'cardio', focus: 'full', rounds: 2, count: 4, work: 35, rest: 25 }] }, data, 1);
  assert.deepEqual([h.blocks[0].work, h.blocks[0].rest], [35, 25]);
  // tabata stays 20/10
  const t = generate({ ...base, blocks: [{ form: 'tabata', goal: 'cardio', focus: 'full', rounds: 1, count: 2, work: 40, rest: 20 }] }, data, 1);
  assert.deepEqual([t.blocks[0].work, t.blocks[0].rest], [20, 10]);
});

test('retime changes the timing and keeps every exercise', () => {
  const o: Options = { ...base, core: 40, blocks: [
    { form: 'circuit', goal: 'uithouding', focus: 'full', rounds: 3, count: 5 },
    { form: 'hiit', goal: 'cardio', focus: 'full', rounds: 2, count: 4 },
  ] };
  const s = generate(o, data, 7);
  const o2: Options = { ...o, blocks: [{ ...o.blocks[0], work: 45, rest: 15 }, { ...o.blocks[1], work: 30, rest: 30 }] };
  const r = retime(s, o2);
  assert.deepEqual(r.blocks.map((b) => b.items.map((i) => i.name)), s.blocks.map((b) => b.items.map((i) => i.name)), 'same exercises');
  assert.deepEqual([r.blocks[0].work, r.blocks[0].rest], [45, 15]);
  assert.ok(r.blocks[0].items.every((i) => i.reps != null || i.dose.startsWith('45 s')), 'doses follow the new work');
  assert.ok(r.blocks[1].items.every((i) => i.dose.startsWith('30 s alles geven / 30 s rust')));
  assert.match(r.blocks[0].how, /45 s werken \/ 15 s/);
  assert.equal(r.coreSeconds, r.blocks.reduce((a, b, i) => a + b.seconds + (i ? b.gap ?? 120 : 0), 0));
  assert.equal(r.seconds - r.coreSeconds, s.seconds - s.coreSeconds, 'warm-up and cool-down stay');
  // back to automatic: the generator's own timing again
  const back = retime(r, o);
  assert.deepEqual(back.blocks.map((b) => [b.work, b.rest]), s.blocks.map((b) => [b.work, b.rest]));
});

test('material the coach wants used goes to the block it fits', () => {
  const mats = { ...base.mats, mb: 1, rope: 1 };
  for (let seed = 1; seed <= 25; seed++) {
    const s = generate({ ...base, mats, must: ['rope', 'mb'] }, data, seed);
    const at = (k: string) => s.blocks.map((b) => b.items.some((i) => i.use.includes(k)));
    assert.deepEqual(at('rope'), [false, true], `seed ${seed}: ropes in the endurance block, not in strength`);
    assert.ok(at('mb').some(Boolean), `seed ${seed}: medicine ball used`);
  }
  // material that is not there is not asked for
  assert.ok(!generate({ ...base, mats: { db: 2 }, must: ['kb'] }, data, 1).warnings.some((w) => /Kettlebells/.test(w)));
});

test('an exercise that can be done with two materials takes the one the coach asked for', () => {
  const mats = { matten: 1, db: 20, kb: 1, bank: 1 };
  for (let seed = 1; seed <= 25; seed++) {
    const s = generate({ ...base, mats, must: ['kb'] }, data, seed);
    for (const it of all(s)) if (byName.get(it.name)!.m.some((g) => g.split('|').includes('kb') && g.split('|').includes('db'))) assert.ok(it.use.includes('kb'), it.name);
  }
});

test('when wanted material does not fit, the warning gives the real reason', () => {
  const one = (o: Partial<Options>) => generate({ ...base, ...o }, data, 3).warnings.join(' ');
  const lower: Options['blocks'] = [{ form: 'circuit', goal: 'cardio', focus: 'lower', rounds: 3, count: 4 }];
  assert.match(one({ mats: { ...base.mats, rope: 1 }, must: ['rope'], blocks: lower }), /past niet bij de focus.*Wel bij focus Full body, Bovenlichaam/);
  assert.equal(materialFit('rope', { ...base, mats: { rope: 1 }, blocks: lower }, data).status, 'focus');
  const tabata: Partial<Options> = { mode: 'group', people: 12, space: 'turnzaal', mats: { rope: 2 }, must: ['rope'], blocks: [{ form: 'tabata', goal: 'cardio', focus: 'full', rounds: 2, count: 2 }] };
  assert.match(one(tabata), /je hebt er 2, .* minstens 12 nodig/);
  assert.equal(materialFit('rope', { ...base, ...tabata }, data).needed, 12);
  assert.equal(materialFit('hesjes', { ...base, mats: { hesjes: 5 } }, data).status, 'none');
  assert.equal(materialFit('rope', { ...base, mats: { rope: 1 } }, data).status, 'ok');
});

test('exercises take turns: more variety, and no technical lifts for a mixed level', () => {
  const run = (fair: boolean) => {
    const seen: Record<string, number> = {}; let recent: string[] = [];
    for (let i = 0; i < 60; i++) {
      const s = generate({ ...base, mats: { ...base.mats, lh: 1, plates: 4, rack: 1, hbank: 1, kabel: 1 }, recent, ...(fair ? { seen } : {}) }, data, 500 + i);
      for (const it of all(s)) { seen[it.name] = (seen[it.name] ?? 0) + 1; assert.ok(!/snatch|jerk|zercher|muscle.?up|turkish/i.test(it.name), it.name); }
      assert.ok(s.blocks.every((b) => !b.loose), 'everything still fits goal and focus');
      recent = names(s).concat(recent).slice(0, 60);
    }
    return { kinds: Object.keys(seen).length, top: Math.max(...Object.values(seen)) };
  };
  const old = run(false), fair = run(true);
  assert.ok(fair.kinds > old.kinds * 1.5, `${fair.kinds} kinds against ${old.kinds}`);
  assert.ok(fair.top < old.top, `most used ${fair.top} against ${old.top}`);
});

test('beginners and mixed groups never get advanced moves, also after many sessions', () => {
  for (const level of ['beginner', 'gemengd'] as const) {
    const seen: Record<string, number> = {};
    for (let i = 0; i < 80; i++) {
      const focus = (['full', 'upper', 'lower', 'pull', 'push'] as const)[i % 5];
      const s = generate({ ...base, level, seen, mats: { ...base.mats, lh: 1, plates: 4, rack: 1, rekstok: 1, ringen: 1, box: 1 }, blocks: base.blocks.map((b) => ({ ...b, focus })) }, data, i);
      for (const it of all(s)) {
        seen[it.name] = (seen[it.name] ?? 0) + 1;
        assert.ok(!/pistol|archer|achter de nek|klap-|één hand|push-up met één arm/i.test(it.name), `${level}: ${it.name}`);
      }
    }
  }
});

test('every exercise has a short cue on how to do it', () => {
  for (const e of data.ex.concat(data.stretch)) assert.ok(e.q && e.q.length >= 20 && e.q.length <= 135, `${e.n}: ${e.q}`);
});

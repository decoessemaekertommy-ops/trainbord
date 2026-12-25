import assert from 'node:assert/strict';
import { test } from 'node:test';
import { effortSay, noteParts, tempoSay } from './plain.ts';
import { isBodyweight } from './workout.ts';

test('RPE and tempo in plain words', () => {
  assert.deepEqual(effortSay(5, true), [{ k: 'light' }, { k: 'you could do about {n} more reps', v: { n: 5 } }]);
  assert.deepEqual(effortSay(7.5, true)[1].v, { n: '2–3' });
  assert.deepEqual(effortSay(9, true).map((x) => x.k), ['very hard', 'you could do 1 more rep']);
  assert.deepEqual(effortSay(10, true), [{ k: 'everything you have' }]);
  assert.deepEqual(effortSay(8, false), [{ k: 'hard' }]);
  assert.deepEqual(tempoSay('4/2/1').map((x) => x.k), ['lower in {n} s', 'hold {n} s', 'up in {n} s']);
  assert.deepEqual(tempoSay('2/0/2').map((x) => x.v?.n), ['2', '2']);
  assert.deepEqual(tempoSay('3/0/X').at(-1), { k: 'up fast' });
});

test('a program note falls apart in text, cue and home exercises', () => {
  const p = noteParts('Blok 1: traag en licht. Let bij elke oefening op: maak je lang, kin licht in. Ribben laag. Thuis op andere dagen: kin intrekken 10×, open boek 8× per kant en borststretch in een deuropening 2× 30 s.');
  assert.equal(p.text, 'Blok 1: traag en licht.');
  assert.equal(p.cue, 'Maak je lang, kin licht in. Ribben laag.');
  assert.deepEqual(p.home, [{ name: 'Kin intrekken', amount: '10×' }, { name: 'Open boek', amount: '8× per kant' }, { name: 'Borststretch in een deuropening', amount: '2× 30 s' }]);
  assert.deepEqual(noteParts('Let bij elke oefening op: x. Thuis op andere dagen: 90/90 hamstringstretch 2× 30 s per kant.').home, [{ name: '90/90 hamstringstretch', amount: '2× 30 s per kant' }]);
  assert.deepEqual(noteParts('Gewone notitie.'), { text: 'Gewone notitie.', cue: '', home: [] });
  assert.deepEqual(noteParts(null), { text: '', cue: '', home: [] });
});

test('no kilos asked for mobility and control work', () => {
  for (const n of ['Kin intrekken', 'Thoracale extensie op de foamroller', 'Kuiten foamrollen', 'Buiklig Y-T-W', 'Open boek (thoracale rotatie)', 'Kat-koe', 'Voetboog optrekken', 'Knie naar de muur', 'Step-down',
    'Heupscharnier met stok', 'Psoas march met miniband', 'Bekken kantelen', 'Staand bekken kantelen', 'Monster walk', 'Zijwaartse heupabductie', 'Squat naar een bank', 'Scapula push-up (schouderbladen)', 'Leg curl op fitbal',
    'Band pull-apart', 'Heupbuiging met weerstandsband', 'Adductor rock-back', 'Squat met lichaamsgewicht', 'Clamshell met miniband', 'Kuitheffen op één been op de grond']) assert.ok(isBodyweight(n), n);
  for (const n of ['Goblet squat', 'Seated cable row', 'Squat naar een bank met dumbbells', 'Zittende heupabductie op het toestel', 'Hip thrust', 'Borstfly met één dumbbell op een fitbal', 'Lat pulldown', 'Farmers carry', 'Deadlift met weerstandsbanden', 'Back squat'])
    assert.ok(!isBodyweight(n), n);
});

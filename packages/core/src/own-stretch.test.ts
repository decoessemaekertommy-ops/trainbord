import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hasOwnStretch, programStretch } from './stretching.ts';
test('a plain cool-down is no stretching; a named stretch is', () => {
  for (const n of ['Cooldown 5 min', 'Uitlopen 10 min', 'Uitlopen en stretchen 16 min', 'Stretchen 5 min', 'Knieën intrekken op een fitbal', 'Voetboog optrekken', 'Kin intrekken', 'Cooling-down: wandelen en stretchen']) assert.equal(hasOwnStretch(['Back squat', n]), false, n);
  for (const n of ['Heupbuigerstretch', 'Kuitstretch tegen de muur', 'Couch stretch 65 s', '90/90 hamstringstretch']) assert.equal(hasOwnStretch(['Back squat', n]), true, n);
  assert.equal(hasOwnStretch(['Zonnegroet'], 'Yoga voor sporters'), true);
});
test('stretches follow the sport', () => {
  const m = (...n: string[]) => programStretch(n).after.map((x) => x.name).join(' ');
  assert.match(m('Inlopen 2 km', '3× 7 min intensieve duur, 3 min joggen', 'Uitlopen 1,5 km'), /Kuitstretch.*Hamstring/); assert.match(m('8 km extensieve duurloop'), /Heupbuiger/);
  assert.match(m('Uitzwemmen 200 m', '4× 100 m zwemmen'), /Lat-stretch.*Schouder/); assert.doesNotMatch(m('4× 100 m zwemmen'), /Kuit/);
  assert.match(m('90 min fietsen'), /Quadriceps.*Heupbuiger/);
});

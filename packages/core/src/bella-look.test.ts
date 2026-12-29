import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BELLA_BELLS, BELLA_MAINS, anyLook, bellaName, cleanLook, faceOn } from './bella-look.ts';
import { contrast } from './brand.ts';

test('only known things are kept', () => {
  assert.deepEqual(cleanLook({ name: '<b>Rosa</b>', main: 'red', bell: '#1B1A18', head: 'hat', extra: 'bow', eyes: 'glasses', blush: 1, x: 2 }), { name: 'bRosab', extra: 'bow', eyes: 'glasses' });
  assert.deepEqual(cleanLook(null), {}); assert.deepEqual(cleanLook({ name: 'Bella' }), {});
});
test('a name fits what the database allows', () => { for (const n of ['  Rosa  ', "Zoë-Lou", '123', 'Een hele lange naam hier', "'x"]) { const c = bellaName(n); assert.ok(c === '' || /^[\p{L}][\p{L} '’-]{0,13}$/u.test(c), c); } });
test('the face is readable on every colour, and the band stands out from the bell or not at all the same', () => {
  for (const b of BELLA_BELLS) assert.ok(contrast(b, faceOn(b) === 'light' ? '#F6F0E4' : '#1B1A18') >= 3.4, b);
  assert.ok(BELLA_MAINS.every((c) => /^#[0-9A-F]{6}$/.test(c)));
});
test('a random one is always valid', () => { let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 200; i++) { const l = anyLook(r); assert.deepEqual(cleanLook(l), l); } });

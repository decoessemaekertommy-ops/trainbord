import assert from 'node:assert/strict';
import { test } from 'node:test';
import { remindersFor } from './remind.ts';

const now = new Date('2027-01-04T10:00'), c = (day: string, at: string | null = null, title = 'A') => ({ day, at: at && new Date(`${day}T${at}`).toISOString(), title, minutes: 45 });
const hm = (d: Date) => `${d.getDate()} ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;

test('a reminder at the chosen hour, and none for an hour that has passed', () => {
  const r = remindersFor([c('2027-01-04'), c('2027-01-05'), c('2027-01-07')], 8, now);
  assert.deepEqual(r.map((x) => hm(x.at)), ['5 8:00', '7 8:00']);
  assert.equal(r[0].clock, null);
});
test('somebody who trains early hears it an hour before', () => {
  assert.deepEqual(remindersFor([c('2027-01-05', '07:00'), c('2027-01-06', '08:15'), c('2027-01-07', '18:30')], 8, now).map((x) => [hm(x.at), x.clock]), [['5 6:00', '07:00'], ['6 7:15', '08:15'], ['7 8:00', '18:30']]);
});
test('a training later today still counts when its hour is to come', () => {
  assert.deepEqual(remindersFor([c('2027-01-04', '18:00')], 12, now).map((x) => hm(x.at)), ['4 12:00']);
});
test('one a day, and never more than the phone keeps', () => {
  assert.equal(remindersFor([c('2027-01-05', null, 'A'), c('2027-01-05', null, 'B')], 8, now).length, 1);
  assert.equal(remindersFor(Array.from({ length: 20 }, (_, i) => c(`2027-01-${String(i + 5).padStart(2, '0')}`)), 8, now).length, 14);
});

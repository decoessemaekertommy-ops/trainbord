import test from 'node:test';
import assert from 'node:assert/strict';
import { ask, type BellaLang } from './bella.ts';
import { bella } from './bella-coach.ts';
import { FAQ_DATA, FAQ_IDS } from './faq-data.ts';
import { FAQ_ROWS, faqList, popular, searchFaq } from './faq.ts';

const nl = faqList();
test('the database is complete and every number is fixed', () => {
  assert.equal(new Set(FAQ_IDS).size, FAQ_IDS.length); assert.equal(nl.length, FAQ_IDS.length);
  assert.deepEqual(FAQ_IDS.slice(0, 3), ['losespeed', 'deficit', 'foodgoal']);
  const ids = new Set(nl.map((f) => f.id));
  for (const f of nl) {
    assert.ok(f.id > 0 && f.category && f.question && f.answer.length > 60 && f.tags.length && f.popularity === 0, f.key);
    assert.equal(f.related_questions.length, 3, f.key); assert.ok(f.related_questions.every((r) => ids.has(r) && r !== f.id), f.key);
  }
  assert.ok(FAQ_ROWS.reduce((n, r) => n + r.asked.length, 0) >= 310);
});

test('in three languages, and only what somebody can use', () => {
  for (const l of ['nl', 'en', 'fr'] as const) for (const who of ['c', 'a', 's'] as const) { const list = faqList(l, who); assert.ok(list.length > 185); assert.ok(list.every((f) => f.question && f.answer && f.category)); }
  assert.equal(faqList('nl', 'a').find((f) => f.key === 'painalone')!.question, 'Er doet iets pijn. Wat doe ik?');
  assert.ok(!faqList('en').some((f) => f.category === 'Voeding'));
});

test('every question of the list is found, on the page and in the chat', () => {
  const wrong: string[] = [];
  for (const l of FAQ_DATA.split('\n').filter((x) => x.includes('|'))) {
    const [key, , , , asked, better] = l.split('|');
    for (const q of [...asked.split(';'), ...better.split(';')].filter(Boolean)) if (searchFaq(nl, q, 'nl', 3)[0]?.key !== key) wrong.push(`page: ${q}`);
    for (const q of asked.split(';').filter(Boolean)) { const r = ask(q, 'nl', 's'); if (!(r.kind === 'answer' && r.answer.id === key)) wrong.push(`chat: ${q}`); }
  }
  assert.deepEqual(wrong, []);
});

test('searching in own words, with half words and mistakes', () => {
  for (const [q, l, key] of [['buikvet kwijt', 'nl', 'bellyfat'], ['creatin', 'nl', 'creatine'], ['hoeveel eiwt', 'nl', 'proteinneed'], ['elastieken', 'nl', 'homegear'], ['ik ben altijd moe', 'nl', 'tiredafter'], ['push pull', 'nl', 'splitplans'], ['zwanger trainen', 'nl', 'pregnantfit'],
    ['sore muscles', 'en', 'whatsore'], ['protein per day', 'en', 'proteinneed'], ['courbatures', 'fr', 'whatsore'], ['marathon', 'nl', 'raceprep']] as [string, BellaLang, string][]) { const r = searchFaq(faqList(l), q, l, 5).map((f) => f.key); assert.ok(r.includes(key), `${q}: ${r}`); }
  for (const q of ['', 'a', 'hoofdstad van frankrijk', 'qwertyuiop']) assert.equal(searchFaq(nl, q, 'nl').length, 0, q);
});

test('most read on top, and no made-up numbers', () => {
  assert.equal(popular(nl).counted, false); assert.equal(popular(nl).list.length, 6);
  const times = { creatine: 9, sauna: 4, rpe: 7, eggs: 1, sugar: 2, binge: 50, walking: 3 }, p = popular(faqList('nl', 's', times));
  assert.ok(p.counted); assert.deepEqual(p.list.map((f) => f.key), ['creatine', 'rpe', 'sauna', 'walking', 'sugar', 'eggs']);
});

test('health first: a doctor where it is needed, and no food tips next to binge eating', () => {
  for (const k of ['pregnantfit', 'painalone', 'overuse', 'sickcold', 'binge', 'mental']) assert.ok(nl.find((f) => f.key === k)!.medical, k);
  const b = bella('Hoe voorkom ik eetbuien?', 'nl', 's', null); assert.ok(b.kind === 'answer' && b.answer.id === 'binge' && !b.also.length);
  assert.ok(!nl.find((f) => f.key === 'binge')!.related_questions.some((id) => /voeding|afvallen/i.test(nl.find((f) => f.id === id)!.category)));
  const i = bella('Hoe ga ik veilig opnieuw sporten na een blessure?', 'nl', 's', null); assert.ok(i.kind === 'answer' && i.answer.id === 'backafterinjury');
});

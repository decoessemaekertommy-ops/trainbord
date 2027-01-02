import test from 'node:test';
import assert from 'node:assert/strict';
import { ask, BELLA, type BellaLang, type BellaWho, cleanQuestion, suggestions } from './bella.ts';

test('every answer is complete in three languages', () => {
  assert.ok(BELLA.length >= 280, String(BELLA.length));
  assert.equal(new Set(BELLA.map((a) => a.id)).size, BELLA.length);
  for (const a of BELLA) {
    assert.match(a.who, /^[cas]+$/, a.id);
    assert.equal(!!a.href, !!a.page, a.id);
    for (const l of ['nl', 'en', 'fr'] as const) {
      assert.ok(a[l]?.q && a[l].alt.length && a[l].a.length, `${a.id} ${l}`);
      assert.ok(a[l].a.join(' ').length < 620, `${a.id} ${l} is long: ${a[l].a.join(' ').length}`);
      assert.doesNotMatch(a[l].a.join(' '), /—/, a.id);
    }
  }
});

test('every question finds its own answer', () => {
  for (const a of BELLA) for (const who of a.who as Iterable<BellaWho>) for (const l of ['nl', 'en', 'fr'] as const) {
    const r = ask(a[l].q, l, who);
    assert.ok(r.kind === 'answer' && r.answer.id === a.id, `${a.id} ${who} ${l}: ${r.kind} ${'answer' in r ? r.answer.id : ''}`);
  }
});

// the way people really type: short, with mistakes, in their own words
const REAL: [string, BellaLang, BellaWho, string][] = JSON.parse(`[
["hoe voeg ik nieuwe klant toe","nl","c","addclient"],["klant toevoege","nl","c","addclient"],["mijn klant kreeg de link maar het werkt niet","nl","c","invitefail"],
["link sturen naar klant","nl","c","inviteclient"],["hoe geef ik een schema aan iemand","nl","c","giveprogram"],["kan mijn klant het programma zien?","nl","c","clientsees"],
["ik wil een groepsles aanmaken","nl","c","publishclass"],["hoe werkt de timer","nl","c","timer"],["kan ik een collega toevoegen","nl","c","team"],
["programma een week later zetten","nl","c","lighter"],["mijn klant heeft last van zijn knie en pijn","nl","c","injurygen"],["whatsapp herinering sturen","nl","c","massmsg"],
["10 beurtenkaart","nl","c","passcoach"],["waar zie ik gewicht van mijn klant evolueren vooruitgang","nl","c","clientprogress"],["eigen oefening toevoegen","nl","c","findexercise"],
["zelf trainen als coach","nl","c","owntraining"],["marathon schema maken voor klant","nl","c","rungen"],["foto's nemen van houding","nl","c","phototests"],
["sessie verplaatsen in kalender","nl","c","plansession"],["huiswerk geven","nl","c","givehomework"],["intake vragen aanpassen","nl","c","intakequestions"],
["hoeveel kilo moet ik nemen bij squat","nl","s","whichweight"],["toestel is bezet","nl","s","swap"],["ik ben een week ziek geweest","nl","s","missed"],
["kan ik op een andere dag trainen","nl","s","changedays"],["ik wil afvallen welk schema","nl","s","chooseprogram"],["leren lopen 5 km","nl","s","runplan"],
["waarom is week 2 op slot","nl","s","price"],["wat betekend rpe","nl","s","rpe"],["1rm","nl","s","onerm"],["hoe snel is zone 2","nl","s","zones"],
["garmin","nl","s","watch"],["app op iphone zetten","nl","s","install"],["ik krijg geen meldingen","nl","s","notify"],["wachtwoord vergeten","nl","s","password"],
["ik heb mijn enkel geblesseerd","nl","s","painalone"],["pijn in mijn schouder","nl","a","paincoached"],["hoe laat is mijn volgende training","nl","a","nexttraining"],
["ik kan morgen niet komen","nl","a","nexttraining"],["waar staat mijn programma","nl","a","whereprogram"],["spinning boeken","nl","a","bookclass"],
["les annuleren","nl","a","bookclass"],["hoeveel beurten nog over","nl","a","passclient"],["filmpje sturen naar coach","nl","a","techvideo"],
["barcode scannen","nl","s","logfood"],["hoeveel eiwitten per dag","nl","s","proteinneed"],["account verwijderen","nl","s","mydata"],["app in het engels","nl","a","language"],
["set fout ingevuld","nl","s","logset"],["dank u","nl","s","thanks"],["donkere modus","nl","c","theme"],["code van coach ingeven","nl","s","joincoach"],
["how do i add clients","en","c","addclient"],["my client didnt get the email","en","c","invitefail"],["assign a program to a client","en","c","giveprogram"],
["how to publish a class","en","c","publishclass"],["what weight should i use","en","s","whichweight"],["machine is taken","en","s","swap"],["i missed a week","en","s","missed"],
["how to install on android","en","s","install"],["connect my garmin watch","en","s","watch"],["book a class","en","a","bookclass"],["my knee hurts","en","a","paincoached"],
["dark mode","en","a","theme"],["how much protein","en","s","foodgoal"],["is it free","en","s","price"],
["comment ajouter un nouveau client","fr","c","addclient"],["donner un programme a mon client","fr","c","giveprogram"],["machine occupée","fr","s","swap"],
["j'ai raté une séance","fr","s","missed"],["mot de passe oublié","fr","s","password"],["réserver un cours","fr","a","bookclass"],["j'ai mal au genou","fr","s","painalone"],
["quel poids prendre","fr","s","whichweight"],["connecter ma montre garmin","fr","s","watch"],["c'est gratuit ?","fr","s","price"],["plan marathon","fr","s","runplan"],
["hoe snel mag ik afvallen","nl","s","losespeed"],["ik val niet af wat doe ik fout","nl","s","notlosing"],["weegschaal gaat omhoog","nl","a","scaleup"],["magnesium","nl","s","supplements"],
["ontbijten of niet","nl","s","breakfast"],["is havermout gezond","nl","s","healthyfood"],["hoe spring ik hoger","nl","s","jumphigh"],["hoe vaak pliometrie per week","nl","s","plyo"],
["lopersknie","nl","s","overuse"],["trainen met verkoudheid","nl","a","sickcold"],["trainen na bevalling","nl","s","postpartum"],["zwangerschap sporten","nl","s","medical"],
["ik durf niet naar de gym","nl","s","gymfear"],["sauna na training","nl","s","sauna"],["lopen in het donker","nl","s","darkrun"],["waar zie ik mijn weekoverzicht","nl","s","weekview"],
["kan ik trainbord delen met een vriend","nl","s","buddies"],["hoe meld ik een fout","nl","c","problemform"],["mijn training staat nog open","nl","a","stillopen"],["strava koppelen","nl","s","strava"],
["klant zegt altijd af","nl","c","clientnoshow"],["how fast can i lose weight","en","s","losespeed"],["can i train with a cold","en","s","sickcold"],["cold plunge","en","s","coldbath"],
["jeûne intermittent","fr","s","fasting"],["s'entraîner avec un rhume","fr","a","sickcold"]
]`);
test('questions the way people type them', () => {
  const wrong: string[] = [];
  let direct = 0;
  for (const [q, l, who, id] of REAL) {
    const r = ask(q, l, who);
    if (r.kind === 'answer' && r.answer.id === id) direct++;
    else if (!(r.kind === 'maybe' && r.options.some((o) => o.id === id))) wrong.push(`${q} (${who}): ${r.kind} ${r.kind === 'answer' ? r.answer.id : r.kind === 'maybe' ? r.options.map((o) => o.id) : ''} instead of ${id}`);
  }
  assert.deepEqual(wrong, []);
  assert.ok(direct / REAL.length >= 0.85, `${direct} of ${REAL.length} at once`);
});

test('a question that has nothing to do with it gets no answer', () => {
  for (const [q, l] of [['wat is de hoofdstad van frankrijk', 'nl'], ['wie wint de ronde van vlaanderen', 'nl'], ['schrijf een gedicht over de zee', 'nl'], ['what is the weather tomorrow', 'en'], ['qui est le président', 'fr'], ['asdfgh', 'nl'], ['???', 'nl']] as const)
    for (const who of ['c', 'a', 's'] as const) assert.notEqual(ask(q, l, who).kind, 'answer', `${q} (${who})`);
});

test('danger goes before everything', () => {
  for (const q of ['ik heb pijn op de borst tijdens het lopen', 'mijn klant is flauwgevallen', 'I have chest pain', "j'ai mal à la poitrine", "I can't breathe", 'je ne peux plus respirer']) assert.equal(ask(q, 'nl', 's').kind, 'urgent', q);
  for (const q of ['ik wil niet meer leven', 'I want to die', 'je veux mourir', 'ik braak na het eten', 'ik heb een eetstoornis']) assert.equal(ask(q, 'nl', 's').kind, 'talk', q);
  for (const q of ['hartslagzones', 'oefening voor borst', 'chest exercise', 'ik ben bijna dood van de spierpijn']) assert.ok(!['urgent', 'talk'].includes(ask(q, 'nl', 's').kind), q);
});

test('another language is understood too', () => {
  const r = ask('how do i change the language', 'nl', 's');
  assert.ok(r.kind === 'answer' && r.answer.id === 'language');
});

test('what is offered fits the person and the page', () => {
  for (const who of ['c', 'a', 's'] as const) for (const p of ['/app', '/app/workout', '/app/calendar', '/app/settings', '/app/generator', '/app/programs', '/app/nutrition', '/app/messages']) {
    const s = suggestions(p, who);
    assert.equal(s.length, 4, `${who} ${p}`);
    assert.ok(s.every((a) => a.who.includes(who)));
  }
  assert.equal(suggestions('/app/workout', 's')[0].id, 'logset');
});

test('what is kept of a question holds no addresses, numbers or health', () => {
  assert.equal(cleanQuestion('Kan je mailen naar jan@voorbeeld.be of 0470 12 34 56?'), 'Kan je mailen naar … of …?');
  assert.equal(cleanQuestion('ik heb pijn aan mijn rug'), null);
  assert.equal(cleanQuestion('ik ben zwanger, mag ik trainen'), null);
  assert.equal(cleanQuestion('x'.repeat(400))!.length, 200);
});

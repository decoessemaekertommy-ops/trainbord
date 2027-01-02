// Bella, the help bot: finds the answer that fits a question best. No AI and no server: the questions and answers are in
// bella-answers.ts and the search runs on the device. It reads Dutch, English and French, forgives typing mistakes,
// and says so when it does not know instead of guessing.
import { ANSWERS } from './bella-answers.ts';
import { BODY } from './bella-body.ts';
import { FAQ_ANSWERS } from './bella-faq.ts';
import { FOOD } from './bella-food.ts';
import { MORE } from './bella-more.ts';
import { TRAINING } from './bella-training.ts';
import { FAQ_DATA } from './faq-data.ts';

export type BellaLang = 'nl' | 'en' | 'fr';
/** c: coach, a: athlete with a coach, s: athlete on their own */
export type BellaWho = 'c' | 'a' | 's';
export type Answer = { id: string; who: string; href?: string; page?: string } & Record<BellaLang, { q: string; alt: string[]; a: string[] }>;
export type Found =
  | { kind: 'answer'; answer: Answer; also: Answer[]; score?: number }
  | { kind: 'maybe'; options: Answer[] }
  | { kind: 'urgent' | 'talk' | 'none' };

const LANG: Record<string, BellaLang> = { N: 'nl', E: 'en', F: 'fr' };
export function parseAnswers(text: string): Answer[] {
  return text.trim().split(/\n\n+(?=@)/).map((block) => {
    const [head, ...lines] = block.split('\n');
    const [id, who, href, ...page] = head.slice(1).split(' ');
    const out = { id, who, ...(href ? { href, page: page.join(' ') } : {}) } as Answer;
    let at: BellaLang = 'nl';
    for (const l of lines) {
      const mark = l[0], body = l.slice(2).trim();
      if (LANG[mark]) { at = LANG[mark]; out[at] = { q: body, alt: [], a: [] }; }
      else if (mark === '=') out[at].a.push(body);
      else out[at].alt = body.split(';').map((x) => x.trim()).filter(Boolean);
    }
    return out;
  });
}
export const BELLA: Answer[] = [ANSWERS, TRAINING, FOOD, BODY, MORE, FAQ_ANSWERS].flatMap(parseAnswers);
// every way the question page knows to ask something (faq-data.ts) is understood in the chat too
const ALSO: Record<string, string[]> = { makeprogram: ['genprogram'], painalone: ['paincoached'] };
for (const l of FAQ_DATA.split('\n')) {
  const [key, , , , asked] = l.split('|'); if (!asked) continue;
  for (const id of [key, ...(ALSO[key] ?? [])]) BELLA.find((a) => a.id === id)?.nl.alt.push(...asked.split(';').map((x) => x.trim()).filter(Boolean));
}

// ── words ─────────────────────────────────────────────────────────────────────────────────────────────
export const plainText = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/[’'`]/g, ' ').replace(/[^a-z0-9/]+/g, ' ').trim();
/** "Does not work" is one idea; its separate words say little. */
const joined = (s: string) => s.replace(/\b(?:(?:werkt|werken|lukt|gaat|doet het) (?:\w+ )?niet|does ?n ?t work|does not work|do not work|not working|(?:marche|fonctionne|marchent) pas)\b/g, ' kapot ');

// words that say nothing about the subject
const STOP: Record<BellaLang, Set<string>> = {
  nl: new Set('de het een en of ik je jij jouw mijn me mij we wij ons u uw hij zij ze hun zijn is ben bent was waren word wordt wat waar hoe waarom welke welk wie kan kun kunnen moet moeten mag wil willen zou gaat ga gaan doe doen doet dat dit die deze er in op aan van voor met naar bij uit om te tot door over als dan ook nog niet geen al wel maar eens even graag aub hallo hey nu hier daar zo heb hebt heeft hebben krijg iets iemand zien zie steeds altijd gewoon eigenlijk via werkt werken werk lukt helpen help'.split(' ')),
  en: new Set('the a an and or i you your my me we our he she they their his her it its is am are was were be been do does did can could may must should would will what where how why which who that this these those there in on at of for with to from by out about as if then also not no but please hi hey now here so have has had get got something someone see just always really via want need im i m s t ve work works working help use tell'.split(' ')),
  fr: new Set('le la les l un une des du de d et ou je j tu t mon ma mes ton ta tes me m moi toi nous vous notre votre nos vos il elle ils elles son sa ses leur est es suis sont etait etre ai as a ont avoir que qu qui quoi quel quelle quels quelles ou comment pourquoi peux peut puis puisse dois doit faut veux voudrais fais fait faire ce cet cette ces c y en dans sur sous a au aux pour par avec vers se s ne n pas plus si alors aussi mais svp ici la encore quelque chose toujours via marche fonctionne aide aider'.split(' ')),
};
// one idea, several words: they all count as the first one
const SAME: string[][] = [
  ['klant', 'klanten', 'client', 'clients', 'cliente', 'pupil', 'atleet', 'atleten', 'athlete', 'athletes', 'sporter', 'sporters', 'sportif', 'sportifs'],
  ['coach', 'coaches', 'coachs', 'trainer', 'trainers', 'pt', 'entraineur', 'lesgever'],
  ['training', 'trainingen', 'workout', 'workouts', 'sessie', 'sessies', 'session', 'sessions', 'seance', 'seances', 'entrainement', 'entrainements'],
  ['programma', 'programmas', 'schema', 'schemas', 'trainingsschema', 'trainingschema', 'trainingsprogramma', 'program', 'programs', 'programme', 'programmes', 'plan', 'plans'],
  ['les', 'lessen', 'groepsles', 'groepslessen', 'class', 'classes', 'lesson', 'cours'],
  ['gewicht', 'gewichten', 'kilo', 'kilos', 'kg', 'weight', 'weights', 'poids', 'charge', 'charges'],
  ['telefoon', 'gsm', 'mobiel', 'iphone', 'android', 'phone', 'telephone', 'smartphone', 'mobile'],
  ['verwijder', 'verwijderen', 'wissen', 'weghalen', 'deleten', 'delete', 'remove', 'supprimer', 'effacer'],
  ['wijzig', 'wijzigen', 'veranderen', 'verander', 'aanpassen', 'bewerken', 'change', 'edit', 'modify', 'changer', 'modifier'],
  ['verplaats', 'verplaatsen', 'verschuiven', 'verzetten', 'opschuiven', 'move', 'reschedule', 'deplacer', 'decaler'],
  ['koppel', 'koppelen', 'verbinden', 'gekoppeld', 'connect', 'connected', 'link', 'linken', 'connecter', 'connecte', 'lien'],
  ['oefening', 'oefeningen', 'exercise', 'exercises', 'exercice', 'exercices'],
  ['eten', 'voeding', 'voedsel', 'food', 'nutrition', 'eat', 'eating', 'manger', 'alimentation', 'nourriture', 'aliment'],
  ['pijn', 'pain', 'hurts', 'hurt', 'douleur', 'mal', 'zeer'],
  ['blessure', 'blessures', 'geblesseerd', 'injury', 'injuries', 'injured', 'blesse'],
  ['betalen', 'betaling', 'prijs', 'kost', 'kosten', 'gratis', 'abonnement', 'price', 'cost', 'costs', 'free', 'pay', 'payment', 'subscription', 'prix', 'coute', 'cout', 'gratuit', 'gratuite', 'payer', 'paiement'],
  ['uitnodig', 'uitnodigen', 'uitnodiging', 'invite', 'invitation', 'inviter'],
  ['inloggen', 'aanmelden', 'login', 'signin', 'log', 'connexion'],
  ['bericht', 'berichten', 'message', 'messages', 'chat', 'sms', 'bericht'],
  ['melding', 'meldingen', 'notificatie', 'notificaties', 'notification', 'notifications', 'herinnering', 'herinneringen', 'reminder', 'reminders', 'rappel', 'rappels'],
  ['horloge', 'smartwatch', 'watch', 'montre'],
  ['groepstraining', 'groep', 'group', 'groupe'],
  ['materiaal', 'toestel', 'toestellen', 'equipment', 'material', 'machine', 'machines', 'materiel'],
  ['kapot', 'stuk', 'fout', 'fouten', 'bug', 'error', 'errors', 'broken', 'wrong', 'erreur', 'erreurs', 'panne'],
  ['noteer', 'noteren', 'invullen', 'invoeren', 'loggen', 'enter', 'noter', 'remplir'],
];
/** Rough word stems, so "trainingsdagen" and "trainingsdag" meet. */
function stem(w: string, lang: BellaLang): string {
  if (w.length <= 3 || /\d/.test(w)) return w;
  const cut = lang === 'nl' ? /(?:tjes|tje|jes|je|en|er|s|t|e)$/ : lang === 'en' ? /(?:ing|ed|es|s|e)$/ : /(?:ements|ement|ations|ation|ees|ee|ent|er|ez|es|s|e)$/;
  const out = w.replace(cut, '');
  return (out.length >= 3 ? out : w).replace(/(.)\1$/, '$1');
}
const canon = new Map<string, string>();
for (const g of SAME) for (const w of g) if (!canon.has(w)) canon.set(w, `=${g[0]}`);
const STEMS = new Map<BellaLang, Map<string, string>>((['nl', 'en', 'fr'] as const).map((l) => [l, new Map([...canon].map(([w, c]) => [stem(w, l), c]))]));

export function words(s: string, lang: BellaLang): string[] {
  const all = joined(plainText(s)).split(' ').filter(Boolean);
  const kept = all.filter((w) => !STOP[lang].has(w));
  return [...new Set((kept.length ? kept : all).map((w) => canon.get(w) ?? STEMS.get(lang)!.get(stem(w, lang)) ?? stem(w, lang)))];
}

/** Typing mistakes: letters missing, added, changed or swapped. */
export function distance(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 3;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[a.length][b.length];
}
/** How well two words fit: 1 the same, less for a typing mistake or a word inside a longer one, 0 not at all. */
export function fits(a: string, b: string): number {
  if (a === b) return 1;
  if (a[0] === '=' || b[0] === '=') return 0;   // the group itself was already recognised
  const short = Math.min(a.length, b.length);
  if (short >= 5 && (a.startsWith(b) || b.startsWith(a))) return 0.85;
  if (short >= 6 && (a.endsWith(b) || b.endsWith(a))) return 0.7;
  if (short < 5) return 0;
  const n = distance(a, b);
  return n === 1 ? 0.85 : n === 2 && short >= 8 ? 0.75 : 0;
}

// ── searching ─────────────────────────────────────────────────────────────────────────────────────────
type Line = { answer: Answer; lang: BellaLang; w: string[]; t: string; main: boolean };
const LINES: Line[] = BELLA.flatMap((answer) => (['nl', 'en', 'fr'] as const).flatMap((lang) =>
  [answer[lang].q, ...answer[lang].alt].map((t, i) => ({ answer, lang, w: words(t, lang), t: plainText(t), main: !i }))));
// a word that belongs to few answers says more than one that is everywhere
const seenIn = new Map<string, Set<string>>();
for (const l of LINES) for (const w of l.w) { const k = `${l.lang} ${w}`; if (!seenIn.has(k)) seenIn.set(k, new Set()); seenIn.get(k)!.add(l.answer.id); }
const vocab = new Map<BellaLang, string[]>((['nl', 'en', 'fr'] as const).map((l) => [l, [...seenIn.keys()].filter((k) => k.startsWith(l)).map((k) => k.slice(3))]));
const worth = (w: string, lang: BellaLang) => 1 + Math.log(BELLA.length / (seenIn.get(`${lang} ${w}`)?.size ?? 1));

function rank(question: string, lang: BellaLang, who: BellaWho, app: BellaLang = lang): { answer: Answer; score: number }[] {
  // a word Bella does not know is first read as the nearest one she does know
  // the small words of the app's own language say nothing in another one either: "wat" is not the watt of a bike
  const small = lang === app ? question : plainText(question).split(' ').filter((w) => !STOP[app].has(w)).join(' ') || question;
  const asked = words(small, lang).map((w) => {
    if (seenIn.has(`${lang} ${w}`)) return { w, sure: 1, known: true };
    let best = '', s = 0;
    for (const v of vocab.get(lang)!) { const f = fits(w, v); if (f > s) { s = f; best = v; } }
    return s ? { w: best, sure: s, known: true } : { w, sure: 1, known: false };
  });
  if (!asked.some((x) => x.known)) return [];
  const typed = plainText(question), total = asked.reduce((n, x) => n + (x.known ? worth(x.w, lang) : 3.4), 0);
  const best = new Map<string, { answer: Answer; score: number }>();
  const whole = new Map<string, Set<string>>();
  for (const l of LINES) if (l.lang === lang && l.answer.who.includes(who)) { if (!whole.has(l.answer.id)) whole.set(l.answer.id, new Set()); for (const w of l.w) whole.get(l.answer.id)!.add(w); }
  for (const l of LINES) {
    if (l.lang !== lang || !l.answer.who.includes(who) || !l.w.length) continue;
    let hit = 0, back = 0, wide = 0;
    for (const x of asked) {
      const f = Math.max(0, ...l.w.map((w) => fits(x.w, w)));
      hit += f * x.sure * worth(x.w, lang);
      if (whole.get(l.answer.id)!.has(x.w)) wide += x.sure * worth(x.w, lang);
    }
    let size = 0;
    for (const w of l.w) { size += worth(w, lang); back += Math.max(0, ...asked.map((x) => fits(x.w, w) * x.sure)) * worth(w, lang); }
    // word for word the same counts a little more, the question itself the most
    const score = 0.45 * (hit / total) + 0.35 * (back / size) + 0.2 * (wide / total) + (l.t === typed ? (l.main ? 0.2 : 0.1) : 0);
    const had = best.get(l.answer.id);
    if (!had || score > had.score) best.set(l.answer.id, { answer: l.answer, score });
  }
  return [...best.values()].sort((a, b) => b.score - a.score);
}

// Never a normal answer: danger for the body, and somebody who does not want to go on. These go before everything else.
const URGENT = /pijn (?:op|in|aan) (?:de|mijn|m n|zijn|haar) (?:borst|hart)|borstpijn|hartaanval|flauwgevallen|flauw ?gevallen|bewusteloos|valt flauw|val flauw|(?:krijg|krijgt) geen (?:adem|lucht)|chest pain|pain in (?:my|his|her|the) chest|heart attack|fainted|passed out|unconscious|can ?not breathe|cant breathe|can t breathe|douleur (?:a|dans) la poitrine|mal a la poitrine|crise cardiaque|evanoui|inconscient|(?:peux|peut|arrive) (?:pas|plus) (?:a )?respirer/;
const TALK = /zelfmoord|zelfdoding|(?:wil|zou) (?:niet meer|liever niet) leven|wil (?:dood|sterven)|mezelf (?:pijn|iets aan)|mij zelf (?:pijn|iets aan)|suicid|kill myself|want to die|end my life|hurt myself on purpose|self harm|veux mourir|me tuer|plus envie de vivre|me faire du mal|(?:braak|overgeef|overgeven|laxeer)\w* (?:na|om)|eetstoornis|eating disorder|make myself (?:sick|vomit|throw up)|trouble alimentaire|me fais vomir|anorexi|boulimi|bulimi/;

export function ask(question: string, lang: BellaLang, who: BellaWho): Found {
  const t = plainText(question);
  if (!t) return { kind: 'none' };
  if (TALK.test(t)) return { kind: 'talk' };
  if (URGENT.test(t)) return { kind: 'urgent' };
  // first in the language of the app; a question in another language is recognised too, the answer stays in the app's language
  const all = new Map<string, { answer: Answer; score: number }>();
  for (const l of [lang, ...(['nl', 'en', 'fr'] as const).filter((x) => x !== lang)]) for (const r of rank(question, l, who, lang)) {
    const s = l === lang ? r.score : r.score * 0.95, had = all.get(r.answer.id);
    if (!had || s > had.score) all.set(r.answer.id, { answer: r.answer, score: s });
  }
  const list = [...all.values()].sort((a, b) => b.score - a.score), top = list[0];
  if (!top || top.score < 0.36) return { kind: 'none' };
  const near = list.slice(1).filter((x) => x.score >= Math.max(0.36, top.score - 0.25));
  if (top.score >= 0.62 || (top.score >= 0.5 && (!near.length || top.score - near[0].score >= 0.12))) return { kind: 'answer', answer: top.answer, score: top.score, also: near.slice(0, 2).map((x) => x.answer) };
  return { kind: 'maybe', options: [top, ...near].slice(0, 3).map((x) => x.answer) };
}

// ── what to offer before anything is asked ────────────────────────────────────────────────────────────
const FIRST: Record<BellaWho, string[]> = {
  c: ['addclient', 'giveprogram', 'generator', 'inviteclient', 'clientsees', 'plansession'],
  a: ['nexttraining', 'whereprogram', 'bookclass', 'rpe', 'checkin', 'install'],
  s: ['chooseprogram', 'startworkout', 'whichweight', 'missed', 'swap', 'rpe'],
};
const ON_PAGE: [RegExp, string[]][] = [
  [/^\/app\/workout/, ['logset', 'whichweight', 'rest', 'swap', 'rpe', 'finish', 'livesession', 'plates']],
  [/^\/app\/calendar/, ['changedays', 'missed', 'bookclass', 'nexttraining', 'plansession', 'publishclass']],
  [/^\/app\/progress/, ['progress', 'bellagrow', 'onerm', 'measure', 'badges']],
  [/^\/app\/nutrition/, ['foodgoal', 'logfood', 'water', 'recipes']],
  [/^\/app\/generator/, ['generator', 'material', 'timer', 'saveworkout', 'injurygen', 'goalrisk']],
  [/^\/app\/(?:library|programs?)/, ['giveprogram', 'editprogram', 'findexercise', 'chooseprogram', 'makeprogram', 'price', 'changedays', 'stopprogram']],
  [/^\/app\/athletes/, ['addclient', 'inviteclient', 'intakecoach', 'livesession', 'clientsees', 'phototests']],
  [/^\/app\/messages/, ['massmsg', 'msgcoach']], [/^\/app\/check-ins/, ['checkinscoach']], [/^\/app\/team/, ['team', 'endclient']],
  [/^\/app\/settings/, ['notify', 'install', 'language', 'mydata', 'joincoach', 'owntraining']],
];
/** Four questions that fit the page somebody is on. */
export function suggestions(path: string, who: BellaWho, n = 4): Answer[] {
  const here = ON_PAGE.find(([p]) => p.test(path))?.[1] ?? [];
  return [...new Set([...here, ...FIRST[who]])].map((id) => BELLA.find((a) => a.id === id)!).filter((a) => a.who.includes(who)).slice(0, n);
}

/** What is kept of a question Bella could not answer: no e-mail addresses, links or long numbers. Null when it is about pain or health. */
export function cleanQuestion(q: string): string | null {
  const t = plainText(q);
  if (URGENT.test(t) || TALK.test(t) || /pijn|ziek|zwanger|medic|dokter|arts|blessure|geblesseerd|operatie|hart|diabet|depress|pain|hurt|ill\b|sick|pregnan|doctor|injur|surgery|disease|douleur|mal\b|malade|enceinte|medecin|blesse|maladie/.test(t)) return null;
  const out = q.replace(/\S+@\S+/g, '…').replace(/https?:\S+|www\.\S+/gi, '…').replace(/\+?\d[\d\s./-]{6,}\d/g, '…').replace(/\s+/g, ' ').trim().slice(0, 200);
  return out.length >= 3 ? out : null;
}

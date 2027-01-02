// The question page: every answer with its category, level, tags and follow-up questions, and a search that forgives typing
// mistakes. The texts are Bella's own (bella-*.ts), so the page and the chat never say something different.
import { type Answer, BELLA, type BellaLang, type BellaWho, fits, parseAnswers, plainText, words } from './bella.ts';
import { FAQ_ONLY } from './bella-faq.ts';
import { FAQ_DATA, FAQ_IDS } from './faq-data.ts';

/** One question, in the shape other systems can take over too. `key` and everything after popularity is extra. */
export type Faq = {
  id: number; category: string; question: string; answer: string; difficulty: 'Beginner' | 'Gevorderd'; tags: string[]; related_questions: number[]; popularity: number;
  key: string; also_asked: string[]; medical: boolean; sources: { name: string; url: string }[]; link?: { href: string; page: string };
};

const SOURCE = {
  who: { name: 'WHO Guidelines on physical activity and sedentary behaviour (2020)', url: 'https://www.ncbi.nlm.nih.gov/books/NBK566048/' },
  sugar: { name: 'WHO Guideline: sugars intake for adults and children (2015)', url: 'https://www.ncbi.nlm.nih.gov/books/NBK285538/' },
  protein: { name: 'ISSN position stand: protein and exercise (2017)', url: 'https://pubmed.ncbi.nlm.nih.gov/28642676/' },
  creatine: { name: 'ISSN position stand: creatine supplementation (2017)', url: 'https://pubmed.ncbi.nlm.nih.gov/28615996/' },
  volume: { name: 'Schoenfeld e.a.: weekly training volume and muscle mass (2016)', url: 'https://doi.org/10.1080/02640414.2016.1210197' },
  often: { name: 'Schoenfeld e.a.: training frequency and hypertrophy (2016)', url: 'https://pubmed.ncbi.nlm.nih.gov/27102172/' },
  sleep: { name: 'AASM and SRS: recommended amount of sleep for adults (2015)', url: 'https://pubmed.ncbi.nlm.nih.gov/25979105/' },
  pregnant: { name: 'NCBI Bookshelf: exercise during pregnancy (ACOG)', url: 'https://www.ncbi.nlm.nih.gov/books/NBK582697/' },
  eating: { name: 'Gezondheid en Wetenschap: eetstoornissen', url: 'https://www.gezondheidenwetenschap.be/richtlijnen/eetstoornissen-bij-kinderen-en-adolescenten' },
};
// only where the answer really rests on it
const FROM: Partial<Record<string, (keyof typeof SOURCE)[]>> = {
  daysweek: ['who'], cardiooften: ['who'], shortworkout: ['who'], walking: ['who'], mental: ['who'], stamina: ['who'], sugar: ['sugar'],
  proteinneed: ['protein'], proteinwhen: ['protein'], proteinpowder: ['protein'], keepmuscle: ['protein'], buildmuscle: ['volume', 'often', 'protein'], setsweek: ['volume'], musclefreq: ['often'], creatine: ['creatine'],
  sleeptrain: ['sleep'], sleepbetter: ['sleep'], recoverfast: ['sleep'], pregnantfit: ['pregnant'], binge: ['eating'],
};
/** Answers that send somebody to a doctor, midwife, physiotherapist or dietitian: the page says so above the answer. */
const MEDICAL = new Set('pregnantfit postpartum medical painalone paincoached injurygen overuse sorenessorinjury backafterinjury sickcold lowerback strongknees necktrain clicking wrists binge mental menopause cramps'.split(' '));

const CATEGORY: Record<string, [string, string]> = {
  'Afvallen en vetverlies': ['Losing weight and fat', 'Perte de poids et de graisse'], Spieropbouw: ['Building muscle', 'Prise de muscle'], 'Beginnen met fitness': ['Starting with fitness', 'Débuter le fitness'],
  Voeding: ['Food', 'Alimentation'], 'Cardio en conditie': ['Cardio and fitness', 'Cardio et condition'], 'Lopen en duursport': ['Running and endurance', 'Course et endurance'], 'Buik en core': ['Abs and core', 'Abdos et tronc'],
  "Trainingsschema's": ['Training plans', "Programmes d'entraînement"], 'Thuis trainen': ['Training at home', "S'entraîner à la maison"], 'Herstel en slaap': ['Recovery and sleep', 'Récupération et sommeil'], Supplementen: ['Supplements', 'Compléments'],
  Sportprestaties: ['Sports performance', 'Performances sportives'], 'Vrouwen en fitness': ['Women and fitness', 'Femmes et fitness'], 'Blessures en veiligheid': ['Injuries and safety', 'Blessures et sécurité'],
  'Motivatie en gewoontes': ['Motivation and habits', 'Motivation et habitudes'], 'Meten en kennis': ['Measuring and knowledge', 'Mesures et connaissances'], 'Techniek en gevorderd': ['Technique and advanced', 'Technique et niveau avancé'],
};
/** The same question for somebody with a coach, or for a coach. */
const INSTEAD: Record<string, Partial<Record<BellaWho, string>>> = { painalone: { a: 'paincoached', c: 'injurygen' }, makeprogram: { c: 'genprogram' }, medical: { c: 'medicalclient' } };
/** Shown on top while nobody has read anything yet. */
export const FAQ_FIRST = 'beginner losespeed buildmuscle daysweek proteinneed makeschedule homeplan motivation'.split(' ');

type Row = { key: string; category: string; level: string; tags: string[]; related: string[]; asked: string[] };
const split = (s: string, by: string) => s.split(by).map((x) => x.trim()).filter(Boolean);
export const FAQ_ROWS: Row[] = (() => {
  let category = ''; const out: Row[] = [];
  for (const l of split(FAQ_DATA, '\n')) {
    if (l.startsWith('# ')) { category = l.slice(2); continue; }
    const [key, level, tags, related, asked, better] = l.split('|');
    out.push({ key, category, level, tags: split(tags, ','), related: split(related, ','), asked: [...split(asked, ';'), ...split(better, ';')] });
  }
  return out;
})();
const ANSWER = new Map<string, Answer>([...BELLA, ...parseAnswers(FAQ_ONLY)].map((a) => [a.id, a]));
const ROW = new Map(FAQ_ROWS.map((r) => [r.key, r]));
export const faqId = (key: string) => FAQ_IDS.indexOf(key) + 1;
export const categoryName = (c: string, lang: BellaLang) => (lang === 'nl' ? c : CATEGORY[c]?.[lang === 'en' ? 0 : 1] ?? c);

/** Three follow-up questions: the ones that were chosen, then questions that point here, then the same category. */
function related(r: Row): string[] {
  const more = [...FAQ_ROWS.filter((x) => x.related.includes(r.key)), ...FAQ_ROWS.filter((x) => x.category === r.category)].map((x) => x.key);
  return [...new Set([...r.related, ...(r.related.length >= 3 || r.key === 'binge' ? [] : more)])].filter((k) => k !== r.key && ROW.has(k)).slice(0, 3);
}
/** The whole database in one language; `who` leaves out what somebody cannot use. Counts come from the server. */
export function faqList(lang: BellaLang = 'nl', who?: BellaWho, times: Record<string, number> = {}): Faq[] {
  const out: Faq[] = [];
  for (const r of FAQ_ROWS) {
    const first = ANSWER.get(r.key), a = first && who && !first.who.includes(who) ? ANSWER.get(INSTEAD[r.key]?.[who] ?? '') : first;
    if (!a || (who && !a.who.includes(who))) continue;
    out.push({
      id: faqId(r.key), category: categoryName(r.category, lang), question: a[lang].q, answer: a[lang].a.join('\n\n'), difficulty: r.level === 'B' ? 'Beginner' : 'Gevorderd',
      tags: lang === 'nl' ? r.tags : [], related_questions: related(r).map(faqId), popularity: times[r.key] ?? 0,
      key: r.key, also_asked: lang === 'nl' ? r.asked : [], medical: MEDICAL.has(a.id), sources: (FROM[r.key] ?? []).map((k) => SOURCE[k]), ...(a.href ? { link: { href: a.href, page: a.page! } } : {}),
    });
  }
  return out;
}

/** Most read first; until there are counts, a fixed list to start with. */
export function popular(list: Faq[], n = 6): { counted: boolean; list: Faq[] } {
  const read = list.filter((f) => f.popularity > 0 && f.key !== 'binge').sort((a, b) => b.popularity - a.popularity || a.id - b.id);
  if (read.length >= n) return { counted: true, list: read.slice(0, n) };
  return { counted: false, list: FAQ_FIRST.map((k) => list.find((f) => f.key === k)).filter((f): f is Faq => !!f).slice(0, n) };
}

type Entry = { f: Faq; lines: string[][]; exact: Set<string>; text: string };
const made = new WeakMap<Faq[], Entry[]>();
function entries(list: Faq[], lang: BellaLang): Entry[] {
  let e = made.get(list);
  if (!e) { e = list.map((f) => { const a = ANSWER.get(f.key)!; const all = [f.question, ...f.also_asked, ...(a[lang]?.alt ?? []), ...f.tags]; return { f, lines: all.map((l) => words(l, lang)), exact: new Set([f.question, ...f.also_asked].map(plainText)), text: ` ${plainText(`${all.join(' ')} ${f.category} ${f.answer}`)} ` }; }); made.set(list, e); }
  return e;
}
/** Search while somebody types: whole questions in their own words, half words, and typing mistakes. Best first. */
export function searchFaq(list: Faq[], query: string, lang: BellaLang, n = 12): Faq[] {
  const plain = plainText(query); if (plain.length < 2) return [];
  const asked = words(query, lang), all = entries(list, lang);
  // a word that is in few questions says more than one that is everywhere
  const near = (w: string, x: string) => Math.max(fits(w, x), w.length >= 3 && x.startsWith(w) ? 0.8 : 0);
  const weight = new Map(asked.map((w) => [w, 1 + Math.log(all.length / (1 + all.filter((e) => e.lines.some((l) => l.some((x) => near(w, x) > 0))).length))]));
  const total = asked.reduce((s, w) => s + Math.max(0.3, weight.get(w)!), 0) || 1;
  return all.map(({ f, lines, exact, text }) => {
    let best = 0;
    for (const l of lines) {
      if (!l.length) continue;
      let hit = 0; const used = new Set<string>();
      for (const w of asked) { let m = 0, at = ''; for (const x of l) { const v = near(w, x); if (v > m) { m = v; at = x; } } if (m) { hit += m * Math.max(0.3, weight.get(w)!); used.add(at); } }
      best = Math.max(best, 0.75 * (hit / total) + 0.25 * (used.size / l.length) * (hit > 0 ? 1 : 0));
    }
    const inText = plain.split(' ').filter((w) => w.length > 3 && text.includes(` ${w}`)).length / Math.max(1, plain.split(' ').length);
    return { f, s: best + 0.12 * inText + (exact.has(plain) ? 1 : 0) };
  }).filter((x) => x.s >= 0.34).sort((a, b) => b.s - a.s || b.f.popularity - a.f.popularity).slice(0, n).map((x) => x.f);
}

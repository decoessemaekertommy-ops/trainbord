// Bella as a trainer: she knows every exercise of the app, finds exercises for a muscle and the material somebody has, makes a
// workout, and does the sums (1RM, percentages, paces, heart rate, plates, protein). Still no AI and no server: everything comes
// from the exercise data and the formulas of the app, and what she is not sure about she asks back.
// Exercise names are Dutch in the data; ctx gives the names, texts and material in the language of the app.
import { ask, type Answer, BELLA, type BellaLang, type BellaWho, distance, type Found, plainText } from './bella.ts';
import { bodySum, foodFact, type Own, ownNumbers } from './bella-facts.ts';
import { easierHarder } from './easier-harder.ts';
import { type GenData, type GenExercise, generate, lessonSplit, type Options, similarGroup, similarTo } from './generator.ts';
import { e1rm } from './index.ts';
import { platesPerSide, warmupSets } from './lifting.ts';
import { estimateMaxHr, karvonen, predict, raceTime, tenKFrom } from './running.ts';
import { type Body, startLoad } from './start-load.ts';
import { withGoal } from './training-goals.ts';

export type Topic = { ex?: string; find?: Find; from?: number; make?: string };
type Find = { muscles: string[]; gear: string | null; stretch: boolean; easy: boolean; avoid: string };
export type Line = { name: string; sub: string; open: boolean };   // open: an exercise with its own explanation
export type Reply = { kind: 'coach'; id: string; title?: string; text: string[]; list?: Line[]; ex?: string; want?: 'record' | 'last'; mine?: Own /* somebody's own numbers: the app looks them up */; guess?: string /* a first weight, only for somebody who never did the exercise */; also: string[]; href?: string; page?: string; topic: Topic | null };
export type Ctx = {
  data: GenData; name: (n: string) => string; text: (s: string) => string; gear: (k: string) => string;
  names?: Record<string, string>[];   // Dutch name -> English / French name, to recognise what somebody types
  body?: Body | null; last?: Topic | null; seed?: number;
};

// ── the library exercises the generator does not use: name, material, muscles ─────────────────────────────
const EXTRA = `A-skips||quads,calves,hamstrings;Adductor rock-back||adductors;Battle ropes|rope|shoulders,forearms,abs;Bob and weave squats||quads,glutes,obliques;Borststretch in een deuropening||chest,shoulders;Bounds||glutes,quads,calves,hamstrings
Boxing footwork||calves,quads,cardio;Boxing stance||calves,quads,abs;Buiklig Y-T-W||back,traps,shoulders;Cobra in buiklig||back,traps,shoulders;Copenhagen plank|bank|adductors,obliques,abs;Hanging knee raises|rekstok|abs,obliques,forearms
Heavy bag rounds|bokszak|shoulders,chest,obliques,cardio,triceps;Heupscharnier met stok|ander|hamstrings,glutes,lowerback;Hollow rocks||abs,obliques;Jab|bokshand|shoulders,triceps,chest;Jab to the body|bokshand|shoulders,quads,abs
Jab-cross (1-2)|bokshand|shoulders,chest,triceps,obliques;Jab-cross-hook (1-2-3)|bokshand|shoulders,obliques,chest,triceps;Jump rope|touw|calves,cardio,shoulders;Kin intrekken||neck;Knie naar de muur||calves;Kuitstretch tegen de muur||calves;Lateral lunges||adductors,quads,glutes
Lead hook|bokshand|shoulders,obliques,chest,biceps;Lead uppercut|bokshand|shoulders,biceps,quads,obliques;Muurhouding||back,abs;Nordic hamstring curls||hamstrings,glutes;Pad work (focus mitts)|pads|shoulders,chest,obliques,cardio;Plank punches||abs,shoulders,obliques
Psoas march met miniband|loop|quads,abs;Rear hook|bokshand|shoulders,obliques,chest;Rear uppercut|bokshand|shoulders,biceps,quads,obliques;Roll (duck under)||quads,glutes,obliques;Rotational medicine ball throw|mb|obliques,abs,shoulders,glutes
Shadowboxing||shoulders,cardio,calves,obliques;Skater jumps||glutes,quads,adductors;Slip||obliques,quads,calves;Speed punches||shoulders,cardio,triceps;Squat jumps||quads,glutes,calves;Squat met lichaamsgewicht||quads,glutes,hamstrings,calves;Squat naar een bank|bank|quads,glutes,hamstrings
Standing twist punches||obliques,shoulders,abs;Step-down|box|quads,glutes;Suitcase carry|kb|obliques,forearms,traps,glutes;Thoracale extensie op de foamroller|roller|back;Tibialis raises||calves;Voetboog optrekken||calves;Zijplank op de knieën||obliques,glutes,abs`
  .split(/[;\n]/).map((x) => { const [n, m, mu] = x.trim().split('|'); return { n, m: m ? [m] : [], mu: mu.split(',') } as GenExercise; });

// ── words ─────────────────────────────────────────────────────────────────────────────────────────────
// one name for the same thing in Dutch, English and French, on text without accents or signs
const ALIAS: [RegExp, string][] = [
  [/\b(?:push ?ups?|opdruk(?:ken|kers?)|pompes?|pushup)\b/g, 'pushup'], [/\b(?:pull ?ups?|optrek(?:ken|kers?)|tractions?)\b/g, 'pullup'], [/\bchin ?ups?\b/g, 'chinup'], [/\bsit ?ups?\b/g, 'situp'], [/\bstep ?ups?\b/g, 'stepup'], [/\bmuscle ?ups?\b/g, 'muscleup'], [/\bget ?ups?\b/g, 'getup'], [/\bpec ?decks?\b/g, 'butterfly'], [/\bfarmers? ?(?:walks?|lopen|carr(?:y|ies))\b|\bmarche du fermier\b/g, 'farmer carry'], [/\blat pull(?! ?downs?)\b/g, 'lat pulldown'], [/\bschouder press\b/g, 'shoulder press'], [/\bwarrior\b|\bguerrier\b/g, 'krijger'],
  [/\brdls?\b|\bsouleve(?: de terre)? roumain\b/g, 'romanian deadlift'], [/\b(?:souleve de terre|dead ?lifts?|kruisheffen)\b/g, 'deadlift'], [/\b(?:roemeense?|roumain)\b/g, 'romanian'], [/\b(?:bankdruk(?:ken)?|developpe couche|benchpress|borstdrukken)\b/g, 'bench press'],
  [/\b(?:schuin bankdrukken|developpe incline)\b/g, 'incline bench press'], [/\b(?:schouderdrukken|developpe epaules?)\b/g, 'shoulder press'], [/\bohp\b|\bdeveloppe militaire\b|\bmilitary press\b/g, 'overhead press'],
  [/\b(?:kniebuiging(?:en)?|squatten|squats)\b/g, 'squat'], [/\b(?:uitvals?pas(?:sen)?|fentes?|lunges)\b/g, 'lunge'], [/\b(?:beenpers|legpress|presse (?:a )?(?:cuisses|jambes))\b/g, 'leg press'], [/\b(?:kuithef(?:fen|fingen?)?|extensions? (?:des )?mollets?|calf raises|calve raises?)\b/g, 'calf raise'],
  [/\b(?:heupbrug(?:gen)?|ponts? fessiers?|glute bridges)\b/g, 'glute bridge'], [/\bhip ?thrusts?\b/g, 'hip thrust'], [/\bzij ?(?:plank(?:en)?|brug)\b|\bplanche laterale\b|\bside planks\b/g, 'side plank'], [/\b(?:planken|plankje|planche|planks)\b/g, 'plank'],
  [/\b(?:touwtje ?spring(?:en)?|corde a sauter|skipping rope|jump ropes?|jumping rope)\b/g, 'jumprope'], [/\b(?:roeien|roei|rowing|rows|rameur|tirage horizontal)\b/g, 'row'], [/\blat ?(?:pull ?downs?|trekken)\b|\btirage vertical\b/g, 'lat pulldown'],
  [/\b(?:langhalters?|barbells|bb|stang|barre)\b/g, 'barbell'], [/\b(?:dumb ?bells?|dumbell?s?|dumbels?|halters?|haltertjes|handhalters?|halteres?|db)\b/g, 'dumbbell'], [/\b(?:kettle ?bells?|kettlebel(?:len)?|kb)\b/g, 'kettlebell'], [/\b(?:kabels?|kabelstation|cables|poulies?)\b/g, 'cable'],
  [/\b(?:elastiek(?:en|je)?|weerstandsband(?:en)?|resistance bands?|elastiques?|elastics?|bands|hulpband)\b/g, 'band'], [/\b(?:bulgaarse?|bulgares?)\b/g, 'bulgarian'], [/\b(?:eenarmige?|een arm|single arm|one arm|unilateral|(?:a )?un bras)\b/g, 'onearm'], [/\b(?:eenbenige?|een been|single leg|one leg(?:ged)?|une jambe)\b/g, 'oneleg'],
  [/\b(?:zittende?|assis)\b/g, 'seated'], [/\b(?:staande?|debout)\b/g, 'standing'], [/\b(?:liggende?|allonge)\b/g, 'lying'], [/\b(?:schuine?|incline)\b/g, 'incline'], [/\b(?:omgekeerde?|inverse?|reversed)\b/g, 'reverse'], [/\bfoam ?roll(?:er|ing|en)?\b/g, 'foamroller'], [/\bkat ?koe\b|\bcat ?cow\b/g, 'katkoe'],
  [/\b(?:rekken|rek|stretches|stretching|stretchen|etirements?|etirer)\b/g, 'stretch'], [/\b(?:crunches|crunchs)\b/g, 'crunch'], [/\b(?:bicep|biceps) curls?\b/g, 'biceps curl'], [/\b(?:tricep|triceps)\b/g, 'triceps'],
];
const one = (w: string) => (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') && !/^(biceps|triceps|abs|quads|press|bus)$/.test(w) ? w.slice(0, -1) : w);
const SMALL = new Set('met de het een van op aan in de voor je the a an of on with to and en at your le la les un une des du sur avec et au aux l d'.split(' '));
/** Words around the exercise that say what somebody wants to know, or nothing at all. */
const TALKY = new Set(('voer voert uitvoer ik je jij jouw mijn m n me mij we wij is zijn ben bent wat hoe waarom waarvoor welke welk wie waar wanneer kan kun kunnen moet moeten mag wil willen zou gaat gaan doe doen doet dat dit die deze er bij uit om te tot door over als dan ook nog niet geen al wel maar eens even graag aub hallo hey nu hier heb hebt heeft hebben iets iemand '
  + 'zie steeds altijd gewoon eigenlijk goed goede juist correct correcte beste best uitleg uitvoeren uitvoering techniek uitleggen nemen neem tillen toon laat zien oefening oefeningen spier spieren train trainen traint getraind werkt werken gebruik gebruiken alternatief alternatieven alternatieve vervang vervangen vervanger vervanging plaats anders ander andere makkelijk makkelijker makkelijkere gemakkelijker eenvoudiger moeilijk moeilijker moeilijkere zwaar zwaarder zware licht lichter '
  + 'hoeveel kilo kilos kg gewicht gewichten sets set reps herhalingen herhaling record pr max vorige laatste keer verschil tussen versus vs beter of ken betekent soort nut nuttig belangrijk bella hoi versie variant varianten bezet toestel machine leren uitdaging geef mogelijk iemand beginner beginners start starten begin beginnen vaak lang lange seconden minuten '
  + 'i you my it is are was be do does did can could may must should would will what where how why which who that this these those there for from by out about as if then also not no but please hi here so have has had get got something see just really via want need im correct correctly properly right good best explain explanation technique form show exercise exercises muscle muscles work works worked working use used alternative alternatives replace replacement instead other another easier easy harder hard heavy heavier light lighter much many weight weights rep last time previous difference between or vs better mean version variation taken learn train trained training does take lift start begin '
  + 'je tu ton ta tes mon ma mes ce cet cette ces est sont que qu qui quoi quel quelle quels quelles ou comment pourquoi peux peut dois doit faut veux faire fait fais dans pour par ne n pas plus si alors aussi mais svp ici bien correctement bonne explique expliquer explication technique montre exercice exercices muscle muscles travaille travailler sert utilise alternative alternatives remplacer remplace lieu autre autres facile faciles difficile dur dure lourd lourde leger legere combien kilos poids charge series serie repetitions derniere dernier fois precedente difference entre mieux version variante occupee apprendre prendre prends soulever commencer debuter').split(' ').flatMap((w) => [w, one(w)]));

const LETTERS: Record<string, string> = { nl: 'nl', en: 'en', fr: 'fr' };
function fold(s: string): string[] {
  let t = ` ${plainText(s).replace(/\//g, ' ')} `;
  for (const [r, to] of ALIAS) t = t.replace(r, to);
  return t.split(' ').filter(Boolean).filter((w) => !SMALL.has(w)).map(one);
}
type Known = { e: GenExercise; plain: boolean; forms: string[][] };   // plain: only a stretch or warm-up move
type Index = { list: Known[]; df: Map<string, number>; n: number; words: string[] };
let cache: { data: GenData; names: number; index: Index } | null = null;
function index(ctx: Ctx): Index {
  const names = ctx.names?.length ?? 0;
  if (cache?.data === ctx.data && cache.names === names) return cache.index;
  const seen = new Set<string>(), list: Known[] = [], add = (e: GenExercise, plain: boolean) => {
    if (seen.has(e.n.toLowerCase())) return; seen.add(e.n.toLowerCase());
    const forms = [e.n, ...(ctx.names ?? []).map((m) => m[e.n]).filter(Boolean)].map(fold).filter((x) => x.length);
    list.push({ e, plain, forms: forms.filter((f, i) => forms.findIndex((g) => g.join() === f.join()) === i) });
  };
  ctx.data.ex.forEach((e) => add(e, false)); EXTRA.forEach((e) => add(e, false)); ctx.data.stretch.forEach((e) => add(e, true));
  ([...ctx.data.warmup, ...ctx.data.cooldown] as { n: string; q?: string; m?: string }[]).forEach((e) => add({ ...e, mu: [], m: typeof e.m === 'string' && e.m ? [e.m] : [] } as unknown as GenExercise, true));
  const df = new Map<string, number>();
  for (const k of list) for (const w of new Set(k.forms.flat())) df.set(w, (df.get(w) ?? 0) + 1);
  const out = { list, df, n: list.length, words: [...df.keys()] };
  cache = { data: ctx.data, names, index: out };
  return out;
}
const STAR = /^(squats|goblet squat|deadlift|roemeense deadlift|push-ups|pull-ups|chin-ups|plank|zijplank|glute bridge|hip thrust|wisselende lunges|bulgarian split squat|shoulder press|dumbbell rows|crunches|dips|kuitheffen|thrusters|burpees|kettlebell swings|sit-ups|step-ups|dead bug)$/i;
/** What somebody most likely means with a short name that many exercises share. */
const USUAL: Record<string, RegExp> = { 'squat barbell': /^back squat$/i, 'barbell squat': /^back squat$/i, 'deadlift barbell': /^deadlift$/i, 'bench press barbell': /^bench press$/i, 'barbell bench press': /^bench press$/i, 'planche lateral': /^zijplank$/i,  'bench press': /^(bench press|bankdrukken)( met langhalter)?$|^bench press met langhalter.*gemiddelde greep/i, lunge: /^wisselende lunges$/i, row: /^roeien$/i, curl: /^(biceps ?curl|dumbbell biceps curl|curl met dumbbells)/i , 'leg curl': /^lying leg curl$/i, 'hamstring curl': /^lying leg curl$/i };

/** The exercises that fit the words best, 0 to 1. */
export function findExercises(question: string, ctx: Ctx, max = 6): { e: GenExercise; plain: boolean; score: number }[] {
  const ix = index(ctx), all = fold(question).filter((w) => !/^\d/.test(w) || ix.df.has(w));
  const loose = new Set(all.filter((w) => TALKY.has(w))), asked = [...new Set(all.filter((w) => !TALKY.has(w)))]; if (!asked.length) return [];
  const worth = (w: string) => Math.log(ix.n / (ix.df.get(w) ?? 1)) + 0.6;
  // a typing mistake is read as the nearest word in an exercise name
  const read = asked.map((w) => {
    if (ix.df.has(w)) return { w, sure: 1 };
    if (w.length < 5) return { w, sure: 0 };
    let best = '', d = w.length >= 8 ? 3 : 2; for (const v of ix.words) if (Math.abs(v.length - w.length) <= 2) { const x = distance(w, v); if (x < d || (x === d && best && (ix.df.get(v) ?? 0) > (ix.df.get(best) ?? 0))) { d = x; best = v; } }
    return best ? { w: best, sure: 0.85 } : { w, sure: 0 };
  });
  if (!read.some((x) => x.sure)) return [];
  const total = read.reduce((n, x) => n + (x.sure ? worth(x.w) : 4), 0), usual = USUAL[read.map((x) => x.w).join(' ')];
  const out: { e: GenExercise; plain: boolean; score: number }[] = [];
  for (const k of ix.list) {
    let top = 0;
    for (const f of k.forms) {
      let hit = 0, size = 0; for (const w of new Set(f)) size += worth(w);
      for (const x of read) if (x.sure && f.includes(x.w)) hit += worth(x.w) * x.sure;
      if (!hit) continue;
      const p = Math.min(1, hit / size), r = hit / total; top = Math.max(top, (2 * p * r) / (p + r) + (loose.size && f.some((w) => loose.has(w)) ? 0.12 : 0));
    }
    if (top > 0.3) out.push({ e: k.e, plain: k.plain, score: top + (usual?.test(k.e.n) ? 0.6 : 0) + (STAR.test(k.e.n) ? 0.04 : k.e.own ? 0.02 : 0) - (k.plain ? 0.01 : 0) - k.e.n.length / 4000 - (k.e.lvl === 'expert' ? 0.02 : 0) });
  }
  return out.sort((a, b) => b.score - a.score).slice(0, max);
}

// ── muscles and material ──────────────────────────────────────────────────────────────────────────────
const MUSCLE: Record<string, [string, string, string]> = {
  shoulders: ['schouders', 'shoulders', 'épaules'], chest: ['borst', 'chest', 'pectoraux'], back: ['rug', 'back', 'dos'], triceps: ['triceps', 'triceps', 'triceps'], quads: ['bovenbenen', 'quads', 'quadriceps'], biceps: ['biceps', 'biceps', 'biceps'], abs: ['buik', 'abs', 'abdominaux'],
  glutes: ['billen', 'glutes', 'fessiers'], hamstrings: ['hamstrings', 'hamstrings', 'ischio-jambiers'], calves: ['kuiten', 'calves', 'mollets'], cardio: ['conditie', 'conditioning', 'cardio'], obliques: ['schuine buikspieren', 'obliques', 'obliques'], forearms: ['onderarmen en grip', 'forearms and grip', 'avant-bras et prise'],
  lowerback: ['onderrug', 'lower back', 'bas du dos'], traps: ['monnikskapspier', 'traps', 'trapèzes'], adductors: ['binnenkant van de dijen', 'inner thighs', 'intérieur des cuisses'], abductors: ['buitenkant van de heupen', 'outer hips', 'extérieur des hanches'], neck: ['nek', 'neck', 'cou'],
};
const ASKED: [RegExp, string[]][] = [
  [/\b(?:onderrug|lower back|bas du dos|lombaires)\b/, ['lowerback']], [/\b(?:bovenbenen|quads?|quadriceps|dijen|thighs|cuisses)\b/, ['quads']], [/\b(?:adductor\w*|binnenkant (?:van )?(?:\w+ )?dij\w*|inner thighs?|interieur des cuisses|lies|groin|aine)\b/, ['adductors']], [/\b(?:abductor\w*|zijkant (?:van )?(?:\w+ )?(?:bil|heup)\w*|gluteus medius)\b/, ['abductors', 'glutes']],
  [/\b(?:schuine buik\w*|obliques?|zijkant (?:van )?(?:\w+ )?buik)\b/, ['obliques']], [/\b(?:onderarm\w*|grip|forearms?|avant bras)\b/, ['forearms']], [/\b(?:schouders?|delts?|shoulders?|epaules?)\b/, ['shoulders']], [/\b(?:borst\w*|chest|pecs?|pectoraux|poitrine)\b/, ['chest']], [/\b(?:rug|rugspier\w*|lats?|back|dos)\b/, ['back']], [/\btriceps?\b/, ['triceps']], [/\bbiceps?\b/, ['biceps']],
  [/\b(?:buik\w*|abs|abdos?|core|six ?pack|ventre|abdominaux|romp)\b/, ['abs', 'obliques']], [/\b(?:bil|billen|bilspier\w*|glutes?|butt|booty|fessiers?|kont)\b/, ['glutes']], [/\b(?:hamstrings?|achterkant (?:van )?(?:\w+ )?(?:benen|been|dij\w*)|ischio\w*)\b/, ['hamstrings']], [/\b(?:kuit(?:en)?|calf|calves|mollets?)\b/, ['calves']], [/\b(?:trapezius|traps?|trapezes?|monnikskap\w*)\b/, ['traps']], [/\b(?:nek|neck|cou)\b/, ['neck']],
  [/\b(?:benen|been|legs?|jambes?|onderlichaam|lower body)\b/, ['quads', 'glutes', 'hamstrings']], [/\b(?:armen|arms?|bras)\b/, ['biceps', 'triceps']], [/\b(?:bovenlichaam|upper body|haut du corps)\b/, ['chest', 'back', 'shoulders']], [/\b(?:heupen?|hips?|hanches?)\b/, ['glutes', 'abductors']], [/\b(?:conditie|cardio|uithouding|endurance|conditioning)\b/, ['cardio']], [/\b(?:hele lichaam|full ?body|heel mijn lichaam|tout le corps|whole body)\b/, ['quads', 'chest', 'back', 'glutes', 'abs', 'shoulders']],
];
const musclesIn = (t: string): string[] => { let s = t; const out: string[] = []; for (const [r, m] of ASKED) if (r.test(s)) { out.push(...m); s = s.replace(r, ' '); } return [...new Set(out)]; };
/** What somebody has: the keys that count as "with it"; none: nothing at all, home: a mat, a chair and what people mostly have. */
const GEAR: [RegExp, string][] = [
  [/\b(?:zonder (?:materiaal|toestel\w*|gewicht\w*|iets)|geen materiaal|lichaamsgewicht|eigen gewicht|no equipment|without (?:equipment|weights?|material)|body ?weight|sans (?:materiel|poids|machine)|poids du corps)\b/, 'none'], [/\bdumbbell\b/, 'db'], [/\bkettlebell\b/, 'kb'], [/\bbarbell\b/, 'lh'], [/\bcable\b/, 'kabel'], [/\b(?:band|mini ?bands?)\b/, 'el'],
  [/\b(?:trx|ringen|rings|anneaux)\b/, 'trx'], [/\b(?:fitball?|swiss ?ball|zitbal|gym ?ball|ballon)\b/, 'fitbal'], [/\b(?:medicijnbal|medicine ball|med ball|medecine ball)\b/, 'mb'], [/\bfoamroller\b/, 'roller'], [/\b(?:rekstok|pull up bar|barre de traction)\b/, 'rekstok'], [/\b(?:toestel\w*|machines?)\b/, 'machine'], [/\b(?:smith)\b/, 'smith'], [/\b(?:thuis|at home|a la maison|chez moi|vakantie|hotel\w*|holiday|vacances)\b/, 'none'],
];
const gearIn = (question: string): string | null => { const t = ` ${plainText(question)} `; let f = t; for (const [r, to] of ALIAS) f = f.replace(r, to); return GEAR.find(([r]) => r.test(t) || r.test(f))?.[1] ?? null; };
const HELPERS = new Set(['hbank', 'bank', 'pbank', 'matten', 'plates', 'rack', 'ez', 'box']), SAMEGEAR: Record<string, string[]> = { el: ['el', 'loop'], trx: ['trx', 'ringen'], lh: ['lh', 'ez', 'plates'], machine: ['toestel', 'bovm', 'beenm', 'beenpers', 'rugm', 'kabel'], mb: ['mb', 'slam', 'wb'] };
function fitsGear(e: GenExercise, g: string | null): boolean {
  if (!g) return true; if (g === 'none') return !e.m.length;
  const keys = SAMEGEAR[g] ?? [g], slots = e.m.map((s) => s.split('|'));
  return slots.some((s) => s.some((x) => keys.includes(x))) && slots.every((s) => s.some((x) => keys.includes(x) || HELPERS.has(x)));
}
const ODD = /,|\(|variant|kettingen|gorilla|handdoek|reik|bosu|stoel|360|gironda|sternum|guillotine|jefferson|zercher|bradford|frankenstein|board|over de hals|nek-press|parkbank|blazepods|halterschijf|pilatesring|in duo|minitramp|minihorden|balanskussen|gewichtsvest|polsgewicht|enkelgewicht|kast|bok\b|klimtouw|kipping|met één vinger|omgekeerde band|snatch|clean|jerk|devil press|cossack|depth|plyo|heupwissel|open boek|kat-koe|greatest|been heffen$|donkey|squat op één been|zwaai/i;
const GOOD = /^(goblet|bulgar|roemeense|romanian|hip thrust|glute bridge|push-?ups?$|incline push|inverted row|dumbbell row|face pull|lat pulldown|dead bug|plank$|zijplank|pallof|hammer curl|biceps curl|triceps pushdown|kuitheffen|bird dog|step-?ups|wisselende lunges|zijwaartse lunges|reverse snow|superman|hollow hold|russian twist|dips op een bank|clamshell|nordic|eenbenige rdl|kettlebell (deadlift|swing)|shoulder press|zijwaarts heffen|lateral raise|crunches|sit-ups|squats|jump squats|thrusters|mountain climbers|burpees|jumping jacks|high knees|wall sit|diamond push|pike push|chin-?ups|pull-?ups|bench press|deadlift)/i;
function pickList(f: Find, ctx: Ctx): GenExercise[] {
  const from = f.stretch ? ctx.data.stretch : [...ctx.data.ex, ...EXTRA.filter((e) => !/stretch/i.test(e.n))];
  const fit = from.filter((e) => (f.muscles.includes(e.mu[0]) || (GOOD.test(e.n) && f.muscles.includes(e.mu[1]))) && fitsGear(e, f.gear) && e.lvl !== 'expert' && !(f.easy && e.lvl === 'gevorderd') && ![...f.avoid].some((x) => e.x?.includes(x)));
  const score = (e: GenExercise) => (GOOD.test(e.n) ? 6 : 0) + (e.own ? 2 : 0) - (f.muscles.includes(e.mu[0]) ? 0 : 3) + (e.lvl === 'beginner' && f.easy ? 2 : 0) - (ODD.test(e.n) ? 6 : 0) + (f.stretch ? (/stretch|houding|knie naar/i.test(e.n) ? 3 : 0) - (/foamrol|cirkels/i.test(e.n) ? 4 : 0) : 0) - (e.lvl === 'gevorderd' ? 1 : 0) - (/burpee|thruster|jumping|swing|kruis/i.test(e.n) && !f.muscles.includes('cardio') ? 4 : 0) - e.n.length / 18;
  const sorted = [...fit].sort((a, b) => score(b) - score(a) || a.n.localeCompare(b.n)), out: GenExercise[] = [], used = new Map<string, number>();
  // muscles take turns, and no more than two of the same kind of movement in a row of six
  const hits = (e: GenExercise, m: string) => e.mu[0] === m || (!f.muscles.includes(e.mu[0]) && e.mu[1] === m), turn = f.muscles.filter((m) => fit.some((e) => hits(e, m)));
  while (sorted.length && turn.length) {
    const m = turn[out.length % turn.length], kind = (e: GenExercise) => `${Math.floor(out.length / 6)} ${similarGroup(e)}`;
    let i = sorted.findIndex((e) => hits(e, m) && (similarGroup(e) < 0 || (used.get(kind(e)) ?? 0) < 2)); if (i < 0) i = sorted.findIndex((e) => hits(e, m)); if (i < 0) i = 0;
    const [e] = sorted.splice(i, 1); used.set(kind(e), (used.get(kind(e)) ?? 0) + 1); out.push(e); if (out.length >= 60) break;
  }
  return out;
}

// ── sums ──────────────────────────────────────────────────────────────────────────────────────────────
type Say = (nl: string, en: string, fr: string) => string;
const say = (lang: BellaLang): Say => (nl, en, fr) => (LETTERS[lang] === 'nl' ? nl : lang === 'en' ? en : fr);
const reply = (id: string, text: string[], more: Partial<Reply> = {}): Reply => ({ kind: 'coach', id, text, also: [], topic: null, ...more });
/** Seconds from "25:30", "1:45:00", "50 min", "1u45", "1 h 5". `hours`: read 1:45 as hours and minutes. */
function seconds(t: string, hours: boolean): { s: number; at: number; len: number } | null {
  let m = /(\d{1,2}):(\d{2}):(\d{2})/.exec(t); if (m) return { s: +m[1] * 3600 + +m[2] * 60 + +m[3], at: m.index, len: m[0].length };
  m = /(\d{1,2})\s*(?:uur|u|hours?|h|heures?)\s*(?:en|and|et)?\s*(\d{1,2})?\s*(?:min\w*)?/.exec(t); if (m && !/\d\s*km\s*$/.test(t.slice(0, m.index)) && !/km\s*\/?\s*(?:per |par )?$/.test(t.slice(0, m.index))) return { s: +m[1] * 3600 + +(m[2] ?? 0) * 60, at: m.index, len: m[0].length };
  m = /(\d{1,3}):(\d{2})(?!\s*(?:min\w*)?\s*(?:\/|per|par|p)\s*km)/.exec(t); if (m) return { s: hours && +m[1] < 7 ? +m[1] * 3600 + +m[2] * 60 : +m[1] * 60 + +m[2], at: m.index, len: m[0].length };
  m = /(\d{1,3})\s*(?:min\w*|')(?:\s*(?:en |and |et )?(\d{1,2})\s*(?:sec\w*|s\b|"))?/.exec(t); if (m) return { s: +m[1] * 60 + +(m[2] ?? 0), at: m.index, len: m[0].length };
  return null;
}
const clock = (s: number) => `${Math.floor(Math.round(s) / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}`;
function distances(t: string): { m: number; at: number }[] {
  const out: { m: number; at: number }[] = [];
  for (const x of t.matchAll(/(?:halve|half|demi|semi)[ -]?marath?on|\bsemi\b/g)) out.push({ m: 21097, at: x.index });
  for (const x of t.matchAll(/marath?on/g)) if (!out.some((o) => x.index >= o.at && x.index < o.at + 16)) out.push({ m: 42195, at: x.index });
  for (const x of t.matchAll(/(\d+(?:\.\d+)?)\s*(km|k\b|kilometers?|kilometres?|m\b|meters?|metres?)(?!\s*(?:\/|per|par)\s*(?:u|h|uur|hour|heure))/g)) { if (/(?:\/|per |par )$/.test(t.slice(0, x.index))) continue; const n = +x[1] * (/^(?:km|k|kil)/.test(x[2]) ? 1000 : 1); if (n >= 100 && n <= 200000) out.push({ m: n, at: x.index }); }
  return out.sort((a, b) => a.at - b.at);
}
const nameOf = (m: number, L: Say) => (m === 42195 ? L('de marathon', 'the marathon', 'le marathon') : m === 21097 ? L('de halve marathon', 'the half marathon', 'le semi-marathon') : m % 1000 === 0 ? `${m / 1000} km` : m < 1000 ? `${m} m` : `${String(m / 1000).replace('.', L(',', '.', ','))} km`);

export function sums(question: string, lang: BellaLang, ctx?: Pick<Ctx, 'body'>): Reply | null {
  const L = say(lang), raw = question.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/(\d),(\d)/g, '$1.$2').replace(/[’`]/g, "'").replace(/×|\*/g, 'x').replace(/(\d+)\s*min(?:uten|utes|uut|ute)?\b/g, '$1 min');
  const n1 = (x: number) => (Math.round(x * 10) / 10).toLocaleString(lang === 'en' ? 'en-GB' : 'nl-BE', { maximumFractionDigits: 1 }), kg = (x: number) => `${n1(Math.round(x / 2.5) * 2.5)} kg`, K = '(?:kg|kilo\\w*)';
  const max = /\b1 ?rm\b|one rep max|e1rm|maxim(?:um|aal|ale)|\bmax\b/.test(raw), heart = /hartslag|heart ?rate|\bbpm\b|\bhr\b|frequence cardiaque|\bfc\b|hartfrequentie|cardiaque/.test(raw);
  let m: RegExpExecArray | null;

  // pounds
  if ((m = /(\d+(?:\.\d+)?)\s*(?:lbs?|pounds?|pond|livres?)\b/.exec(raw))) return reply('lbs', [`${n1(+m[1])} lb = ${n1(+m[1] * 0.45359)} kg.`]);
  if ((m = new RegExp(`(\\d+(?:\\.\\d+)?)\\s*${K}.*(?:lbs?|pounds?|pond|livres?)\\b`).exec(raw))) return reply('lbs', [`${n1(+m[1])} kg = ${n1(+m[1] / 0.45359)} lb.`]);

  // heart rate
  if (heart || /karvonen/.test(raw)) {
    const old = /(\d{2})\s*(?:jaar|jarige?|years?|yo\b|ans?)\b|(?:ben|am|leeftijd|age)\D{0,6}(\d{2})\b/.exec(raw), rest = /(?:rust\w*|rest\w*|repos)\D{0,14}(\d{2,3})/.exec(raw), top = /(?:max\w*)\D{0,14}(\d{3})/.exec(raw);
    const age = old ? +(old[1] ?? old[2]) : null, hi = top ? +top[1] : age && age >= 10 && age <= 95 ? estimateMaxHr(age, null, false) : null, lo = rest ? +rest[1] : null;
    if (hi && hi >= 120 && hi <= 225) {
      const z = (a: number, b: number) => (lo && lo < 110 ? `${karvonen(lo, hi, a)}–${karvonen(lo, hi, b)}` : `${Math.round((hi * a) / 100)}–${Math.round((hi * b) / 100)}`), b = L('slagen', 'beats', 'battements');
      return reply('heart', [...(top ? [] : [L(`Je maximale hartslag is ongeveer ${hi}. Dat is een schatting uit je leeftijd en kan er 10 slagen naast zitten.`, `Your maximum heart rate is about ${hi}. That is an estimate from your age and can be 10 beats off.`, `Ta fréquence cardiaque maximale est d'environ ${hi}. C'est une estimation selon l'âge, à 10 battements près.`)]),
        L(`Rustig (zone 2): ${z(60, 70)} ${b}. Vlot (zone 3): ${z(70, 80)}. Drempel (zone 4): ${z(80, 90)}. Heel zwaar (zone 5): ${z(90, 100)}.`, `Easy (zone 2): ${z(60, 70)} ${b}. Steady (zone 3): ${z(70, 80)}. Threshold (zone 4): ${z(80, 90)}. Very hard (zone 5): ${z(90, 100)}.`, `Facile (zone 2) : ${z(60, 70)} ${b}. Soutenu (zone 3) : ${z(70, 80)}. Seuil (zone 4) : ${z(80, 90)}. Très dur (zone 5) : ${z(90, 100)}.`),
        lo ? L('Berekend met je rusthartslag erbij.', 'Worked out with your resting heart rate included.', 'Calculé avec ta fréquence au repos.') : L('Zeg me ook je rusthartslag, dan wordt het juister. Bijvoorbeeld: max 190, rust 55, hartslag.', 'Tell me your resting heart rate too, and it gets more exact. For example: heart rate max 190, rest 55.', 'Donne aussi ta fréquence au repos, ce sera plus juste. Par exemple : fréquence cardiaque max 190, repos 55.')]);
    }
    if (/max|bereken|calcul|mijn|my\b|\bma\b/.test(raw) && /zone|max/.test(raw) && !/zone \d/.test(raw)) return reply('heart', [L('Zeg me je leeftijd, dan reken ik je zones uit. Bijvoorbeeld: maximale hartslag 30 jaar.', 'Tell me your age and I work out your zones. For example: maximum heart rate 30 years.', 'Dis-moi ton âge et je calcule tes zones. Par exemple : fréquence cardiaque maximale 30 ans.')]);
  }

  // protein and water per kilo of body weight
  const own = new RegExp(`(\\d{2,3}(?:\\.\\d)?)\\s*${K}`).exec(raw);
  if (own && +own[1] >= 35 && +own[1] <= 200 && /eiwit|protei/.test(raw)) { const w = +own[1]; return reply('protein', [L(`Bij ${n1(w)} kg: ongeveer ${Math.round(w * 1.6)} tot ${Math.round(w * 2.2)} gram eiwit per dag als je aan krachttraining doet. Dat is 1,6 tot 2,2 gram per kilo.`, `At ${n1(w)} kg: about ${Math.round(w * 1.6)} to ${Math.round(w * 2.2)} grams of protein a day when you do strength training. That is 1.6 to 2.2 grams per kilo.`, `À ${n1(w)} kg : environ ${Math.round(w * 1.6)} à ${Math.round(w * 2.2)} g de protéines par jour si tu fais de la musculation. C'est 1,6 à 2,2 g par kilo.`), L('Verdeel het over 3 tot 5 momenten. Heb je een nieraandoening, vraag het dan aan je arts of diëtist.', 'Spread it over 3 to 5 moments. With a kidney condition, ask your doctor or dietitian.', 'Répartis-les sur 3 à 5 moments. Avec un problème aux reins, demande à ton médecin ou diététicien.')], { href: '/app/nutrition/goals', page: 'Nutrition' }); }
  if (own && +own[1] >= 35 && +own[1] <= 200 && /water|drinken|\bdrink\b|boire|\beau\b/.test(raw)) { const w = +own[1]; return reply('drink', [L(`Bij ${n1(w)} kg: ongeveer ${n1(w * 0.03)} tot ${n1(w * 0.035)} liter per dag, eten meegerekend iets minder. Sport je, drink dan 0,5 liter extra per uur.`, `At ${n1(w)} kg: about ${n1(w * 0.03)} to ${n1(w * 0.035)} litres a day, a bit less if you count food. When you exercise, drink an extra 0.5 litre an hour.`, `À ${n1(w)} kg : environ ${n1(w * 0.03)} à ${n1(w * 0.035)} litres par jour, un peu moins avec la nourriture. Pendant le sport, 0,5 litre de plus par heure.`)]); }

  // plates on the bar and warm-up sets
  if (own && /schij(?:f|ven)|\bplates?\b|disques?|op de stang|per kant|each side|per side|par cote/.test(raw)) {
    const total = +own[1], barre = /(\d{2})\s*(?:kg|kilo)?\s*(?:stang|bar\b|barre)|(?:stang|bar|barre) (?:van|of|de) (\d{2})/.exec(raw), bar = barre && [10, 15, 20].includes(+(barre[1] ?? barre[2])) && +(barre[1] ?? barre[2]) !== total ? +(barre[1] ?? barre[2]) : 20, p = platesPerSide(total, bar);
    if (p) return reply('plates', [p.plates.length ? L(`${n1(total)} kg op een stang van ${bar} kg: per kant ${p.plates.map(n1).join(' + ')} kg.`, `${n1(total)} kg on a ${bar} kg bar: ${p.plates.map(n1).join(' + ')} kg per side.`, `${n1(total)} kg sur une barre de ${bar} kg : ${p.plates.map(n1).join(' + ')} kg par côté.`) : L(`Dat is gewoon de lege stang van ${bar} kg.`, `That is simply the empty ${bar} kg bar.`, `C'est simplement la barre vide de ${bar} kg.`), ...(p.left ? [L(`Er blijft ${n1(p.left)} kg over die je niet kan leggen.`, `${n1(p.left)} kg is left that you cannot load.`, `Il reste ${n1(p.left)} kg impossibles à charger.`)] : [])]);
  }
  if (own && /opwarm|warm ?-?up|echauff/.test(raw)) {
    const w = +own[1], sets = warmupSets(/dumbbell|dumbell/.test(raw) ? 'Dumbbell press' : 'Back squat', w);
    if (sets.length) return reply('warmupsets', [L(`Voor ${n1(w)} kg warm je zo op:`, `Warm up for ${n1(w)} kg like this:`, `Échauffe-toi ainsi pour ${n1(w)} kg :`), sets.map((s) => `${n1(s.kg)} kg × ${s.reps}`).join(', '), L('Rust telkens een minuutje en neem na de laatste iets langer.', 'Rest about a minute each time, and a bit longer after the last one.', 'Repose-toi environ une minute, et un peu plus après la dernière.')]);
  }

  // strength: percentages, 1RM from a set, a weight for a number of reps
  if ((m = new RegExp(`(\\d{2,3}(?:\\.\\d)?)\\s*(?:%|procent|percent|pour ?cent)\\s*(?:van|of|de|du|d')?\\D{0,14}?(\\d+(?:\\.\\d+)?)\\s*(${K})?`).exec(raw)) && +m[1] <= 110 && (m[3] || max)) return reply('percent', [L(`${n1(+m[1])}% van ${n1(+m[2])} kg is ${n1((+m[1] * +m[2]) / 100)} kg. Op de stang: ${kg((+m[1] * +m[2]) / 100)}.`, `${n1(+m[1])}% of ${n1(+m[2])} kg is ${n1((+m[1] * +m[2]) / 100)} kg. On the bar: ${kg((+m[1] * +m[2]) / 100)}.`, `${n1(+m[1])} % de ${n1(+m[2])} kg font ${n1((+m[1] * +m[2]) / 100)} kg. Sur la barre : ${kg((+m[1] * +m[2]) / 100)}.`)]);
  if (max && (m = /(\d{2,3})\s*(?:%|procent|percent|pour ?cent)/.exec(raw)) && +m[1] >= 50 && +m[1] <= 95) { const r = Math.max(1, Math.round(30 * (100 / +m[1] - 1))); return reply('percent', [L(`Met ${m[1]}% van je 1RM haal je ongeveer ${r} herhalingen als je tot het uiterste gaat. Hou er in je training 1 tot 3 over.`, `With ${m[1]}% of your 1RM you get about ${r} reps if you go all out. In training, keep 1 to 3 in reserve.`, `Avec ${m[1]} % de ton 1RM, tu fais environ ${r} répétitions à fond. À l'entraînement, garde-en 1 à 3 en réserve.`)]); }
  const R = '(?:reps?|herh\\w*|keer|x|fois|times|rep\\w*)', a = new RegExp(`(\\d+(?:\\.\\d+)?)\\s*(${K})?\\s*(?:x|voor|for|pour|a)\\s*(\\d{1,2})\\s*(?:${R}\\b)?`).exec(raw), b = new RegExp(`(\\d{1,2})\\s*${R}\\s*(?:met|aan|op|with|at|avec|a|de|of)?\\s*(\\d+(?:\\.\\d+)?)\\s*${K}`).exec(raw);
  const table = (one: number, head: string) => reply('onermsum', [head, L(`Richtgewichten: 3 herhalingen ${kg(one / 1.1)}, 5 herhalingen ${kg(one / (1 + 5 / 30))}, 8 herhalingen ${kg(one / (1 + 8 / 30))}, 12 herhalingen ${kg(one / 1.4)}.`, `Target weights: 3 reps ${kg(one / 1.1)}, 5 reps ${kg(one / (1 + 5 / 30))}, 8 reps ${kg(one / (1 + 8 / 30))}, 12 reps ${kg(one / 1.4)}.`, `Repères : 3 répétitions ${kg(one / 1.1)}, 5 répétitions ${kg(one / (1 + 5 / 30))}, 8 répétitions ${kg(one / (1 + 8 / 30))}, 12 répétitions ${kg(one / 1.4)}.`), L('Dat is telkens tot het uiterste. Train met ongeveer 5 tot 10% minder.', 'Each of these is all out. Train with about 5 to 10% less.', 'Chaque fois à fond. Entraîne-toi avec environ 5 à 10 % de moins.')]);
  const three = new RegExp(`(\\d+(?:\\.\\d+)?)\\s*${K}\\D{0,8}\\d\\s*(?:sets?|series?|x)\\s*(?:van|of|de|x)?\\s*(\\d{1,2})`).exec(raw), loose = new RegExp(`(\\d+(?:\\.\\d+)?)\\s*${K}\\W{0,3}(\\d{1,2})\\s*${R}\\b`).exec(raw);
  const sets = /\d\s*x\s*\d+.*\d\s*kg|\d\s*sets?/.test(raw) && !max;
  if ((m = new RegExp(`(?:1 ?rm|one rep max|\\bmax\\b)\\D{0,18}(\\d+(?:\\.\\d+)?)\\s*(${K})?`).exec(raw)) && +m[1] >= 15 && !(a && a[2]) && !b) return table(+m[1], L(`Met een 1RM van ${n1(+m[1])} kg:`, `With a 1RM of ${n1(+m[1])} kg:`, `Avec un 1RM de ${n1(+m[1])} kg :`));
  const lift = three ? { w: +three[1], r: +three[2] } : loose ? { w: +loose[1], r: +loose[2] } : b && (max || !sets) ? { w: +b[2], r: +b[1] } : a && (a[2] || max) && +a[1] >= 10 ? { w: +a[1], r: +a[3] } : null;
  if (lift && lift.r >= 1) { const one = e1rm(lift.w, lift.r); if (one && one < 600) return table(one, L(`${n1(lift.w)} kg voor ${lift.r} herhalingen: je geschatte 1RM is ongeveer ${n1(Math.round(one))} kg.`, `${n1(lift.w)} kg for ${lift.r} reps: your estimated 1RM is about ${n1(Math.round(one))} kg.`, `${n1(lift.w)} kg pour ${lift.r} répétitions : ton 1RM estimé est d'environ ${n1(Math.round(one))} kg.`)); }

  // pace, speed and race times
  const swim = /zwem|swim|nage|natation|crawl/.test(raw), bike = /fiets|\bbike\b|cycl|velo|wieler/.test(raw);
  const speed = /(\d+(?:\.\d+)?)\s*(?:km|kilometers?|kilometres?)?\s*(?:\/|per |p|par |a l')\s*(?:u(?:ur)?|h(?:our|eure)?)\b|(\d+(?:\.\d+)?)\s*(?:kmu|kmh|kph)\b/.exec(raw), per = /(\d{1,2}):(\d{2})\s*(?:min\w*)?\s*(?:\/|per |par |p\/?)\s*km/.exec(raw) ?? /(?:tempo|pace|allure)\D{0,8}(\d{1,2}):(\d{2})/.exec(raw), D = distances(raw);
  const times = (sec: number) => [5000, 10000, 21097, 42195].map((d) => `${nameOf(d, L).replace(/^(de|the|le) /, '')} ${raceTime((sec * d) / 1000)}`).join(', ');
  if (speed && !bike && !swim) { const v = +(speed[1] ?? speed[2]); if (v >= 4 && v <= 25) return reply('pace', [L(`${n1(v)} km per uur is ${clock(3600 / v)} per km.`, `${n1(v)} km per hour is ${clock(3600 / v)} per km.`, `${n1(v)} km/h, c'est ${clock(3600 / v)} par km.`), L(`Volgehouden wordt dat: ${times(3600 / v)}.`, `Held all the way that gives: ${times(3600 / v)}.`, `Tenu jusqu'au bout : ${times(3600 / v)}.`)]); }
  if (per) { const s = +per[1] * 60 + +per[2]; if (s >= 150 && s <= 900) return reply('pace', [D.length ? L(`Aan ${clock(s)} per km loop je ${nameOf(D[0].m, L)} in ${raceTime((s * D[0].m) / 1000)}.`, `At ${clock(s)} per km you run ${nameOf(D[0].m, L)} in ${raceTime((s * D[0].m) / 1000)}.`, `À ${clock(s)} par km, tu cours ${nameOf(D[0].m, L)} en ${raceTime((s * D[0].m) / 1000)}.`) : L(`Aan ${clock(s)} per km: ${times(s)}.`, `At ${clock(s)} per km: ${times(s)}.`, `À ${clock(s)} par km : ${times(s)}.`), L(`Dat is ${n1(3600 / s)} km per uur.`, `That is ${n1(3600 / s)} km per hour.`, `C'est ${n1(3600 / s)} km/h.`)]); }
  if (D.length && !/schema|programma|program|\bplan\b|weken|weeks|semaines|trainen voor|leren/.test(raw)) {
    const long = D.some((d) => d.m >= 15000), t = seconds(raw, long); if (t) {
      const from = [...D].sort((x, y) => Math.abs(x.at - t.at) - Math.abs(y.at - t.at))[0], other = D.find((d) => d.m !== from.m), pace = t.s / (from.m / 1000);
      if (swim && from.m <= 5000 && t.s > 10) return reply('pace', [L(`Dat is ${clock(t.s / (from.m / 100))} per 100 m.`, `That is ${clock(t.s / (from.m / 100))} per 100 m.`, `C'est ${clock(t.s / (from.m / 100))} par 100 m.`)]);
      if (bike && t.s > 60) return reply('pace', [L(`Dat is gemiddeld ${n1(from.m / t.s * 3.6)} km per uur.`, `That is ${n1(from.m / t.s * 3.6)} km per hour on average.`, `C'est ${n1(from.m / t.s * 3.6)} km/h de moyenne.`)]);
      if (from.m >= 800 && pace >= 150 && pace <= 900) {
        const ten = tenKFrom({ m: from.m, s: t.s }), can = (d: number) => raceTime(Math.round(predict(ten, d) / (d > 9000 ? 10 : 1)) * (d > 9000 ? 10 : 1));
        return reply('race', [L(`${nameOf(from.m, L).replace(/^d/, 'D')} in ${raceTime(t.s)} is ${clock(pace)} per km, of ${n1(3600 / pace)} km per uur.`, `${nameOf(from.m, L).replace(/^t/, 'T')} in ${raceTime(t.s)} is ${clock(pace)} per km, or ${n1(3600 / pace)} km per hour.`, `${nameOf(from.m, L).replace(/^l/, 'L')} en ${raceTime(t.s)}, c'est ${clock(pace)} par km, soit ${n1(3600 / pace)} km/h.`),
          other ? L(`Met de juiste training kan je ongeveer ${can(other.m)} lopen op ${nameOf(other.m, L)}.`, `With the right training you can run ${nameOf(other.m, L)} in about ${can(other.m)}.`, `Avec le bon entraînement, tu peux courir ${nameOf(other.m, L)} en environ ${can(other.m)}.`) : L(`Dat past ongeveer bij: ${[5000, 10000, 21097, 42195].filter((d) => d !== from.m).map((d) => `${nameOf(d, L).replace(/^de /, '')} ${can(d)}`).join(', ')}.`, `That roughly matches: ${[5000, 10000, 21097, 42195].filter((d) => d !== from.m).map((d) => `${nameOf(d, L).replace(/^the /, '')} ${can(d)}`).join(', ')}.`, `Ça correspond à peu près à : ${[5000, 10000, 21097, 42195].filter((d) => d !== from.m).map((d) => `${nameOf(d, L).replace(/^le /, '')} ${can(d)}`).join(', ')}.`),
          L('Een schatting: voor een langere afstand moet je ook langer trainen.', 'An estimate: for a longer distance you also have to train longer.', 'Une estimation : pour une distance plus longue, il faut aussi s\'entraîner plus longtemps.')]);
      }
    }
  }
  void ctx;
  return null;
}

// ── exercises ─────────────────────────────────────────────────────────────────────────────────────────
type Sub = 'how' | 'easier' | 'harder' | 'swap' | 'muscles' | 'weight' | 'mine' | 'diff';
const SUB: [Sub, RegExp][] = [
  ['diff', /\b(verschil|difference|versus|vs|beter dan|better than|mieux que)\b/],
  ['mine', /\b(mijn (record|pr|beste|max|1rm|zwaarste)|my (record|pr|best|max|heaviest)|mon (record|max|meilleur)|vorige keer|laatste keer|last time|derniere fois|ik (de )?vorige|deed ik|did i do)\b/],
  ['weight', /\b(hoeveel kilos?|hoeveel kg|welke? gewicht|hoe zwaar|hoeveel gewicht|which weight|what weight|how heavy|how much weight|how many kilos?|quel poids|quelle charge|combien de kilos?|combien de poids)\b/],
  ['swap', /\b(alternatie\w*|vervang\w*|in (?:de )?plaats|andere oefening|bezet|vergelijkbare?|lijkt op|(?:iets|wat) anders|haat|hate|deteste|something else|autre chose|instead|replace\w*|substitut\w*|alternatives?|similar|taken|remplac\w*|a la place|au lieu|occupee?|semblable)\b/],
  ['harder', /\b(moeilijker\w*|zwaarder\w*|harder|progressie|uitdag\w*|te (makkelijk|licht|gemakkelijk)|too (easy|light)|progression|plus (dur|difficile)|trop (facile|leger))\b/],
  ['easier', /\b(makkelijk\w*|gemakkelijk\w*|eenvoudig\w*|easier|easy|regressi\w*|lukt niet|kan geen|kan niet|te (zwaar|moeilijk)|too (hard|heavy|difficult)|can ?t do|cannot do|plus facile|trop (dur|difficile|lourd)|arrive pas|sais pas faire)\b/],
  ['muscles', /\b(spier\w*|waarvoor|waar is|waar dient|traint|muscles?|good for|sert|travaille)\b/],
];
/** Written answers about a complaint or an injury: they say themselves when to stop and when to see somebody. */
const CARE = ['prevent', 'overuse', 'wrists', 'clicking', 'iceheat', 'chafing', 'postpartum', 'sickcold', 'musclepermonth', 'backafterinjury', 'sorenessorinjury', 'lowerback', 'strongknees'];
const PAIN = /\b((?:rug|onderrug|nek|knie|schouder|heup|kuit|enkel|pols|elleboog|hiel|voet|lies|scheen|buik|hoofd)?pijn\w*|zeer|last van|blessure\w*|geblesseerd|hurts?|pain\w*|injur\w*|mal (?:au|a la|aux)|douleur\w*|blesse\w*)\b/;
const list = (e: GenExercise, ctx: Ctx, lang: BellaLang, gear: string | null = null): Line => ({ name: e.n, open: true, sub: [e.m.length ? e.m.map((s) => { const all = s.split('|'); return ctx.gear(all.find((x) => x === gear) ?? all[0]); }).join(', ') : say(lang)('zonder materiaal', 'no equipment', 'sans matériel'), e.mu[0] ? MUSCLE[e.mu[0]]?.[lang === 'nl' ? 0 : lang === 'en' ? 1 : 2] : ''].filter(Boolean).join(' · ') });
const muscleNames = (e: GenExercise, lang: BellaLang) => { const i = lang === 'nl' ? 0 : lang === 'en' ? 1 : 2, first = [...new Set(e.mu)].map((m) => MUSCLE[m]?.[i]).filter(Boolean), more = [...new Set(e.mu2 ?? [])].filter((m) => !e.mu.includes(m)).map((m) => MUSCLE[m]?.[i]).filter(Boolean).slice(0, 3); return { first, more }; };
const and = (l: string[], L: Say) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} ${L('en', 'and', 'et')} ${l.at(-1)}`);

function aboutExercise(given: GenExercise, sub: Sub, lang: BellaLang, ctx: Ctx): Reply {
  // kilos on a plain "squat" are about the one with the barbell
  const e = given.n === 'Squats' && ['weight', 'mine'].includes(sub) ? ctx.data.ex.find((x) => x.n === 'Back squat') ?? given : given;
  const L = say(lang), name = ctx.name(e.n), { first, more } = muscleNames(e, lang), steps = easierHarder(e.n, e);
  const works = first.length ? L(`Je traint vooral je ${and(first, L)}${more.length ? `, en ook ${and(more, L)}` : ''}.`, `It mainly works your ${and(first, L)}${more.length ? `, and also ${and(more, L)}` : ''}.`, `Il travaille surtout : ${and(first, L)}${more.length ? `, et aussi ${and(more, L)}` : ''}.`) : '';
  const chips = (without: Sub) => ([['easier', L('Een makkelijkere versie?', 'An easier version?', 'Une version plus facile ?')], ['harder', L('Een moeilijkere versie?', 'A harder version?', 'Une version plus difficile ?')], ['swap', L('Wat kan ik in de plaats doen?', 'What can I do instead?', 'Que faire à la place ?')], ['weight', L('Met hoeveel kilo begin ik?', 'How many kilos do I start with?', 'Avec combien de kilos commencer ?')]] as [Sub, string][])
    .filter(([k]) => k !== without && (k !== 'weight' || e.m.length) && (steps || !['easier', 'harder'].includes(k))).map(([, t]) => t).slice(0, 3);
  const base = { title: name, ex: e.n, topic: { ex: e.n }, also: chips(sub) };
  if (sub === 'easier' && steps) return reply('ex-easier', [L(`Makkelijker: ${ctx.text(steps.easier)}.`, `Easier: ${ctx.text(steps.easier)}.`, `Plus facile : ${ctx.text(steps.easier)}.`), L('Lukt dat 3 keer 10 nette herhalingen, ga dan terug naar de gewone versie.', 'When you manage 3 times 10 clean reps, go back to the normal version.', 'Quand tu réussis 3 fois 10 répétitions propres, reviens à la version normale.')], base);
  if (sub === 'harder' && steps) return reply('ex-harder', [L(`Moeilijker: ${ctx.text(steps.harder)}.`, `Harder: ${ctx.text(steps.harder)}.`, `Plus difficile : ${ctx.text(steps.harder)}.`)], base);
  if (sub === 'swap') { const alts = similarTo(e.n, ctx.data, 5); if (alts.length) return reply('ex-swap', [L('Deze werken op ongeveer dezelfde spieren:', 'These work about the same muscles:', 'Ceux-ci travaillent à peu près les mêmes muscles :')], { ...base, list: alts.map((x) => list(x, ctx, lang)) }); }
  if (sub === 'weight') {
    const s = startLoad(e.n, 10, 7, ctx.body ?? null) ?? startLoad(ctx.names?.[0]?.[e.n] ?? '', 10, 7, ctx.body ?? null), tip = L('Neem een gewicht waarmee je na de set nog 2 of 3 herhalingen over hebt. Begin liever te licht.', 'Take a weight that leaves you 2 or 3 reps after the set. Rather start too light.', 'Prends une charge qui te laisse 2 ou 3 répétitions en réserve. Commence plutôt trop léger.');
    if (!e.m.length) return reply('ex-weight', [L('Deze oefening doe je met je eigen lichaamsgewicht.', 'You do this exercise with your own body weight.', 'Cet exercice se fait au poids du corps.')], { ...base, want: 'last' });
    const guess = s?.kg ? s.perHand ? L(`Voor 10 herhalingen schat ik ${String(s.kg).replace('.', ',')} kg per hand om mee te beginnen.`, `For 10 reps I estimate ${s.kg} kg per hand to start with.`, `Pour 10 répétitions, j'estime ${String(s.kg).replace('.', ',')} kg par main pour commencer.`) : L(`Voor 10 herhalingen schat ik ${String(s.kg).replace('.', ',')} kg om mee te beginnen.`, `For 10 reps I estimate ${s.kg} kg to start with.`, `Pour 10 répétitions, j'estime ${String(s.kg).replace('.', ',')} kg pour commencer.`) : undefined;
    return reply('ex-weight', [tip], { ...base, want: 'last', guess });
  }
  if (sub === 'mine') return reply('ex-mine', [], { ...base, want: 'record' });
  if (sub === 'muscles' && works) return reply('ex-muscles', [works], base);
  return reply('ex-how', [...(e.q ? [`${ctx.text(e.q).replace(/\.$/, '')}.`] : []), ...(works ? [works] : []), ...(e.m.length ? [L(`Je hebt nodig: ${e.m.map((s) => ctx.gear(s.split('|').slice(0, 2).join('|')).toLowerCase()).join(', ')}.`, `You need: ${e.m.map((s) => ctx.gear(s.split('|').slice(0, 2).join('|')).toLowerCase()).join(', ')}.`, `Il te faut : ${e.m.map((s) => ctx.gear(s.split('|').slice(0, 2).join('|')).toLowerCase()).join(', ')}.`)] : [])], { ...base, want: 'last' });
}

const nameList = (ms: string[], lang: BellaLang, L: Say) => and([...new Set(ms)].slice(0, 3).map((m) => MUSCLE[m][lang === 'nl' ? 0 : lang === 'en' ? 1 : 2]), L);
function listFor(f: Find, from: number, lang: BellaLang, ctx: Ctx): Reply | null {
  const L = say(lang), all = pickList(f, ctx), six = all.slice(from, from + 6); if (!six.length) return null;
  const what = nameList(f.muscles, lang, L);
  return reply('find', [f.stretch ? L(`Stretches voor je ${what}:`, `Stretches for your ${what}:`, `Étirements pour : ${what}.`) : L(`Oefeningen voor je ${what}:`, `Exercises for your ${what}:`, `Exercices pour : ${what}.`)], { list: six.map((e) => list(e, ctx, lang, f.gear)), topic: { find: f, from: from + 6 },
    also: [...(all.length > from + 6 ? [L('Toon er nog', 'Show me more', 'Montre-m\'en d\'autres')] : []), ...(!f.stretch && f.gear !== 'none' ? [L('Zonder materiaal', 'Without equipment', 'Sans matériel')] : []), ...(!f.stretch && f.gear !== 'db' ? [L('Met dumbbells', 'With dumbbells', 'Avec des haltères')] : [])].slice(0, 3) });
}

/** A whole workout from the generator of the app, for the time, the muscles and the material that were asked. */
function makeWorkout(t: string, question: string, lang: BellaLang, who: BellaWho, ctx: Ctx): Reply | null {
  const L = say(lang), min = /(\d{2,3})\s*(?:min|')/.exec(t), hour = /\b(?:een uur|1 uur|an hour|one hour|une heure|1 h(?:our|eure)?)\b/.test(t), minutes = Math.min(75, Math.max(15, min ? +min[1] : hour ? 60 : 45)), ms = musclesIn(t), gear = gearIn(question);
  const goal = ms.length >= 5 ? 'sterker' : ms.some((m) => ['glutes', 'quads', 'hamstrings', 'calves'].includes(m)) ? 'billen' : ms.some((m) => ['abs', 'obliques'].includes(m)) ? 'core' : ms.some((m) => ['chest', 'back', 'shoulders', 'biceps', 'triceps'].includes(m)) ? 'boven' : ms.includes('cardio') || /hiit|afval|vet|lose weight|fat|maigrir/.test(t) ? 'conditie' : 'sterker';
  // one or two muscles: a short list for exactly those
  if (ms.length && ms.length <= 4 && !ms.includes('cardio')) {
    const n = Math.min(7, Math.max(3, Math.round((minutes - 5) / 7))), some = pickList({ muscles: ms, gear, stretch: false, easy: /beginner|debutant/.test(t), avoid: '' }, ctx).slice(0, 14), turn = ctx.seed ?? 0, best = some.slice(0, n), later = some.slice(n), items = best.map((e, i) => (turn > 0 && later.length && (i + turn) % 2 ? later[(i + turn) % later.length] : e)).filter((e, i, l) => l.indexOf(e) === i);
    if (items.length >= 2) return reply('workout', [L(`Een training van ongeveer ${minutes} minuten voor je ${nameList(ms, lang, L)}. Warm eerst 5 minuten op en rust ongeveer een minuut tussen de sets.`, `A workout of about ${minutes} minutes for your ${nameList(ms, lang, L)}. First warm up for 5 minutes and rest about a minute between sets.`, `Une séance d'environ ${minutes} minutes : ${nameList(ms, lang, L)}. Échauffe-toi d'abord 5 minutes et repose-toi environ une minute entre les séries.`)], {
      list: items.map((e) => ({ name: e.n, open: true, sub: /plank|hold|wall sit|sit op|l-sit|muurhouding|superman|bird dog|sfinx/i.test(e.n) ? '3 × 30 s' : '3 × 10–12' })), also: [L('Maak een andere', 'Make another one', 'Fais-en une autre')], topic: { make: question }, ...(who === 'a' ? {} : { href: who === 'c' ? '/app/generator?m=pt' : '/app/generator', page: 'Generator' }) });
  }
  const home: Record<string, number> = { matten: 1, ...(gear && gear !== 'none' && gear !== 'machine' ? Object.fromEntries((SAMEGEAR[gear] ?? [gear]).map((k) => [k, 4])) : {}), ...(gear && gear !== 'none' ? { hbank: 1 } : {}) };
  const gym: Record<string, number> = Object.fromEntries('matten db kb lh ez plates rack hbank kabel bovm beenm beenpers rugm toestel rekstok box roei fiets loopband el'.split(' ').map((k) => [k, 4]));
  const o: Options = withGoal({ mode: 'pt', people: 1, ...lessonSplit(minutes), space: gear ? 'klein' : 'fitness', level: /beginner|debutant/.test(t) ? 'beginner' : 'gemengd', mats: gear && gear !== 'machine' ? home : gym, injuries: '', blocks: [], want: { goal, shape: 'mix' } } as Options);
  let s; try { s = generate(o, ctx.data, ctx.seed ?? 1); } catch { return null; }
  const items = s.blocks.flatMap((b) => b.items.map((i) => ({ i, b }))); if (items.length < 2) return null;
  return reply('workout', [L(`Een training van ongeveer ${Math.round(s.seconds / 60)} minuten. Warm eerst ${Math.round(o.warmup)} minuten op en eindig rustig.`, `A workout of about ${Math.round(s.seconds / 60)} minutes. First warm up for ${Math.round(o.warmup)} minutes and finish easily.`, `Une séance d'environ ${Math.round(s.seconds / 60)} minutes. Échauffe-toi d'abord ${Math.round(o.warmup)} minutes et termine doucement.`)], {
    list: items.map(({ i, b }) => ({ name: i.name, open: true, sub: b.form === 'klassikaal' ? ctx.text(i.dose) : [`${b.rounds} ${L(b.rounds === 1 ? 'ronde' : 'rondes', b.rounds === 1 ? 'round' : 'rounds', b.rounds === 1 ? 'tour' : 'tours')}`, ctx.text(i.dose)].join(' · ') })),
    also: [L('Maak een andere', 'Make another one', 'Fais-en une autre')], topic: { make: question }, ...(who === 'a' ? {} : { href: who === 'c' ? '/app/generator?m=pt' : '/app/generator', page: 'Generator' }) });
}

/** Everything together: danger first, then sums, then exercises, then the written answers. */
export function bella(question: string, lang: BellaLang, who: BellaWho, ctx: Ctx | null): Found | Reply {
  question = question.replace(/\boef?f?[ei]n[a-z]{2,7}\b/gi, (w) => (distance(w.toLowerCase(), 'oefeningen') <= 2 ? 'oefeningen' : distance(w.toLowerCase(), 'oefening') <= 2 ? 'oefening' : w));
  question = question.replace(/\b(thuis|home|buik|been|arm|krachttraining)s?(workout|training)\b/gi, '$1 $2');
  const spaced = question.replace(/(\w{3,}?)(?:spier)?(oefening(?:en)?)\b/gi, '$1 $2');
  const base = ask(question, lang, who), t = plainText(question).replace(/\b(\w{3,}?)(?:spier)?(oefening(?:en)?)\b/g, '$1 $2').replace(/\b(\w{4,}?)(?:spier)?(stretch\w*)\b/g, '$1 $2');
  if (base.kind === 'urgent' || base.kind === 'talk') return base;
  if (base.kind === 'answer' && base.answer.id === 'binge') return { ...base, also: [] };   // no tips about food next to this one
  const own = who === 'c' ? null : ownNumbers(question);
  if (own) return reply('mine', [], { mine: own, ...(own.what === 'food' ? { href: '/app/nutrition', page: 'Nutrition' } : own.what === 'count' || own.what === 'km' ? (own.period === 'month' ? { href: '/app/month', page: 'Monthly overview' } : own.period === 'year' ? { href: '/app/year', page: 'Progress' } : { href: '/app/week', page: 'Week overview' }) : { href: '/app/progress', page: 'Progress' }) });
  const eaten = foodFact(question, lang); if (eaten) return reply('food', eaten);
  const body = bodySum(question, lang, who === 'c' ? null : ctx?.body); if (body) return reply('body', body);
  const id = base.kind === 'answer' ? base.answer.id : '', sure = base.kind === 'answer' ? base.score ?? 0 : 0;
  if (PAIN.test(t) && !/spierpijn|sore|courbature/.test(t)) {
    const care = BELLA.find((x) => x.id === { c: 'injurygen', a: 'paincoached', s: 'painalone' }[who]);   // pain never gets a tip about an exercise
    return !care || (base.kind === 'answer' && ['painalone', 'paincoached', 'injurygen', 'soreness', 'medical', 'medicalclient', 'cramps', 'dizzy', 'sidestitch', 'phototests', 'livesession'].includes(base.answer.id) || (base.kind === 'answer' && CARE.includes(base.answer.id) && sure >= 0.85 && (base.answer.id !== 'wrists' || /pols|wrist|poignet/.test(t)))) ? base : { kind: 'answer', answer: care, also: [], score: 1 };
  }
  const sum = sums(question, lang, ctx ?? undefined); if (sum) return sum;
  if (!ctx) return base;
  const L = say(lang), subs = SUB.filter(([, r]) => r.test(t)).map(([k]) => k), sub = subs[0] ?? 'how', words = fold(question).filter((w) => !TALKY.has(w));

  const short = t.split(' ').length <= 8;
  // following up on what was just said: "and easier?", "without equipment", "show me more"
  const last = ctx.last;
  if (ctx.last?.ex && subs.length && !words.length && short) { const e = index(ctx).list.find((x) => x.e.n === ctx.last!.ex)?.e; if (e) return aboutExercise(e, sub, lang, ctx); }
  if (last?.find && /^(?:en |and |et )?(?:toon er|nog |meer|show me more|more|encore|montre m|d autres|andere)/.test(t) && !musclesIn(t).length) { const r = listFor(last.find, last.from ?? 0, lang, ctx); if (r) return r; }
  if (last?.find && gearIn(spaced) && !musclesIn(t).length && short && (findExercises(question, ctx, 1)[0]?.score ?? 0) < 0.8) { const r = listFor({ ...last.find, gear: gearIn(spaced) }, 0, lang, ctx); if (r) return r; }
  if (last?.make && /^(?:maak een andere|make another|fais en une autre|nog een|een andere)/.test(t)) return makeWorkout(plainText(last.make.replace(/minuten|minutes?/gi, 'min')), last.make, lang, who, ctx) ?? base;

  // two exercises side by side
  if (sure < 1.05 && /\b(verschil|difference|vs|versus|beter|better|mieux)\b/.test(t)) {
    const parts = t.replace(/^.*\b(?:tussen|between|entre)\b/, '').split(/\b(?:vs|versus|of|or|ou|en|and|et|dan|than|que)\b/).map((p) => findExercises(p, ctx, 1)[0]).filter((x) => x && x.score >= 0.8);
    if (parts.length >= 2 && parts[0].e !== parts[1].e) {
      const line = (e: GenExercise) => { const { first, more } = muscleNames(e, lang); return `${ctx.name(e.n)}: ${L('vooral', 'mainly', 'surtout')} ${and(first, L)}${more.length ? `, ${L('ook', 'also', 'aussi')} ${and(more, L)}` : ''}. ${e.q ? `${ctx.text(e.q).replace(/\.$/, '')}.` : ''}`; };
      return reply('ex-diff', [line(parts[0].e), line(parts[1].e), L('Kies wat past bij je doel en wat je zonder pijn goed kan uitvoeren. Afwisselen mag ook.', 'Choose what fits your goal and what you can do well without pain. Alternating is fine too.', 'Choisis ce qui convient à ton objectif et ce que tu fais bien sans douleur. Alterner est possible aussi.')], { list: [parts[0].e, parts[1].e].map((e) => list(e, ctx, lang)), topic: { ex: parts[0].e.n } });
    }
  }

  const found = findExercises(question, ctx), top = found[0], score = top?.score ?? 0;
  const muscles = musclesIn(t), asksList = /\b(rek|oefening\w*|exercises?|exercices?|stretch\w*|rekken|etirement\w*|lenig\w*)\b/.test(t), plural = /\b(oefeningen|exercises|exercices|stretches|etirements|rekoefeningen|stretchoefeningen)\b/.test(t);
  const asksTrain = /\b(train\w*|sterker|versterk\w*|strengthen|stronger|muscler|renforcer|travailler|kweken|opbouwen|build|groter|bigger)\b/.test(t);

  // a workout for today, not a program of weeks
  if (sure < 1 && (/\d+ ?min/.test(t) || /\b(maak|geef|stel|ontwerp|bedenk|genereer|make|give|create|design|cree|donne|fais|propose|wil een|want a|veux une|zoek een|snelle|korte|quick|short)\b/.test(t)) && /\b(training|workout|seance|session|trainingssessie|circuit)\b/.test(t) && (muscles.length || gearIn(spaced) || /\d+ ?min|\buur\b|\bhour\b|\bheure\b|vandaag|today|aujourd/.test(t)) && !/\b(schema|programma|program|programme|weken|weeks|semaines|klant|client|kalender|calendar|korter|shorter|les|boeken|book)\b/.test(t)) { const r = makeWorkout(plainText(question.replace(/minuten|minutes?/gi, 'min')), question, lang, who, ctx); if (r) return r; }

  // the written answer wins when it fits clearly better than the exercise
  const clear = score >= 0.86 && words.length > 0;
  const ownTopic = ['firstpullup', 'firstpushup', 'planklong', 'squatdepth', 'deadliftback', 'warmup', 'restlong', 'liftshoes', 'plateau', 'breathlift', 'belt', 'hyroxwhat'].includes(id) && !['swap', 'weight', 'mine', 'muscles'].includes(sub) && /\b(kan (?:nog )?(?:geen|niet)|leer|leren|eerste|lang|diep\w*|voorbij|slecht\w*|gevaarlijk|rug|rust\w*|schoen\w*|adem\w*|vast|vooruitgang|riem|veilig|seconden|meer|learn|first|cannot|can ?t|long|deep|bad|dangerous|back|shoes?|breath\w*|rest|stuck|safe\w*|more|apprendre|premiere?|longtemps|temps|profond\w*|mauvais|dangereux|dos|chaussures?|sais pas|repos|stagne|plus de|orteils|toes|tenen|genou\w*|knees?)\b/.test(t);
  const wantsList = muscles.length > 0 && (asksList || asksTrain || !!gearIn(spaced)) && sure < (gearIn(spaced) ? 1.05 : 0.8);
  if (sure >= 1.05 || (sure >= 0.62 && !wantsList && !(clear && !ownTopic))) return base;   // above 1: word for word one of the known questions
  if (sub === 'diff' && !clear) return base;

  const stretches = /\b(stretch\w*|rekken|rek|etire\w*|lenig\w*|souple\w*|flexib\w*)\b/.test(t);
  if (clear && !(muscles.length && (plural || (stretches && words.length <= 2)) && score < 1.2)) return aboutExercise(top.e, sub === 'diff' ? 'how' : sub, lang, ctx);
  if (muscles.length && (asksList || asksTrain || gearIn(spaced)) && sure < (gearIn(spaced) ? 1.05 : 0.8)) {
    const f: Find = { muscles, gear: gearIn(spaced), stretch: stretches, easy: /\b(beginner\w*|makkelijke?|easy|debutant\w*|faciles?)\b/.test(t), avoid: [/zonder spring|geen spring|no jump|sans saut|buren|stil/.test(t) && 'j', /kniev?r?i?e?n?d?e?l?i?j?k|zonder (?:mijn )?knie|zwakke knie|bad knees?|knee friendly/.test(t) && 'k', /polsvriendelijk|zonder pols/.test(t) && 'p'].filter(Boolean).join('') };
    const r = listFor(f, 0, lang, ctx) ?? (f.gear ? listFor({ ...f, gear: null }, 0, lang, ctx) : null); if (r) return r;
  }
  // only a follow-up question about the last exercise: "and which muscles?"
  if (last?.ex && subs.length && words.length <= 1 && score < 0.7) { const e = index(ctx).list.find((x) => x.e.n === last.ex)?.e; if (e) return aboutExercise(e, sub, lang, ctx); }
  if (score >= 0.72 && sure < 0.62) return aboutExercise(top.e, sub === 'diff' ? 'how' : sub, lang, ctx);
  if (base.kind === 'answer') return base;
  if (score >= 0.6 && words.length) return reply('ex-which', [L('Welke oefening bedoel je?', 'Which exercise do you mean?', 'De quel exercice parles-tu ?')], { list: found.filter((x) => x.score >= Math.max(0.42, score - 0.2)).slice(0, 5).map((x) => list(x.e, ctx, lang)) });
  return base;
}
export type { Answer };

// Numbers Bella can give without AI: what is in a food, what an activity burns, BMI, daily use and how long losing weight takes.
// Foods per 100 grams from NEVO online 2025/9.0 (RIVM), rounded; the activities with the usual MET values. And: is this a question
// about somebody's own trainings? The app then looks the answer up with their own account.
import { type BellaLang, distance, plainText } from './bella.ts';

const pick = (lang: BellaLang) => (nl: string, en: string, fr: string) => (lang === 'nl' ? nl : lang === 'en' ? en : fr);
const clean = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/(\d),(\d)/g, '$1.$2').replace(/[’`]/g, "'");

// names nl|en|fr|kcal protein carbs fat fibre|grams of a portion|what that portion is in nl;en;fr
const FOODS = `banaan,bananen|banana|banane|92 1.1 20 0.3 1.9|120|een banaan;a banana;une banane
appel,appels|apple|pomme|56 0.3 12 0.2 2|150|een appel;an apple;une pomme
peer,peren|pear|poire|55 0.2 11.7 0.3 2.2|150|een peer;a pear;une poire
sinaasappel,sinaasappels|orange|orange|48 0.8 7.9 1 2|150|een sinaasappel;an orange;une orange
kiwi,kiwis|kiwi|kiwi|64 1 11.4 0.6 2|75|een kiwi;a kiwi;un kiwi
aardbeien,aardbei|strawberries,strawberry|fraises,fraise|29 0.7 5.1 0 1.1|150|een bakje;a small bowl;un petit bol
druiven,druif|grapes,grape|raisins,raisin|78 0.6 16.8 0.2 1.8|125|een trosje;a small bunch;une petite grappe
mango|mango|mangue|66 0.6 14.3 0.2 1.6|150|een halve mango;half a mango;une demi-mangue
ananas|pineapple|ananas|54 0.5 12 0.1 1.6|150|twee schijven;two slices;deux tranches
avocado,avocados|avocado|avocat|186 2 1.8 18.4 3.1|80|een halve avocado;half an avocado;un demi-avocat
dadels,dadel|dates|dattes,datte|305 2 70.5 0 7.5|20|drie gedroogde dadels;three dried dates;trois dattes sèches
rozijnen|raisins|raisins secs|325 3.1 71.7 0.5 3.7|30|een handje;a small handful;une petite poignée
ei,eieren,eitje|egg,eggs|oeuf,oeufs|128 12.3 0 8.8 0|55|een gekookt ei;a boiled egg;un œuf dur
kipfilet,kip,kippenborst|chicken breast,chicken|blanc de poulet,poulet|158 30.9 0 3.8 0|150|een kipfilet, bereid gewogen;a chicken breast, weighed cooked;un blanc de poulet, pesé cuit
rundsgehakt,gehakt|minced beef,ground beef,mince|hache de boeuf,hache|225 18.9 0.2 16.5 0|125|een portie, rauw gewogen;a portion, weighed raw;une portion, pesée crue
hamburger|burger patty,hamburger,burger|hamburger,burger|255 22.5 0.9 17.9 0|100|enkel het vlees;just the patty;la viande seule
zalm|salmon|saumon|220 25.2 0 13.2 0|125|een moot, bereid gewogen;a fillet, weighed cooked;un pavé, pesé cuit
tonijn|tuna|thon|109 24.9 0 1 0|110|een blikje in water, uitgelekt;a tin in water, drained;une boîte au naturel, égouttée
kabeljauw,witte vis|cod,white fish|cabillaud,poisson blanc|105 23 1 1 0|150|een portie;a portion;une portion
garnalen,garnaal|shrimps,shrimp,prawns|crevettes,crevette|70 15.4 0 0.9 0|100|een portie;a portion;une portion
ham|ham|jambon|134 18 2.5 5.7 0|30|twee sneetjes;two slices;deux tranches
tofu|tofu|tofu|119 12.4 1.5 6.6 2|125|een portie;a portion;une portion
tempeh,tempe|tempeh|tempeh|128 17.6 0.4 4.7 6.2|125|een portie;a portion;une portion
linzen|lentils|lentilles|99 8.8 11.6 0.7 5.3|150|een portie, gekookt;a portion, cooked;une portion, cuite
kidneybonen,bonen|kidney beans,beans|haricots rouges,haricots|115 8.3 13.9 0.7 9.8|150|een portie, gekookt;a portion, cooked;une portion, cuite
havermout|oats,oatmeal,porridge|flocons d avoine,avoine|366 12.8 59.2 6.2 11.1|50|een kom, droog gewogen;a bowl, weighed dry;un bol, pesé sec
rijst,witte rijst|rice,white rice|riz,riz blanc|146 3.2 32.2 0.3 0.7|180|een portie, gekookt;a portion, cooked;une portion, cuite
bruine rijst,zilvervliesrijst|brown rice|riz complet|131 3.1 26.4 1 2.1|180|een portie, gekookt;a portion, cooked;une portion, cuite
volkoren pasta,volkorenpasta,pasta,spaghetti|whole grain pasta,pasta,spaghetti|pates completes,pates,spaghetti|134 5.6 23.7 0.9 4.2|200|een bord volkoren, gekookt;a plate of whole grain, cooked;une assiette, complètes, cuites
quinoa|quinoa|quinoa|114 4.4 18.5 1.9 2.8|180|een portie, gekookt;a portion, cooked;une portion, cuite
couscous|couscous|couscous|121 4 24 0.7 1.2|180|een portie, gekookt;a portion, cooked;une portion, cuite
aardappelen,aardappel|potatoes,potato|pommes de terre,pomme de terre|88 2 19 0 1.8|200|drie kleine, rauw gewogen;three small ones, weighed raw;trois petites, pesées crues
zoete aardappel,zoete aardappelen|sweet potato,sweet potatoes|patate douce,patates douces|91 1.2 19.7 0.3 2.4|200|een middelgrote, rauw gewogen;a medium one, weighed raw;une moyenne, pesée crue
friet,frieten,frietjes,frites,patat|fries,french fries|frites|263 3.1 28 14.7 3.2|150|een kleine portie, zonder saus;a small portion, without sauce;une petite portion, sans sauce
bruin brood,volkoren brood,volkorenbrood,brood,boterham,boterhammen|brown bread,whole grain bread,bread,slice of bread|pain complet,pain gris,pain|239 9.9 43.3 1.8 4.9|35|een snee bruin brood;a slice of brown bread;une tranche de pain gris
wit brood,witbrood|white bread|pain blanc|248 9 48.1 1.6 2.6|30|een snee wit brood;a slice of white bread;une tranche de pain blanc
croissant,croissants|croissant|croissant,croissants|403 9.6 42.2 21.2 2.5|50|een croissant;a croissant;un croissant
muesli,granola|muesli,granola|muesli,granola|341 10.7 56.6 5.3 12|50|een kom;a bowl;un bol
wrap,wraps,tortilla|wrap,tortilla|wrap,tortilla|298 8.5 50.8 5.5 4.1|62|een grote wrap;a large wrap;un grand wrap
skyr|skyr|skyr|60 10.6 3.7 0 0|200|een kom;a bowl;un bol
kwark,magere kwark,platte kaas|quark,low fat quark|fromage blanc|51 8.4 3.8 0 0|200|een kom, mager;a bowl, low fat;un bol, maigre
griekse yoghurt|greek yoghurt,greek yogurt|yaourt grec|122 3.8 3.8 10 0|150|een potje, vol;a pot, full fat;un pot, entier
yoghurt|yoghurt,yogurt|yaourt|56 3.8 3.4 2.7 0|150|een potje, volle;a pot, whole milk;un pot, entier
melk,halfvolle melk|milk,semi skimmed milk|lait,lait demi ecreme|45 3.4 4.7 1.4 0|200|een glas, halfvol;a glass, semi-skimmed;un verre, demi-écrémé
huttenkase,cottage cheese|cottage cheese|cottage cheese|92 11.2 2.3 3.9 0|100|een half potje;half a tub;un demi-pot
mozzarella|mozzarella|mozzarella|253 18.7 0.7 19.5 0|60|een halve bol;half a ball;une demi-boule
feta|feta|feta|274 16.6 0.6 22.8 0|40|een portie;a portion;une portion
kaas,goudse kaas|cheese,gouda|fromage,gouda|370 23 0 30.5 0|25|een snee jonge kaas;a slice of young cheese;une tranche de fromage jeune
amandelen,amandel|almonds,almond|amandes,amande|622 25.4 5 53.4 10.2|25|een handje;a handful;une poignée
walnoten,walnoot|walnuts,walnut|noix|706 15.9 5.1 68.1 4.6|25|een handje;a handful;une poignée
cashewnoten,cashews,cashew|cashews,cashew nuts|noix de cajou|615 21.2 20.8 48.9 3.8|25|een handje;a handful;une poignée
noten,notenmix|nuts,mixed nuts|melange de noix|658 18.1 8.9 59.6 6.7|25|een handje;a handful;une poignée
pindas,pinda,pinda s|peanuts,peanut|cacahuetes,cacahuete|627 25.2 11.8 51.7 6.8|25|een handje;a handful;une poignée
pindakaas|peanut butter|beurre de cacahuete,beurre de cacahuetes|654 22.5 10 56.4 8|15|een eetlepel;a tablespoon;une cuillère à soupe
olijfolie,olie|olive oil,oil|huile d olive,huile|900 0 0 100 0|10|een eetlepel;a tablespoon;une cuillère à soupe
boter,roomboter|butter|beurre|737 0.7 1.1 81.2 0|6|voor een boterham;for a slice of bread;pour une tartine
honing|honey|miel|321 0.3 80 0 0|15|een eetlepel;a tablespoon;une cuillère à soupe
confituur,jam|jam|confiture|248 0.3 60.8 0.1 1.2|15|voor een boterham;for a slice of bread;pour une tartine
suiker|sugar|sucre|400 0 100 0 0|4|een klontje;a cube;un morceau
pure chocolade,donkere chocolade|dark chocolate|chocolat noir|531 6.5 46.7 33.7 7.2|20|twee blokjes;two squares;deux carrés
melkchocolade,chocolade|milk chocolate,chocolate|chocolat au lait,chocolat|548 7 52 34.1 2.8|20|twee blokjes;two squares;deux carrés
chips|crisps,potato chips|chips|538 6.3 52.3 32.8 4|30|een klein zakje;a small bag;un petit sachet
pizza|pizza|pizza|203 7.5 23 8.6 1.7|350|een hele margherita;a whole margherita;une margherita entière
ijs,roomijs,ijsje|ice cream|glace,creme glacee|216 2.9 25.3 11.3 0.5|50|een bol;a scoop;une boule
hummus|hummus,houmous|houmous|320 7.7 11.3 25.8 5.4|30|een grote eetlepel;a large tablespoon;une grosse cuillère
broccoli|broccoli|brocoli|27 3.9 0.8 0.3 2.7|200|een portie;a portion;une portion
wortel,wortels,wortelen|carrot,carrots|carotte,carottes|32 0.8 5.3 0.3 2.8|100|een grote wortel;a large carrot;une grosse carotte
tomaat,tomaten|tomato,tomatoes|tomate,tomates|25 0.8 3.4 0.6 1.6|100|een tomaat;a tomato;une tomate
komkommer|cucumber|concombre|13 0.7 1.3 0.4 0.6|100|een stuk;a piece;un morceau
paprika,paprikas|bell pepper,pepper|poivron,poivrons|25 0.8 4.2 0.1 1.9|150|een paprika;a pepper;un poivron
spinazie|spinach|epinards|25 2.9 0.7 0.9 1.4|150|een portie, gekookt;a portion, cooked;une portion, cuite
sla|lettuce|salade verte,laitue|16 1.6 1 0.3 1.4|50|een kom;a bowl;un bol
cola,frisdrank|coke,cola,soft drink,soda|coca,cola,soda|41 0 10.4 0 0|330|een blikje;a can;une canette
bier,pint,pintje|beer,pint|biere|44 0.4 3 0 0.3|250|een pintje;a small beer;une petite bière
wijn,rode wijn|wine,red wine|vin,vin rouge|76 0.1 0.2 0 0|125|een glas rood;a glass of red;un verre de rouge
sportdrank,aquarius|sports drink|boisson sportive|29 0 7.1 0 0|500|een flesje;a bottle;une bouteille`
  .split('\n').map((l) => {
    const [nl, en, fr, per, g, what] = l.split('|'), [kcal, protein, carbs, fat, fibre] = per.split(' ').map(Number);
    return { names: { nl: nl.split(','), en: en.split(','), fr: fr.split(',') }, kcal, protein, carbs, fat, fibre, g: Number(g), what: what.split(';') };
  });
type Food = (typeof FOODS)[number];
// how the food is written in an answer, with its accents
const SHOWN: Record<string, string> = { oeuf: 'œuf', oeufs: 'œufs', 'hache de boeuf': 'haché de bœuf', hache: 'haché de bœuf', 'flocons d avoine': "flocons d'avoine", avoine: "flocons d'avoine", pates: 'pâtes', 'pates completes': 'pâtes complètes', cacahuetes: 'cacahuètes', cacahuete: 'cacahuètes', 'beurre de cacahuete': 'beurre de cacahuète', 'beurre de cacahuetes': 'beurre de cacahuète', 'huile d olive': "huile d'olive", epinards: 'épinards', biere: 'bière', 'creme glacee': 'crème glacée', 'pinda s': "pinda's", pindas: "pinda's", 'lait demi ecreme': 'lait demi-écrémé', huttenkase: 'hüttenkäse', 'melange de noix': 'mélange de noix', tempe: 'tempeh' };

function foodIn(t: string, lang: BellaLang): { food: Food; name: string } | null {
  const all = ` ${t} `; let best: { food: Food; name: string } | null = null;
  // in French bread is "pain", in English that is something else
  const order: BellaLang[] = [lang, ...(['nl', 'en', 'fr'] as const).filter((l) => l !== lang && !(l === 'fr' && /\bpain\b/.test(t)))];
  for (const l of order) { for (const food of FOODS) for (const name of food.names[l]) if (all.includes(` ${name} `) && (!best || name.length > best.name.length)) best = { food, name }; if (best) return best; }
  // one typing mistake in a longer name
  for (const w of t.split(' ')) if (w.length >= 6) for (const food of FOODS) for (const name of food.names[lang]) if (name.length >= 6 && distance(w, name) === 1) return { food, name };
  return null;
}
const ASKS: [keyof Pick<Food, 'kcal' | 'protein' | 'carbs' | 'fat' | 'fibre'>, RegExp][] = [
  ['protein', /\b(?:eiwit\w*|protein\w*)\b/], ['carbs', /\b(?:koolhydra\w*|carb\w*|glucides?)\b/], ['fibre', /\b(?:vezels?|fib(?:re|er)s?)\b/], ['fat', /\b(?:vet|vetten|fat|fats|lipides?|graisses?|matieres grasses)\b/],
  ['kcal', /\b(?:calor\w*|kcal|cal|energie|voedingswaarde\w*|macro\w*|nutrition\w* (?:facts|value)|valeurs? nutritive\w*|valeurs? nutritionnelle\w*|dikmakend|dikmaker|fattening|fait grossir)\b/],
];
/** "How much protein is in chicken?" Null when it is not about one food. */
export function foodFact(question: string, lang: BellaLang): string[] | null {
  const t = plainText(question), ask = ASKS.find(([, r]) => r.test(t))?.[0]; if (!ask) return null;
  const f = foodIn(t, lang); if (!f) return null;
  // somebody's own day, a goal or a whole diet is another question
  if (/\b(?:vandaag|today|aujourd|per dag|a day|per day|par jour|nodig|need|besoin|verbrand\w*|burn\w*|brule\w*|depens\w*|afvallen|maigrir|bijhouden|noteren|scannen|log|track|noter)\b/.test(t)) return null;
  const L = pick(lang), { food } = f, i = lang === 'nl' ? 0 : lang === 'en' ? 1 : 2, n = (x: number) => (x < 10 ? Math.round(x * 10) / 10 : Math.round(x)).toLocaleString(lang === 'en' ? 'en-GB' : 'nl-BE');
  const own = food.names[lang].includes(f.name) ? f.name : food.names[lang][0], name = SHOWN[own] ?? own;
  const asked = /(\d{1,4})\s*(?:g|gr|gram|grams|grammes?)\b/.exec(clean(question)), count = /\b(\d{1,2})\s+(?:\w+\s+)?\w+/.exec(clean(question).replace(/\d+\s*(?:g|gr|gram|grams|grammes?)\b/g, ''));
  const many = !asked && count && +count[1] >= 2 && +count[1] <= 12 && ['ei', 'eieren', 'egg', 'eggs', 'oeuf', 'oeufs', 'banaan', 'bananen', 'banana', 'banane', 'bananas', 'bananes', 'appels', 'apples', 'pommes', 'croissants'].includes(f.name) ? +count[1] : 1;
  const g = asked && +asked[1] > 0 ? +asked[1] : food.g * many, of = (k: typeof ask) => n((food[k] * g) / 100), what = asked ? `${g} gram${lang === 'fr' && g > 1 ? 'mes' : lang === 'fr' ? 'me' : lang === 'en' ? 's' : ''} ${name}` : many > 1 ? `${many} × ${food.what[i]} (${g} g)` : `${food.what[i]} (${g} g)`;
  const head = `${name[0].toUpperCase()}${name.slice(1)}`, unit = { kcal: 'kcal', protein: L('g eiwit', 'g protein', 'g de protéines'), carbs: L('g koolhydraten', 'g carbs', 'g de glucides'), fat: L('g vet', 'g fat', 'g de lipides'), fibre: L('g vezels', 'g fibre', 'g de fibres') };
  return [
    `${head}, ${what}: ${L('ongeveer', 'about', 'environ')} ${of(ask)} ${unit[ask]}.`,
    `${L('Per 100 gram', 'Per 100 grams', 'Pour 100 grammes')}: ${(['kcal', 'protein', 'carbs', 'fat', 'fibre'] as const).map((k) => `${n(food[k])} ${unit[k]}`).join(', ')}.`,
    L('Bron: NEVO (RIVM), afgerond. Een merk kan wat anders bevatten: kijk op de verpakking of scan de streepjescode bij Voeding.', 'Source: NEVO (RIVM), rounded. A brand can differ: look at the pack or scan the barcode under Nutrition.', "Source : NEVO (RIVM), arrondi. Une marque peut différer : regarde l'emballage ou scanne le code-barres dans Nutrition."),
  ];
}

// ── the body ──────────────────────────────────────────────────────────────────────────────────────────
const MOVES: [RegExp, number, [string, string, string]][] = [
  [/\b(?:wandel\w*|walk\w*|march\w*)\b/, 3.5, ['wandelen', 'walking', 'marcher']],
  [/\b(?:touwtje ?spring\w*|jump ?rope|skipping|corde a sauter)\b/, 11, ['touwtjespringen', 'skipping rope', 'corde à sauter']],
  [/\b(?:hyrox|crossfit)\b/, 9, ['Hyrox', 'Hyrox', 'Hyrox']],
  [/\b(?:hiit|interval\w*|tabata|circuit\w*)\b/, 8, ['een circuit of HIIT', 'a circuit or HIIT', 'un circuit ou HIIT']],
  [/\b(?:kracht\w*|fitness\w*|gewichten|gewichtheffen|strength|weights|lifting|musculation|muscu)\b/, 4.5, ['krachttraining', 'strength training', 'la musculation']],
  [/\b(?:fiets\w*|spinning|cycl\w*|bike|biking|velo|spin)\b/, 7, ['fietsen', 'cycling', 'le vélo']],
  [/\b(?:zwem\w*|swim\w*|nager|nage|natation)\b/, 7, ['zwemmen', 'swimming', 'la natation']],
  [/\b(?:roei\w*|row\w*|rameur|aviron)\b/, 7, ['roeien', 'rowing', 'le rameur']],
  [/\b(?:voetbal\w*|football|soccer|foot)\b/, 7.5, ['voetbal', 'football', 'le football']],
  [/\b(?:tennis|padel|badminton|squash)\b/, 6.5, ['een racketsport', 'a racket sport', 'un sport de raquette']],
  [/\b(?:boks\w*|box(?:e|en|ing)|kickboks\w*|kickboxing)\b/, 7.5, ['boksen', 'boxing', 'la boxe']],
  [/\b(?:yoga|pilates)\b/, 2.8, ['yoga of pilates', 'yoga or Pilates', 'le yoga ou le Pilates']],
  [/\b(?:dans\w*|danc\w*|zumba)\b/, 5.5, ['dansen', 'dancing', 'la danse']],
  [/\b(?:loop\w*|lopen|hardlop\w*|jog\w*|run\w*|cour\w*|course|footing|marathon)\b/, 9.3, ['lopen', 'running', 'courir']],
];
const kilos = (s: string) => { const m = /(\d{2,3}(?:\.\d)?)\s*(?:kg|kilo\w*)/.exec(s), v = m ? +m[1] : NaN; return v >= 30 && v <= 250 ? v : null; };
const height = (s: string) => { const a = /\b(1\d\d|2[0-2]\d)\s*(?:cm|centimet\w*)\b/.exec(s), b = /\b([12])\s*(?:\.|m|meter|metre)\s*(\d{2})\b/.exec(s), cm = a ? +a[1] : b ? +b[1] * 100 + +b[2] : NaN; return cm >= 120 && cm <= 225 ? cm : null; };
const years = (s: string) => { const m = /\b(\d{2})\s*(?:jaar|jarige?|years?|yrs?|ans?)\b/.exec(s); return m ? +m[1] : null; };
type Me = { sex: string | null; kg: number | null; age: number | null } | null | undefined;

/** BMI, calories burned, daily use and the weeks that losing weight takes. Null when the question is about something else. */
export function bodySum(question: string, lang: BellaLang, me?: Me): string[] | null {
  const s = clean(question), t = plainText(question), L = pick(lang), n1 = (x: number) => (Math.round(x * 10) / 10).toLocaleString(lang === 'en' ? 'en-GB' : 'nl-BE'), ten = (x: number) => Math.round(x / 10) * 10;
  const kg = kilos(s), cm = height(s), age = years(s) ?? me?.age ?? null;
  if (/\b(?:bmi|imc)\b/.test(t) && kg && cm) {
    if (age != null && age < 18) return [L('BMI zoals voor volwassenen klopt niet als je nog groeit. Je huisarts kan het met je bekijken.', 'BMI as used for adults is not right while you are still growing. Your doctor can look at it with you.', "L'IMC des adultes ne vaut pas quand tu grandis encore. Ton médecin peut le regarder avec toi.")];
    const b = kg / (cm / 100) ** 2;
    return [L(`${n1(kg)} kg bij ${cm} cm geeft een BMI van ${n1(b)}.`, `${n1(kg)} kg at ${cm} cm gives a BMI of ${n1(b)}.`, `${n1(kg)} kg pour ${cm} cm donne un IMC de ${n1(b)}.`),
      b < 18.5 ? L('Dat is lager dan het gezonde gebied voor volwassenen (18,5 tot 25). Praat erover met je huisarts.', 'That is below the healthy range for adults (18.5 to 25). Talk about it with your doctor.', "C'est sous la zone saine des adultes (18,5 à 25). Parles-en à ton médecin.")
        : L('Voor volwassenen geldt 18,5 tot 25 als gezond. BMI ziet geen verschil tussen spier en vet, dus wie veel spieren heeft, zit al snel hoger.', 'For adults 18.5 to 25 counts as healthy. BMI sees no difference between muscle and fat, so with a lot of muscle you are soon higher.', "Pour un adulte, 18,5 à 25 est considéré comme sain. L'IMC ne distingue pas muscle et graisse, on est donc vite plus haut avec beaucoup de muscle.")];
  }
  const burns = /\b(?:verbrand\w*|verbruik\w*|burn\w*|brul\w*|depens\w*)\b/.test(t) || /\b(?:calor\w*|kcal)\b.*\b(?:door|met|bij|by|from|avec|en)\b/.test(t) && /\d\s*(?:min|uur|km|hour|heure)/.test(s);
  const sex = /\b(?:vrouw|woman|female|femme)\b/.test(t) ? 'female' : /\b(?:man|male|homme)\b/.test(t) ? 'male' : me?.sex ?? null;
  const move = MOVES.find(([r]) => r.test(t));
  if (burns && !move && kg && cm && age && age >= 18 && (sex === 'male' || sex === 'female')) {
    const rest = 10 * kg + 6.25 * cm - 5 * age + (sex === 'male' ? 5 : -161);
    return [L(`In rust ongeveer ${ten(rest)} kcal per dag.`, `At rest about ${ten(rest)} kcal a day.`, `Au repos, environ ${ten(rest)} kcal par jour.`),
      L(`Met weinig beweging ${ten(rest * 1.4)}, met 3 tot 4 trainingen per week ${ten(rest * 1.6)}, met veel sport of een fysiek beroep ${ten(rest * 1.8)} kcal.`, `With little movement ${ten(rest * 1.4)}, with 3 to 4 workouts a week ${ten(rest * 1.6)}, with a lot of sport or a physical job ${ten(rest * 1.8)} kcal.`, `Avec peu de mouvement ${ten(rest * 1.4)}, avec 3 à 4 séances par semaine ${ten(rest * 1.6)}, avec beaucoup de sport ou un métier physique ${ten(rest * 1.8)} kcal.`),
      L('Een schatting met de formule van Mifflin-St Jeor; het kan makkelijk 10% schelen.', 'An estimate with the Mifflin-St Jeor formula; it can easily be 10% off.', 'Une estimation avec la formule de Mifflin-St Jeor ; elle peut facilement varier de 10 %.')];
  }
  // steps: about 0.7 m each, walking
  const steps = /(\d{1,2})[ .]?(\d{3})\s*(?:stappen|steps|pas)\b/.exec(question.toLowerCase());
  if (burns && steps) {
    const count = +(steps[1] + steps[2]), w = kg ?? me?.kg ?? 70, km = count * 0.0007, out = ten(km * w * 0.7), shown = count.toLocaleString(lang === 'en' ? 'en-GB' : 'nl-BE');
    return [L(`${shown} stappen is ongeveer ${n1(km)} km en kost ongeveer ${out} kcal voor iemand van ${n1(w)} kg.`, `${shown} steps is about ${n1(km)} km and takes about ${out} kcal for somebody of ${n1(w)} kg.`, `${shown} pas, c'est environ ${n1(km)} km et ${out} kcal pour une personne de ${n1(w)} kg.`),
      L('Een ruwe schatting: je pas en je tempo maken verschil.', 'A rough estimate: your stride and pace make a difference.', 'Une estimation grossière : ta foulée et ton allure comptent.')];
  }
  if (burns && move) {
    const w = kg ?? me?.kg ?? 70, run = move[1] === 9.3, walk = move[1] === 3.5, i = lang === 'nl' ? 0 : lang === 'en' ? 1 : 2;
    const far = /(\d+(?:\.\d+)?)\s*(?:km|kilomet\w*)/.exec(s) ?? (/halve marathon|half marathon|semi marathon/.test(t) ? ['', '21.1'] : /\bmarathon\b/.test(t) ? ['', '42.2'] : null), h = /(\d+(?:\.\d+)?)\s*(?:uur|hours?|heures?|h\b|u\b)/.exec(s) ?? (/\b(?:een uur|an hour|one hour|une heure)\b/.test(t) ? ['', '1'] : null), m = /(\d{1,3})\s*min/.exec(s);
    const min = (h ? +h[1] * 60 : 0) + (m ? +m[1] : 0) || 60, weight = L(`voor iemand van ${n1(w)} kg`, `for somebody of ${n1(w)} kg`, `pour une personne de ${n1(w)} kg`);
    const first = (run || walk) && far ? L(`${n1(+far[1])} km ${move[2][i]} kost ongeveer ${ten(+far[1] * w * (run ? 1 : 0.7))} kcal ${weight}.`, `${n1(+far[1])} km of ${move[2][i]} takes about ${ten(+far[1] * w * (run ? 1 : 0.7))} kcal ${weight}.`, `${n1(+far[1])} km à ${move[2][i]}, c'est environ ${ten(+far[1] * w * (run ? 1 : 0.7))} kcal ${weight}.`)
      : L(`${min} minuten ${move[2][i]} kost ongeveer ${ten((move[1] * w * min) / 60)} kcal ${weight}.`, `${min} minutes of ${move[2][i]} takes about ${ten((move[1] * w * min) / 60)} kcal ${weight}.`, `${min} minutes : ${move[2][i]}, environ ${ten((move[1] * w * min) / 60)} kcal ${weight}.`);
    return [first, L('Een ruwe schatting: hoe harder je gaat, hoe meer. Horloges zitten er ook vaak ver naast.', 'A rough estimate: the harder you go, the more. Watches are often far off too.', "Une estimation grossière : plus tu forces, plus c'est haut. Les montres se trompent souvent aussi."),
      L('Je hoeft wat je verbrandt niet te "verdienen" of goed te maken met eten.', 'You do not have to earn your food or make up for it with exercise.', "Tu n'as pas à mériter ta nourriture ni à la compenser par le sport.")];
  }
  // "lose 5 kg": a range of weeks; not for a minor, and not towards a low weight
  const lose = /(\d{1,2}(?:\.\d)?)\s*(?:kg|kilo\w*)?\s*(?:afvallen|kwijt|vermageren|verliezen)|(?:lose|losing|perdre|maigrir de)\s*(\d{1,2}(?:\.\d)?)\s*(?:kg|kilo\w*)/.exec(s);
  if (lose && !/\b(?:per week|a week|par semaine|per maand|a month|par mois|snel|fast|vite)\b/.test(t)) {
    const x = +(lose[1] ?? lose[2]), w = me?.kg ?? 75; if (!(x >= 1 && x <= 40)) return null;
    if ((age != null && age < 18) || (me?.kg != null && (me.kg - x < 52 || x / me.kg > 0.25))) return null;
    const a = Math.max(1, Math.round(x / (w * 0.01))), b = Math.max(a + 1, Math.round(x / (w * 0.005)));
    return [L(`${n1(x)} kg afvallen duurt op een gezond tempo ongeveer ${a} tot ${b} weken.`, `Losing ${n1(x)} kg takes about ${a} to ${b} weeks at a healthy pace.`, `Perdre ${n1(x)} kg prend environ ${a} à ${b} semaines à un rythme sain.`),
      L('Dat is een half tot één procent van je gewicht per week. In het begin gaat het vaak sneller, daarna trager. Blijf krachttraining doen en eet genoeg eiwit.', 'That is half to one percent of your weight a week. It often goes faster at first and slower later. Keep doing strength training and eat enough protein.', "C'est un demi à un pour cent de ton poids par semaine. Souvent plus vite au début, puis plus lentement. Continue la musculation et mange assez de protéines."),
      L('Heb je al een gezond gewicht, ben je zwanger of ziek? Overleg dan eerst met je arts of een diëtist.', 'Already at a healthy weight, pregnant or ill? Talk to your doctor or a dietitian first.', "Déjà à un poids sain, enceinte ou malade ? Parles-en d'abord à ton médecin ou à un diététicien.")];
  }
  return null;
}

// ── somebody's own numbers ────────────────────────────────────────────────────────────────────────────
export type Own = { what: 'count' | 'km' | 'last' | 'streak' | 'weight' | 'food' | 'records'; period: 'week' | 'month' | 'year' };
/** Is this about what somebody did themselves? Then the app answers with their own numbers. */
export function ownNumbers(question: string): Own | null {
  const t = plainText(question);
  const period: Own['period'] = /\b(?:maand|month|mois)\b/.test(t) ? 'month' : /\b(?:jaar|year|annee|an)\b/.test(t) ? 'year' : 'week', time = /\b(?:deze|dit|this|cette|ce|vorige|last|al|so far)\b.*\b(?:week|maand|jaar|month|year|semaine|mois|annee)\b/.test(t);
  const did = /\b(?:heb ik|ik (?:al|heb)|did i|have i|i (?:did|have)|ai je|j ai|je me suis|me suis je)\b/.test(t);
  if (/\b(?:vandaag|today|aujourd)\b/.test(t) && /\b(?:calor\w*|kcal|eiwit\w*|protein\w*|koolhydra\w*|carbs|glucides|gegeten|eaten|mange)\b/.test(t) && /\b(?:ik|i|je|ai|mijn|my|mes)\b/.test(t) && /\b(?:nog|al|heb|mag|left|already|have|did|eat|reste|ai|deja|encore)\b/.test(t)) return { what: 'food', period };
  if (did && /\b(?:km|kilometers?|kilometres?|ver|far|loin)\b/.test(t) && /\b(?:gelopen|gelop\w*|run|ran|couru|gedaan|done|faits?)\b/.test(t)) return { what: 'km', period };
  if (/\b(?:hoeveel dagen|weken|weeks?|jours|semaines|days) (?:op een rij|op rij|na elkaar|in a row|d affilee|de suite)\b|\b(?:mijn|my|ma) (?:streak|reeks|serie)\b|^streak$/.test(t)) return { what: 'streak', period };
  if (/\b(?:mijn|my|mon|ma|mes) (?:laatste|vorige|last|previous|derniere?s?) (?:training\w*|workouts?|sessie|sessions?|seances?|entrainements?)\b|\bwanneer heb ik (?:het )?laatst (?:getraind|gesport)\b|\bwhen did i last (?:train|work out)\b|\bma derniere seance\b|\bquand me suis je entraine\b/.test(t)) return { what: 'last', period };
  if (/\b(?:wat weeg ik|hoeveel weeg ik|mijn (?:huidig\w* )?(?:lichaams)?gewicht (?:nu|vandaag|evolutie)|what do i weigh|how much do i weigh|my (?:current )?body ?weight|combien je pese|mon poids actuel|quel est mon poids)\b/.test(t)) return { what: 'weight', period };
  if (/\b(?:mijn (?:nieuwe |laatste |beste )?(?:records|prs|pr s)|my (?:new |latest |best )?(?:records|prs|pr s)|mes (?:nouveaux |derniers )?records)\b/.test(t)) return { what: 'records', period };
  if (did && /\b(?:getraind|gesport|trainingen|trained|train|worked out|work out|workouts|entraine\w*|seances|trainde)\b/.test(t) && (time || /\b(?:hoeveel|hoe vaak|how many|how often|combien)\b/.test(t))) return { what: 'count', period };
  if (time && /\b(?:wat heb ik|what did i|what have i|qu ai je)\b/.test(t)) return { what: 'count', period };
  return null;
}

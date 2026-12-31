// The generator and the exercise library work with Dutch names and texts (they are also the keys in the database).
// This turns them into English or French when they are shown: names and explanations from exercises-<lang>.json,
// and the sentences the generator makes itself ("3 sets per oefening") from the rules below.
import { PLAN_SAYS } from './plan-says.ts';
/** n: names that differ from the Dutch one; same: names that are the same; s: sentences. */
export type ExerciseTexts = { same?: string[]; n: Record<string, string>; s: Record<string, string> };
type L = 'en' | 'fr';

export const sentences = (t: string) => t.replace(/\s+/g, ' ').split(/(?<=[.!?])\s+(?=[A-ZÉ‘0-9])/).map((x) => x.trim()).filter(Boolean);

const upper = (s: string, like: string) => (/^[A-ZÉ]/.test(like) ? s.charAt(0).toUpperCase() + s.slice(1) : s);
let lower: { from: ExerciseTexts; n: Map<string, string> } | null = null;
function byName(name: string, d: ExerciseTexts): string | undefined {
  if (d.n[name]) return d.n[name];
  if (lower?.from !== d) lower = { from: d, n: new Map(Object.entries(d.n).map(([k, v]) => [k.toLowerCase(), v])) };
  return lower.n.get(name.trim().toLowerCase());
}
let kept: { from: ExerciseTexts; s: Set<string> } | null = null;
function same(name: string, d: ExerciseTexts): string | undefined {
  if (kept?.from !== d) kept = { from: d, s: new Set((d.same ?? []).map((x) => x.toLowerCase())) };
  return kept.s.has(name.trim().toLowerCase()) ? name.trim() : undefined;
}
/** The name of an exercise in the chosen language; a name of the coach's own stays as it is. */
export const exerciseName = (name: string, d: ExerciseTexts | null) => (d && (byName(name, d) ?? d.s[name])) || name;

/** A text of an exercise or a session. `ui` looks a text up in the app's own dictionary (undefined when it is not there). */
export function exerciseText(text: string, lang: L, d: ExerciseTexts, ui: (s: string) => string | undefined = () => undefined, onMiss?: (s: string) => void): string {
  const find = (s: string): string | undefined => { const c = s.trim().charAt(0).toUpperCase() + s.trim().slice(1); return d.s[s.trim()] ?? d.s[c] ?? byName(s, d) ?? same(s, d); };
  const one = (s: string): string => {
    const x = s.trim(), end = /[.]$/.test(x) ? '.' : '', b = end ? x.slice(0, -1) : x;
    if (!b) return s;
    const hit = d.s[b] ?? byName(b, d) ?? ui(x) ?? ui(b) ?? same(b, d) ?? rule(b, lang, one, find);
    if (hit === undefined && !/^[\d\s:.×–-]*( ?(s|m|km|min|cal|rpm|kg))?$|^(RPE|Tabata|AMRAP|Sprint) [\d/–]+( min)?$/.test(b)) onMiss?.(b);
    return (hit ?? b) + end;
  };
  const line = (l: string) => {
    const whole = l.trim().replace(/\.$/, '');
    if (d.s[whole]) return d.s[whole] + (/\.$/.test(l.trim()) ? '.' : '');
    return l.split(' · ').map((p) => {
      const hit = d.s[p.trim()] ?? byName(p, d) ?? ui(p.trim());
      return hit ?? sentences(p).map(one).join(' ');
    }).join(' · ');
  };
  return text.split('\n').map(line).join('\n');
}

const KIND_NL: Record<string, string> = {
  'bag circuit': 'circuit op de zak', 'pads with the coach': 'pads met de coach', 'partner pads': 'pads per twee', 'shadowboxing & conditioning': 'schaduwboksen en conditie',
  'engine emom': 'conditie-EMOM', 'hyrox strength': 'kracht', 'race simulation': 'wedstrijdsimulatie', 'run intervals': 'loopintervallen', 'station circuit': 'circuit van stations', 'station complex': 'twee stations na elkaar', 'compromised running': 'lopen op vermoeide benen',
  'climbing (strength)': 'klimmen (kracht)', endurance: 'duur', 'intervals (hiit)': 'intervallen (HIIT)', pyramid: 'piramide', 'cardio + strength': 'cardio en kracht', 'low impact': 'weinig impact',
};
const KIND_EN: Record<string, string> = { 'hyrox strength': 'strength', 'engine emom': 'engine EMOM', 'intervals (hiit)': 'intervals (HIIT)' };
/** The titles of classes and Hyrox workouts are made from the (English) name of their kind; this says them in Dutch. */
export const titleNl = (t: string) => t.replace(/^(Hyrox|Spinning|Swiss Jump|Boxing): (.+?)( voor \d+| \(duo\))?$/, (all, k, w, x = '') => (KIND_NL[w] ? `${k}: ${KIND_NL[w]}${x}` : all));

// what the Hyrox program and an own class say, whole sentences
const HYROX_SAYS: Record<string, [string, string]> = {
  'Hyrox: wedstrijd of test': ['Hyrox: race or test', 'Hyrox : course ou test'], 'Eigen groepsles': ['Own class', 'Cours personnel'],
  'Rustig opbouwen, dan lichte sets van de eerste oefeningen': ['Build up easily, then light sets of the first exercises', 'Monte doucement en intensité, puis des séries légères des premiers exercices'],
  'Rustig, op het einde 3 versnellingen van 15 s': ['Easy, with 3 strides of 15 s at the end', 'Tranquille, avec 3 accélérations de 15 s à la fin'],
  'Stevig, maar elke herhaling even snel': ['Hard, but every repeat at the same speed', 'Soutenu, mais chaque répétition à la même vitesse'], 'Elke herhaling even snel': ['Every repeat at the same speed', 'Chaque répétition à la même vitesse'],
  'Je kan nog enkele woorden zeggen': ['You can still say a few words', 'Tu peux encore dire quelques mots'], 'Je kan de hele tijd blijven praten': ['You can keep talking the whole time', 'Tu peux parler tout le long'],
  'Zwaarder dan in de race, schouders laag': ['Heavier than in the race, shoulders low', 'Plus lourd qu’en course, épaules basses'], 'Zwaar, korte krachtige passen': ['Heavy, short powerful steps', 'Lourd, petits pas puissants'],
  'Van het lopen meteen naar het station, zonder rust': ['From the run straight to the station, without rest', 'De la course directement à l’atelier, sans repos'], 'Zoals in de wedstrijd: geen rust': ['As in the race: no rest', 'Comme en course : pas de repos'],
  'Noteer je tijden': ['Write down your times', 'Note tes temps'], 'Kort en scherp, je blijft fris': ['Short and sharp, you stay fresh', 'Court et vif, tu restes frais'],
  'Vertrek rustiger dan je denkt: de eerste kilometer mag niet de snelste zijn': ['Start slower than you think: the first kilometre must not be the fastest', 'Pars plus doucement que tu ne penses : le premier kilomètre ne doit pas être le plus rapide'],
  'Elke minuut start je de volgende oefening; wie klaar is, rust tot de volgende minuut': ['Start the next exercise every minute; when you are done, rest until the next minute', 'Commence l’exercice suivant chaque minute ; quand tu as fini, repos jusqu’à la minute suivante'],
  'Armen gestrekt, trek naar de heupen': ['Arms straight, pull to the hips', 'Bras tendus, tire vers les hanches'], Combinatie: ['Combination', 'Combinaison'], Rondes: ['Rounds', 'Rounds'],
  'Cooldown en stretchen': ['Cool-down and stretching', 'Retour au calme et étirements'], 'Op handen en voeten, lage heupen': ['On hands and feet, hips low', 'Sur les mains et les pieds, hanches basses'],
  'Diep zitten, explosief strekken en de bal boven het hoofd duwen': ['Sit deep, extend explosively and push the ball overhead', 'Descends bas, tends-toi de façon explosive et pousse le ballon au-dessus de la tête'],
  'Dumbbell thrusters': ['Dumbbell thrusters', 'Thrusters avec haltères'], 'Farmers carry met dumbbells': ['Farmers carry with dumbbells', 'Farmers carry avec haltères'], 'Halterschijf duwen over de mat': ['Weight plate push across the mat', 'Poussée de disque sur le tapis'],
  'Lichaam in één lijn, borst naar de handen': ['Body in one line, chest to the hands', 'Corps aligné, poitrine vers les mains'], 'Medicijnbal thrusters': ['Medicine ball thrusters', 'Thrusters avec médecine-ball'],
  'Rustig opbouwen: mobiliseren, activeren en een paar lichte herhalingen van de eerste oefeningen': ['Build up easily: mobilise, activate and a few light reps of the first exercises', 'Monte doucement : mobilise, active et quelques répétitions légères des premiers exercices'],
  'Rustig uitbollen en de gewerkte spieren 30 s per kant stretchen': ['Wind down easily and stretch the worked muscles 30 s per side', 'Termine tranquillement et étire les muscles travaillés 30 s par côté'],
  'Versnellingsloop 10 m': ['Build-up run 10 m', 'Accélération progressive 10 m'], 'Versnellingsloop 20 m': ['Build-up run 20 m', 'Accélération progressive 20 m'], 'Versnellingsloop 40 m': ['Build-up run 40 m', 'Accélération progressive 40 m'], 'Sprint 10 m': ['Sprint 10 m', 'Sprint 10 m'], 'Sprint 20 m': ['Sprint 20 m', 'Sprint 20 m'], 'Sprint 30 m': ['Sprint 30 m', 'Sprint 30 m'], 'Sprint 40 m': ['Sprint 40 m', 'Sprint 40 m'], 'Sprint 10 m uit driepuntsstart': ['10 m sprint from a three-point start', 'Sprint 10 m départ trois appuis'], 'Sprint 10 m uit lig': ['10 m sprint from lying down', 'Sprint 10 m départ allongé'], 'Vliegende sprint 10 m': ['Flying sprint 10 m', 'Sprint lancé 10 m'], 'Vliegende sprint 20 m': ['Flying sprint 20 m', 'Sprint lancé 20 m'], 'Weerstandssprint 15 m': ['Resisted sprint 15 m', 'Sprint résisté 15 m'],
  'Squat en meteen boven het hoofd duwen': ['Squat and push overhead straight away', 'Squat puis pousse directement au-dessus de la tête'], 'Squat jump met stille landing': ['Squat jump with a held landing', 'Squat sauté avec réception tenue'], 'Broad jump met stille landing': ['Broad jump with a held landing', 'Saut en longueur avec réception tenue'], 'Skater jump met stille landing': ['Skater jump with a held landing', 'Saut du patineur avec réception tenue'], 'Broad jumps': ['Broad jumps', 'Sauts en longueur sans élan'], 'Depth jumps': ['Depth jumps', 'Sauts en contrebas'],
  'Lat pulldown met weerstandsband': ['Band lat pulldown', 'Tirage vertical à l’élastique'], 'Straight-arm pulldown met elastiek': ['Straight-arm pulldown with a band', 'Pulldown bras tendus avec élastique'],
  'Walking lunges met dumbbells': ['Walking lunges with dumbbells', 'Fentes marchées avec haltères'], 'Walking lunges met kettlebell': ['Walking lunges with a kettlebell', 'Fentes marchées avec kettlebell'],
  'Afbouwen voor de wedstrijd': ['Tapering for the race', 'Affûtage avant la course'], 'Tempo vasthouden': ['Hold the pace', 'Garder l’allure'], 'Gelijkmatig, tot het einde': ['Steady, to the end', 'Régulier, jusqu’à la fin'],
};
type Rule = [RegExp, (m: string[], t: (s: string) => string) => [string, string] | undefined];
const round = (n: string) => (n === '1' ? ['round', 'tour'] : ['rounds', 'tours']);
/** The texts the generator puts together itself. Each gives [english, french]. */
const RULES: Rule[] = [
  [/^.+$/, ([x]) => HYROX_SAYS[x] ?? PLAN_SAYS[x]],
  // one workout per sport
  [/^Teams van (\d+(?: à \d+)?): één werkt, de rest rust$/, ([, n]) => [`Teams of ${n.replace('à', 'to')}: one works, the others rest`, `Équipes de ${n} : un travaille, les autres se reposent`]],
  [/^(\d+) min: het team telt samen zijn rondes$/, ([, n]) => [`${n} min: the team counts its rounds together`, `${n} min : l’équipe compte ses tours ensemble`]],
  [/^Verdeel de groep over (\d+) (?:baan|banen) volgens snelheid en vertrek 10 s na elkaar$/, ([, n]) => [`Divide the group over ${n} lane${n === '1' ? '' : 's'} by speed and start 10 s apart`, `Répartis le groupe sur ${n} couloir${n === '1' ? '' : 's'} selon la vitesse et partez à 10 s d’intervalle`]],
  [/^Reeks (\d+): (\d+× \d+ min) snel, dan je partner$/, ([, n, x]) => [`Set ${n}: ${x} fast, then your partner`, `Série ${n} : ${x} rapide, puis ton partenaire`]],
  [/^Aflossing: (\d+)× (\d+) beurten elk$/, ([, a, b]) => [`Relay: ${a}× ${b} turns each`, `Relais : ${a}× ${b} passages chacun`]],
  [/^Fietsen: kop over kop, beurten van (\d+) min$/, ([, n]) => [`Cycling: turns of ${n} min in front`, `Vélo : relais de ${n} min en tête`]],
  [/^(\d+) beurten van (\d+) min op kop$/, ([, a, b]) => [`${a} turns of ${b} min in front`, `${a} relais de ${b} min en tête`]],
  [/^Ronde (\d+): ([AB]) loopt, ([AB]) doet kracht$/, ([, n, a, b]) => [`Round ${n}: ${a} runs, ${b} does strength`, `Tour ${n} : ${a} court, ${b} fait de la force`]],
  [/^Lopen en kracht: (\d+)× wisselen$/, ([, n]) => [`Running and strength: change ${n}×`, `Course et force : ${n} changements`]],
  [/^Om de (\d+) min wisselen$/i, ([, n]) => [`Change every ${n} min`, `Changez toutes les ${n} min`]],
  [/^Kracht: telkens (\d+) herhalingen per oefening, zoveel rondes als lukt$/i, ([, n]) => [`Strength: ${n} reps per exercise each time, as many rounds as you can`, `Force : ${n} répétitions par exercice, autant de tours que possible`]],
  [/^(Personal training|Duotraining|Groepstraining voor (\d+)): (sterker worden|spieren opbouwen|afvallen en fitter worden|betere conditie|buik, billen en benen|bovenlichaam|sterke core|rug en houding|explosief en snel|fit en in balans)$/, ([, k, n, w]) => {
    const x = WANT[w]; return k === 'Personal training' ? [`Personal training: ${x[0]}`, `Personal training : ${x[1]}`] : k === 'Duotraining' ? [`Duo training: ${x[0]}`, `Entraînement en duo : ${x[1]}`] : [`Group training for ${n}: ${x[0]}`, `Cours collectif pour ${n} : ${x[1]}`]; }],
  [/^(\d+) van (\d+)$/, ([, a, b]) => [`${a} of ${b}`, `${a} sur ${b}`]],
  [/^(\d+ (?:min|s)) (versnellingen|wandelen|stevig fietsen)$/, ([, d, w]) => (w === 'wandelen' ? [`${d} walk`, `${d} de marche`] : w === 'versnellingen' ? [`${d} stride`, `${d} d’accélération`] : [`${d} steady ride, moderately hard`, `${d} de vélo soutenu`])],
  [/^(\d+ min) ([a-zé5 -]+)$/, ([, d, w]) => { const x = ENDURO[w] ? undefined : REPEAT[w]; return x && [`${d} ${x[0]}`, `${d} ${x[1]}`]; }],
  [/^(\d+ min) (fietsen|lopen), ronde (\d+)$/, ([, d, w, n]) => (w === 'lopen' ? [`${d} run, round ${n}`, `${d} de course, tour ${n}`] : [`${d} ride, round ${n}`, `${d} de vélo, tour ${n}`])],
  [/^Intervallen: (\d+× \d+ (?:m|min))$/, ([, x]) => [`Intervals: ${x}`, `Intervalles : ${x}`]],
  [/^Lange duurloop: (\d+ min)$/, ([, d]) => [`Long run: ${d}`, `Sortie longue : ${d}`]],
  [/^Samen (\d+) m, dat zijn (\d+) banen van (\d+) m$/, ([, a, b, c]) => [`${a} m in total, that is ${b} lengths of ${c} m`, `${a} m au total, soit ${b} longueurs de ${c} m`]],
  [/^(\d+ s) rust$/, ([, a]) => [`${a} rest`, `${a} de repos`]],
  [/^Lopen en kracht: (\d+) rondes$/, ([, n]) => [`Running and strength: ${n} rounds`, `Course et force : ${n} tours`]],
  [/^(\d+) rondes: (\d+ min) lopen \+ 2 oefeningen$/, ([, n, d]) => [`${n} rounds: ${d} run + 2 exercises`, `${n} tours : ${d} de course + 2 exercices`]],
  [/^Kracht, dan (\d+ min) lopen$/, ([, d]) => [`Strength, then ${d} run`, `Force, puis ${d} de course`]],
  [/^Koppeltraining: (\d+ min) fietsen, (\d+ min) lopen$/, ([, a, b]) => [`Brick workout: ${a} ride, ${b} run`, `Enchaînement : ${a} de vélo, ${b} de course`]],
  [/^Koppeltraining: (\d+)× fietsen en lopen$/, ([, n]) => [`Brick workout: ${n}× ride and run`, `Enchaînement : ${n}× vélo et course`]],
  [/^(\d+) × ([\d–]+)( s)? per kant$/, ([, n, x, u = '']) => [`${n} × ${x}${u} per side`, `${n} × ${x}${u} par côté`]],
  [/^Trapritme (\d+)$/, ([, n]) => [`Cadence ${n}`, `Cadence ${n}`]],
  [/^Heuvel (\d\/\d), (zittend|staand)$/, ([, n, w]) => (w === 'zittend' ? [`Hill ${n}, seated`, `Côte ${n}, assis`] : [`Hill ${n}, standing`, `Côte ${n}, en danseuse`])],
  [/^((?:Basis-bounce|Step jacks|Marcheren met|Zijwaarts tikken|Voet vooruit|Bounce met kleine|Diepe basis|Split-bounce|Snel marcheren)[^:]*): (.+)$/, ([, a, b], t) => [`${t(a)}: ${t(b)}`, `${t(a)} : ${t(b)}`]],
  [/^(\d+× )?(\d+ m) (schoolslag|borstcrawl)$/, ([, n = '', m, s]) => (s === 'schoolslag' ? [`${n}${m} breaststroke`, `${n}${m} de brasse`] : [`${n}${m} front crawl`, `${n}${m} de crawl`])],
  [/^(\d+ m) zo snel als je kan$/, ([, m]) => [`${m} as fast as you can`, `${m} aussi vite que possible`]],
  [/^Herstelrit: (\d+ min)$/, ([, m]) => [`Recovery ride: ${m}`, `Sortie de récupération : ${m}`]],
  [/^Zwemtest: (\d+ m)$/, ([, m]) => [`Swimming test: ${m}`, `Test de natation : ${m}`]],
  [/^Jouw doel: (\d+ m) zwemmen$/, ([, m]) => [`Your goal: swim ${m}`, `Ton objectif : nager ${m}`]],
  [/^Jouw tocht: ([\d,]+ km)$/, ([, m]) => [`Your tour: ${dot(m)}`, `Ta sortie : ${m}`]],
  [/^Rustig (ademen|bewegen) (\d+ min)$/, ([, k, m]) => (k === 'ademen' ? [`Breathe easily ${m}`, `Respire calmement ${m}`] : [`Move easily ${m}`, `Bouge tranquillement ${m}`])],
  [/^Doel: ([\d:]+)$/, ([, t]) => [`Goal: ${t}`, `Objectif : ${t}`]],
  [/^Loop ongeveer ([\d:]+) per km$/, ([, t]) => [`Run about ${t} per km`, `Cours à environ ${t} par km`]],
  [/^(Alle stations|Wissels) samen: ongeveer (\d+) min$/, ([, k, n]) => (k === 'Wissels' ? [`Transitions together: about ${n} min`, `Transitions au total : environ ${n} min`] : [`All stations together: about ${n} min`, `Tous les ateliers : environ ${n} min`])],
  [/^(\d+× \d+ m) rustig zwemmen$/, ([, d]) => [`${d} easy swimming`, `${d} nage calme`]],
  [/^Start to swim: (\d+) weken$/, ([, n]) => [`Start to swim: ${n} weeks`, `Apprendre à nager : ${n} semaines`]],
  [/^(Lopen en kracht|Fietsen|Zwemmen|Mobiliteit) op maat(?: \((.+?)\))?: (\d+) weken( \(.+\))?$/, ([, k, , n, w = '']) => { const x = { 'Lopen en kracht': ['Running and strength', 'Course et force'], Fietsen: ['Cycling', 'Vélo'], Zwemmen: ['Swimming', 'Natation'], Mobiliteit: ['Mobility', 'Mobilité'] }[k]!; return [`${x[0]} made for you: ${n} weeks${w}`, `${x[1]} sur mesure : ${n} semaines${w}`]; }],
  [/^Hyrox op maat: (\d+) weken( \(.+\))?$/, ([, n, w = '']) => [`Hyrox made for you: ${n} weeks${w}`, `Hyrox sur mesure : ${n} semaines${w}`]],
  [/^Hyrox-intervallen: (\d+× \d+ m)$/, ([, x]) => [`Hyrox intervals: ${x}`, `Intervalles Hyrox : ${x}`]],
  [/^(\d+× \d+ m) op Hyrox-tempo, (\d+) s wandelen$/, ([, x, r]) => [`${x} at Hyrox pace, ${r} s walk`, `${x} à l’allure Hyrox, ${r} s de marche`]],
  [/^Kracht voor Hyrox ([AB])$/, ([, x]) => [`Strength for Hyrox ${x}`, `Force pour Hyrox ${x}`]],
  [/^Hyrox-motor: EMOM (\d+) min$/, ([, x]) => [`Hyrox engine: EMOM ${x} min`, `Moteur Hyrox : EMOM ${x} min`]],
  [/^Lopen en stations: (\d+) rondes$/, ([, x]) => [`Running and stations: ${x} rounds`, `Course et ateliers : ${x} tours`]],
  [/^Hyrox-simulatie: 8 rondes op (\d+)%$/, ([, x]) => [`Hyrox simulation: 8 rounds at ${x}%`, `Simulation Hyrox : 8 tours à ${x} %`]],
  [/^Gewicht: ((?:2 × )?[\d,]+) kg(?: \(race: ((?:2 × )?\d+) kg(, slee inbegrepen)?\))?(, slee inbegrepen)?$/, ([, a, b, c, e]) => [`Weight: ${dot(a)} kg${b ? ` (race: ${b} kg${c ? ', sled included' : ''})` : ''}${e ? ', sled included' : ''}`, `Charge : ${a} kg${b ? ` (course : ${b} kg${c ? ', traîneau compris' : ''})` : ''}${e ? ', traîneau compris' : ''}`]],
  [/^Ronde (\d+)$/, ([, n]) => [`Round ${n}`, `Round ${n}`]],
  [/^(\d+) (rondes?)$/, ([, n]) => [`${n} ${round(n)[0]}`, `${n} ${round(n)[1]}`]],
  [/^([\d:]+) (s |min )?werken \/ (\d+) s (rust|wisselen|doorschuiven)$/, ([, a, u = '', c, w]) => [`${a} ${u}work / ${c} s ${w === 'rust' ? 'rest' : 'to change'}`.replace('  ', ' '), `${a} ${u}d’effort / ${c} s ${w === 'rust' ? 'de repos' : 'pour changer'}`]],
  [/^(\d+) sets per oefening$/, ([, n]) => [`${n} sets per exercise`, `${n} séries par exercice`]],
  [/^(\d+) s rust tussen de sets$/, ([, n]) => [`${n} s rest between sets`, `${n} s de repos entre les séries`]],
  [/^(\d+) stations na elkaar$/, ([, n]) => [`${n} stations one after another`, `${n} ateliers à la suite`]],
  [/^(\d+) stations$/, ([, n]) => [`${n} stations`, `${n} ateliers`]],
  [/^(\d+) groepjes van (\d+)(?: à (\d+))?$/, ([, g, a, b]) => [`${g} groups of ${b ? `${a} to ${b}` : a}`, `${g} groupes de ${b ? `${a} à ${b}` : a}`]],
  [/^In duo['’]s: de ene werkt (\d+) s terwijl de andere rust, dan wisselen$/, ([, n]) => [`In pairs: one works for ${n} s while the other rests, then switch`, `En duo : l’un travaille ${n} s pendant que l’autre récupère, puis on change`]],
  [/^(\d+) × tabata: 8 × 20 s (?:werken|alles geven) \/ 10 s rust(, de oefeningen wisselen af)?$/, ([, n, x]) => [`${n} × tabata: 8 × 20 s work / 10 s rest${x ? ', alternating the exercises' : ''}`, `${n} × tabata : 8 × 20 s d’effort / 10 s de repos${x ? ', en alternant les exercices' : ''}`]],
  [/^1 min rust (?:tussen de (tabata's|rondes)|ertussen)$/, ([, w]) => [`1 min rest ${w ? `between ${w === 'rondes' ? 'rounds' : 'tabatas'}` : 'in between'}`, `1 min de repos entre les ${w === 'rondes' ? 'tours' : 'tabatas'}`]],
  [/^HIIT: (\d+) s alles geven \/ (\d+) s rust per oefening, de oefeningen na elkaar$/, ([, a, b]) => [`HIIT: ${a} s all out / ${b} s rest per exercise, one exercise after another`, `HIIT : ${a} s à fond / ${b} s de repos par exercice, exercices à la suite`]],
  [/^(\d+) min: zoveel mogelijk rondes, iedereen op eigen tempo$/, ([, n]) => [`${n} min: as many rounds as possible, everyone at their own pace`, `${n} min : un maximum de tours, chacun à son rythme`]],
  [/^(\d+) min: herhalingen lopen op en weer af \(([\d-]+)\), oefeningen na elkaar$/, ([, n, l]) => [`${n} min: reps go up and down again (${l}), one exercise after another`, `${n} min : les répétitions montent puis redescendent (${l}), exercices à la suite`]],
  // doses
  [/^(\d+) s( \(wissel halverwege\))?$/, ([, n, w]) => [`${n} s${w ? ' (switch halfway)' : ''}`, `${n} s${w ? ' (change à mi-temps)' : ''}`]],
  [/^(\d+) s alles geven \/ (\d+) s rust( \(wissel halverwege\))?$/, ([, a, b, w]) => [`${a} s all out / ${b} s rest${w ? ' (switch halfway)' : ''}`, `${a} s à fond / ${b} s de repos${w ? ' (change à mi-temps)' : ''}`]],
  [/^((?:\d+ × )?\d+)( cal)?( per kant)$/, ([, n, c = '']) => [`${n}${c} per side`, `${n}${c} par côté`]],
  [/^(\d+) herhalingen$/, ([, n]) => [`${n} reps`, `${n} répétitions`]],
  [/^(\d+) cal samen$/, ([, n]) => [`${n} cal together`, `${n} cal ensemble`]],
  [/^(\d+) s per kant$/, ([, n]) => [`${n} s per side`, `${n} s par côté`]],
  [/^(\d+) × (\d+) m zwaar$/, ([, a, b]) => [`${a} × ${b} m heavy`, `${a} × ${b} m lourd`]],
  [/^(\d+) min \(± (\d+) passen\)$|^([\d.]+) min \(± (\d+) passen\)$/, (m) => { const [a, b] = [m[1] ?? m[3], m[2] ?? m[4]]; return [`${a} min (± ${b} steps)`, `${a} min (± ${b} pas)`]; }],
  [/^(\d+) (?:à (\d+) )?herhalingen$/, ([, a, b]) => [`${a}${b ? ` to ${b}` : ''} reps`, `${a}${b ? ` à ${b}` : ''} répétitions`]],
  [/^tot RPE (\d+)$/, ([, n]) => [`up to RPE ${n}`, `jusqu’à RPE ${n}`]],
  [/^weerstand (\d+)\/10$/, ([, n]) => [`resistance ${n}/10`, `résistance ${n}/10`]],
  // how a block works
  [/^(\d+) toestellen$/, ([, n]) => [`${n} machines`, `${n} machines`]],
  [/^(\d+) oefeningen$/, ([, n]) => [`${n} exercises`, `${n} exercices`]],
  [/^(\d+) groepjes, schuif door na elke (\d+) s$/, ([, a, b]) => [`${a} groups, move on every ${b} s`, `${a} groupes, changez toutes les ${b} s`]],
  [/^(\d+) rondes: (\d+) s vasthouden of dragen, (\d+) s rust$/, ([, a, b, c]) => [`${a} rounds: ${b} s hold or carry, ${c} s rest`, `${a} tours : ${b} s de maintien ou de portage, ${c} s de repos`]],
  [/^(\d+) rondes: (?:lopen ([\d-]+) m \((.+)\)|([\d,]+ k?m) lopen) en meteen een station, zonder rust$/, ([, n, l, p, d]) => {
    const w = PATTERN[p] ?? [p, p];
    return l ? [`${n} rounds: run ${l} m (${w[0]}) and straight into a station, no rest`, `${n} tours : cours ${l} m (${w[1]}) puis directement un atelier, sans repos`]
      : [`${n} rounds: run ${dot(d)} and straight into a station, no rest`, `${n} tours : cours ${d} puis directement un atelier, sans repos`]; }],
  [/^(\d+) rondes: twee stations na elkaar zonder rust, dan ([\d,]+ k?m) lopen$/, ([, n, d]) => [`${n} rounds: two stations back to back without rest, then run ${dot(d)}`, `${n} tours : deux ateliers à la suite sans repos, puis ${d} de course`]],
  [/^(Piramide [\d-]+ m|\d+ × [\d,]+ k?m) (.+?) met (\d+) s wandelen, dan wall balls op vermoeide benen$/, ([, d, t, s]) => {
    const w = PACE[t] ?? [t, t];
    return [`${dot(d).replace('Piramide', 'Pyramid')} ${w[0]} with ${s} s walking, then wall balls on tired legs`, `${d.replace('Piramide', 'Pyramide')} ${w[1]} avec ${s} s de marche, puis wall balls jambes fatiguées`]; }],
  [/^(?:Volledige race|(\d+) van de 8 stations) in raceorde, telkens (\d+) m lopen ervoor(?:, op (\d+) % van het racevolume)?$/, ([, n, m, v]) => [
    `${n ? `${n} of the 8 stations` : 'Full race'} in race order, ${m} m run before each${v ? `, at ${v}% of the race volume` : ''}`,
    `${n ? `${n} des 8 ateliers` : 'Course complète'} dans l’ordre de la course, ${m} m de course avant chacun${v ? `, à ${v} % du volume de course` : ''}`]],
  [/^AMRAP (\d+) min: zoveel mogelijk rondes$/, ([, n]) => [`AMRAP ${n} min: as many rounds as possible`, `AMRAP ${n} min : un maximum de tours`]],
  [/^EMOM (\d+) min: elke minuut (de herhalingen|een korte, explosieve set), de rest van de minuut (?:is )?rust$/, ([, n, w]) => [
    `EMOM ${n} min: ${w === 'de herhalingen' ? 'the reps' : 'a short, explosive set'} every minute, rest for what is left`, `EMOM ${n} min : ${w === 'de herhalingen' ? 'les répétitions' : 'une série courte et explosive'} chaque minute, repos le reste du temps`]],
  [/^Ik ga, jij gaat: de ene werkt (\d+) s, de andere rust, meteen wisselen$/, ([, n]) => [`I go, you go: one works for ${n} s, the other rests, switch straight away`, `À toi, à moi : l’un travaille ${n} s, l’autre récupère, on change aussitôt`]],
  [/^Ladder (\d+) min: ([\d-]+) herhalingen, oefeningen na elkaar$/, ([, n, l]) => [`Ladder ${n} min: ${l} reps, one exercise after another`, `Échelle ${n} min : ${l} répétitions, exercices à la suite`]],
  [/^Lukt het niet binnen (\d+) s\?$/, ([, n]) => [`Not done within ${n} s?`, `Pas fini en ${n} s ?`]],
  [/^Sets met (\d+) s rust$/, ([, n]) => [`Sets with ${n} s rest`, `Séries avec ${n} s de repos`]],
  [/^Teamdoel: samen (\d+) calorieën zo snel mogelijk$/, ([, n]) => [`Team goal: ${n} calories together as fast as you can`, `Objectif d’équipe : ${n} calories ensemble le plus vite possible`]],
  [/^In plaats van (.+) \((\d+ (?:m|reps)) in de race\)$/, ([, n, d]) => [`Instead of ${n === 'roeien' ? 'rowing' : n} (${d} in the race)`, `À la place de ${n === 'roeien' ? 'rameur' : n} (${d} en course)`]],
  // names with a number, and the timer
  [/^Lopen ([\d.]+ k?m)$/, ([, d]) => [`Run ${d}`, `Course ${d}`]],
  [/^Ronde (\d+)(?: van (\d+))?(?:: (.+))?$/, ([, n, m, r], t) => [`Round ${n}${m ? ` of ${m}` : ''}${r ? `: ${t(r)}` : ''}`, `Tour ${n}${m ? ` sur ${m}` : ''}${r ? ` : ${t(r)}` : ''}`]],
  [/^Rondes (\d+)–(\d+)$/, ([, a, b]) => [`Rounds ${a}–${b}`, `Tours ${a}–${b}`]],
  [/^Combinatie ([A-Z])$/, ([, c]) => [`Combination ${c}`, `Combinaison ${c}`]],
  [/^Station (\d+) van (\d+)$/, ([, a, b]) => [`Station ${a} of ${b}`, `Atelier ${a} sur ${b}`]],
  [/^Set (\d+) van (\d+)$/, ([, a, b]) => [`Set ${a} of ${b}`, `Série ${a} sur ${b}`]],
  [/^(\d+)( per kant)? herhalingen$/, ([, n, k]) => [`${n} reps${k ? ' per side' : ''}`, `${n} répétitions${k ? ' par côté' : ''}`]],
  [/^Volgende: (?:set (\d+)|(.+))$/, ([, n, r], t) => [`Next: ${n ? `set ${n}` : t(r)}`, `Ensuite : ${n ? `série ${n}` : t(r)}`]],
  [/^Volgende (ronde: (.+)|tabata)$/, ([, w, r], t) => (w === 'tabata' ? ['Next tabata', 'Tabata suivant'] : [`Next round: ${t(r)}`, `Tour suivant : ${t(r)}`])],
  [/^interval (\d+) van (\d+)$/, ([, a, b]) => [`interval ${a} of ${b}`, `intervalle ${a} sur ${b}`]],
  [/^partner ([AB]) werkt$/, ([, a]) => [`partner ${a} works`, `le partenaire ${a} travaille`]],
  [/^(\d+)\. (.+)$/, ([, n, r], t) => [`${n}. ${t(r)}`, `${n}. ${t(r)}`]],
  [/^Piramide (\d+) min$/, ([, n]) => [`Pyramid ${n} min`, `Pyramide ${n} min`]],
  [/^Versnelling (\d+) s$/, ([, n]) => [`Acceleration ${n} s`, `Accélération ${n} s`]],
  [/^Staand snel (\d+\/\d+)$/, ([, n]) => [`Standing fast ${n}`, `Debout rapide ${n}`]],
  // the made-to-measure running program
  [/^Week (\d+)–(\d+): (stabilisatie|krachtuithouding|spieropbouw|maximale kracht|explosieve kracht)$/, ([, a, b, k]) => [`Weeks ${a}–${b}: ${PHASE_TEXT[k][0]}`, `Semaines ${a}–${b} : ${PHASE_TEXT[k][1]}`]],
  [/^Week (\d+): (stabilisatie|krachtuithouding|spieropbouw|maximale kracht|explosieve kracht)$/, ([, a, k]) => [`Week ${a}: ${PHASE_TEXT[k][0]}`, `Semaine ${a} : ${PHASE_TEXT[k][1]}`]],
  [/^(Start to run|5 km|10 km|Halve marathon|Marathon|Uithouding opbouwen|Fitter worden|Afvallen|Athletic build|Spieropbouw|Sterker worden|Explosiever worden|Hoger springen|Sneller worden|Sneller en hoger springen|Betere conditie|Terug opstarten|Fit en sterk vanaf 55|Billen en benen|Bovenlichaam|Sterke core|Betere houding|Kracht voor lopers|Kracht voor fietsers|Kracht voor ploegsport|Kracht voor Hyrox) op maat: (\d+) weken( \(.+\))?$/, ([, g, n, w = '']) => { const x = RUN_GOAL[g] ?? [g, g]; return [`${x[0]} made to measure: ${n} weeks${w}`, `${x[1]} sur mesure : ${n} semaines${w}`]; }],
  [/^(Lange duurloop \(LSD\)|Extensieve duurloop|Intensieve duurloop|Fartlek|Heuvels): ((?:\d+× )?\d+ min|[\d,]+ km)$/, ([, k, d]) => [`${RUN_KIND[k][0]}: ${dot(d)}`, `${RUN_KIND[k][1]} : ${d}`]],
  [/^Duurloop: (\d+ min|[\d,]+ km) \+ versnellingen$/, ([, d]) => [`Easy run: ${dot(d)} + accelerations`, `Footing : ${d} + accélérations`]],
  [/^(5 km|10 km|Halve marathon|Marathon) onder ([\d:]+) op maat: (\d+) weken( \(.+\))?$/, ([, g, t, n, w = '']) => { const x = RUN_GOAL[g] ?? [g, g]; return [`${x[0]} under ${t}, made to measure: ${n} weeks${w}`, `${x[1]} en moins de ${t}, sur mesure : ${n} semaines${w}`]; }],
  [/^Lange duurloop \(LSD\): ([\d,]+ (?:min|km)), laatste ([\d,]+ (?:min|km)) op wedstrijdtempo$/, ([, a, b]) => [`Long slow run (LSD): ${dot(a)}, last ${dot(b)} at race pace`, `Longue sortie lente (LSD) : ${a}, les ${b.replace(/ (min|km)$/, ' derniers $1').replace('derniers min', 'dernières min')} à l’allure de course`]],
  [/^Wedstrijdtempo: (\d+× \d+ min)$/, ([, d]) => [`Race pace: ${d}`, `Allure de course : ${d}`]],
  [/^(Doel|Tijdsdoel): onder ([\d:]+), dat is ([\d:]+) per km$/, ([, k, t, p]) => [`${k === 'Doel' ? 'Goal' : 'Time goal'}: under ${t}, that is ${p} per km`, `${k === 'Doel' ? 'Objectif' : 'Objectif de temps'} : moins de ${t}, soit ${p} par km`]],
  [/^Tempo-interval: ([\d× m+-]+)$/, ([, d]) => [`Tempo interval: ${d}`, `Intervalles au tempo : ${d}`]],
  [/^(5 km|10 km|Halve marathon|Marathon):? wedstrijd of test$/, ([, g]) => { const x = RUN_GOAL[g] ?? [g, g]; return [`${x[0]}: race or test`, `${x[1]} : course ou test`]; }],
  // the made-to-measure triathlon program
  [/^(Sprinttriatlon|Kwarttriatlon|Olympische triatlon|Halve triatlon|Hele triatlon) op maat: (\d+) weken( \(.+\))?$/, ([, g, n, w = '']) => { const x = TRI_NAME[g]; return [`${x[0]}, made to measure: ${n} weeks${w}`, `${x[1]} sur mesure : ${n} semaines${w}`]; }],
  [/^Afstand: ([\d,]+ k?m) zwemmen, ([\d,]+ km) fietsen, ([\d,]+ km) lopen$/, ([, a, b, c]) => [`Distance: ${dot(a)} swim, ${dot(b)} bike, ${dot(c)} run`, `Distance : ${a} de natation, ${b} de vélo, ${c} de course à pied`]],
  [/^(Lange duurloop|Duurloop) (\d+ min)$/, ([, k, d]) => (k === 'Duurloop' ? [`Easy run ${d}`, `Footing ${d}`] : [`Long run ${d}`, `Sortie longue ${d}`])],
  [/^Zwemmen: (\d+× )?(\d+ m)( aan één stuk)?$/, ([, k = '', d, s]) => [`Swim: ${k}${d}${s ? ' non-stop' : ''}`, `Natation : ${k}${d}${s ? ' sans arrêt' : ''}`]],
  [/^Zwemmen: uithouding (\d+ m)$/, ([, d]) => [`Swim: endurance ${d}`, `Natation : endurance ${d}`]],
  [/^Fiets (\d+ min) \+ meteen lopen (\d+ min)$/, ([, a, b]) => [`Bike ${a} + straight into a run of ${b}`, `Vélo ${a} + enchaîné course ${b}`]],
  [/^(Infietsen|Uitfietsen) (\d+ min)$/, ([, k, d]) => (k === 'Infietsen' ? [`Warm-up ride ${d}`, `Échauffement à vélo ${d}`] : [`Cool-down ride ${d}`, `Retour au calme à vélo ${d}`])],
  [/^(Fietsen|Lange rit|Lopen): (.+)$/, ([, k, r], t) => { const x = { Fietsen: ['Bike', 'Vélo'], 'Lange rit': ['Long ride', 'Longue sortie à vélo'], Lopen: ['Run', 'Course'] }[k]!; return [`${x[0]}: ${t(r)}`, `${x[1]} : ${t(r)}`]; }],
  [/^Tempo ([\d:]+) per km$/, ([, p]) => [`Pace ${p} per km`, `Allure ${p} par km`]],
  [/^Zoek op het einde je wedstrijdtempo: ([\d:]+) per km$/, ([, p]) => [`Find your race pace towards the end: ${p} per km`, `Trouve ton allure de course vers la fin : ${p} par km`]],
  [/^Je doel is gemiddeld ([\d,]+) km per uur op het parcours van de wedstrijd$/, ([, v]) => [`Your goal is an average of ${dot(v)} km per hour on the race course`, `Ton objectif est une moyenne de ${v} km par heure sur le parcours de la course`]],
  [/^Doel (zwemmen|fietsen|lopen): ([\d:]+)$/, ([, k, t]) => { const x = { zwemmen: ['swim', 'natation'], fietsen: ['bike', 'vélo'], lopen: ['run', 'course'] }[k]!; return [`Goal ${x[0]}: ${t}`, `Objectif ${x[1]} : ${t}`]; }],
  [/^Vermogen (\d+–\d+) watt$/, ([, w]) => [`Power ${w} watts`, `Puissance ${w} watts`]],
  [/^Tempo ([\d:]+) per 100 m$/, ([, p]) => [`Pace ${p} per 100 m`, `Allure ${p} par 100 m`]],
  [/^(Rustig|Stevig|Wedstrijdtempo|Hard|Heel hard) fietsen: (\d+–\d+) watt$/, ([, k, w]) => { const x = { Rustig: ['Easy', 'tranquille'], Stevig: ['Steady', 'soutenu'], Wedstrijdtempo: ['Race pace', 'allure de course'], Hard: ['Hard', 'intense'], 'Heel hard': ['Very hard', 'très intense'] }[k]!; return [`${x[0]} cycling: ${w} watts`, `Vélo ${x[1]} : ${w} watts`]; }],
  [/^Zwemtempo dat je lang volhoudt: ([\d:]+) per 100 m$/, ([, p]) => [`Swim pace you can hold for long: ${p} per 100 m`, `Allure de nage que tu tiens longtemps : ${p} par 100 m`]],
  [/^(Inlopen|Uitlopen) (\d+ min|[\d,]+ km)$/, ([, k, d]) => (k === 'Inlopen' ? [`Warm-up jog ${dot(d)}`, `Échauffement en trottinant ${d}`] : [`Cool-down jog ${dot(d)}`, `Retour au calme en trottinant ${d}`])],
  [/^(\d+× \d+ m), 400 m joggen$/, ([, d]) => [`${d}, 400 m jog`, `${d}, 400 m en trottinant`]],
  [/^Start het schema op maandag ([\d-]+)$/, ([, d]) => [`Start the program on Monday ${d}`, `Commence le programme le lundi ${d}`]],
  [/^(Herstel|Lange trage duur \(LSD\)|Extensieve duur|Intensieve duur|Tempo-interval|Weerstand): (?:hartslag (onder )?([\d–]+))?(?:, )?(?:([\d:]+–[\d:]+) per km)?$/, ([, z, under, hr, p]) => {
    const x = ZONE_TEXT[z];
    return [`${x[0]}: ${[hr && `heart rate ${under ? 'below ' : ''}${hr}`, p && `${p} per km`].filter(Boolean).join(', ')}`, `${x[1]} : ${[hr && `fréquence cardiaque ${under ? 'sous ' : ''}${hr}`, p && `${p} par km`].filter(Boolean).join(', ')}`]; }],
  [/^Wedstrijd op ([\d-]+)$/, ([, d]) => [`Race on ${d}`, `Course le ${d}`]],
  [/^Hartslag onder (\d+)$/, ([, n]) => [`Heart rate below ${n}`, `Fréquence cardiaque sous ${n}`]],
  [/^Hartslag (\d+–\d+)$/, ([, n]) => [`Heart rate ${n}`, `Fréquence cardiaque ${n}`]],
  [/^Tempo ([\d:]+–[\d:]+) per km$/, ([, n]) => [`Pace ${n} per km`, `Allure ${n} par km`]],
  [/^([\d:]+) per herhaling$/, ([, n]) => [`${n} per repetition`, `${n} par répétition`]],
  // running, cycling and swimming in the programs
  [/^(Meteen )?([\d.,]+ (?:min|km|m)) (.+)$/, ([, now, d, w]) => { const x = ENDURO[w]; return x && [`${now ? 'Straight into ' : ''}${dot(d)} ${x[0]}`, `${now ? 'Enchaîne : ' : ''}${d} ${x[1]}`]; }],
  [/^(\d+ km), de laatste (\d+ km) op (?:marathontempo|(HM-tempo))$/, ([, a, b, h]) => [`${a}, last ${b} at ${h ? 'half-marathon' : 'marathon'} pace`, `${a}, les derniers ${b} à l’allure ${h ? 'semi-marathon' : 'marathon'}`]],
  [/^([\d.]+ m) (borstcrawl )?aan één stuk$/, ([, d, c]) => [`${d}${c ? ' front crawl' : ''} non-stop`, `${d}${c ? ' de crawl' : ''} sans arrêt`]],
  [/^([\d.]+ m) borstcrawl, zo weinig mogelijk stoppen$/, ([, d]) => [`${d} front crawl, stopping as little as possible`, `${d} de crawl, en t’arrêtant le moins possible`]],
  [/^(\d+× [\d.,:]+ (?:m|km|min|s)) ([^,+]+?)(?:(?:, | \+ )((?:[\d:]+ (?:s|min|m)) )?(joggen|wandelen|rust|rustig|rustig terug))?$/, ([, d, w, r = '', k]) => {
    const a = REPEAT[w], b = k ? BETWEEN[k] : null;
    return a && [`${dot(d)} ${a[0]}${b ? `, ${r}${b[0]}` : ''}`, `${d} ${a[1]}${b ? `, ${r}${b[1]}` : ''}`]; }],
  [/^((?:\d+× |Piramide )[\d.,-]+ (?:m|km)), (\d+ (?:s|min)) (joggen|wandelen|rust)$/, ([, d, r, k]) => [`${dot(d).replace('Piramide', 'Pyramid')}, ${r} ${BETWEEN[k][0]}`, `${d.replace('Piramide', 'Pyramide')}, ${r} ${BETWEEN[k][1]}`]],
  [/^(Piramide|Ladder): ([\d:-]+) min lopen, telkens ([\d:]+) min wandelen$/, ([, w, l, r]) => [`${w === 'Ladder' ? w : 'Pyramid'}: run ${l} min, walk ${r} min each time`, `${w === 'Ladder' ? 'Échelle' : 'Pyramide'} : ${l} min de course, ${r} min de marche entre chaque`]],
  [/^Intervallen (15-15): (\d+ min)$/, ([, a, b]) => [`Intervals ${a}: ${b}`, `Intervalles ${a} : ${b}`]],
  [/^Intervallen (\d+ min): ([\d,]+ \S+) (snel|hard), (\d+ \S+) (joggen|rustig)$/, ([, t, a, , b, k]) => [`Intervals ${t}: ${a} hard, ${b} ${BETWEEN[k][0]}`, `Intervalles ${t} : ${a} rapide, ${b} ${BETWEEN[k][1]}`]],
  [/^Intervallen (\d+ min) hard, (\d+ min) rustig: (\d+ min)$/, ([, a, b, t]) => [`Intervals ${a} hard, ${b} easy: ${t}`, `Intervalles ${a} rapide, ${b} tranquille : ${t}`]],
  [/^(\d+) min, laatste (\d+) min vlot$/, ([, a, b]) => [`${a} min, last ${b} min brisk`, `${a} min, les ${b} dernières min à bon rythme`]],
  [/^(\d+) rondes: ([\d,]+ k?m) lopen \+ (?:1 )?station$/, ([, n, d]) => [`${n} rounds: run ${dot(d)} + 1 station`, `${n} tours : ${d} de course + 1 atelier`]],
  [/^Full-body circuit, (\d+) rondes?$/, ([, n]) => [`Full-body circuit, ${n} ${round(n)[0]}`, `Circuit corps entier, ${n} ${round(n)[1]}`]],
  [/^(?:EMOM|AMRAP|Duurloop:|Herstelloop:|Interval:|Tempo-interval:|Run-walk:|LSD:|\d+ rondes(?: for time)?:|\d+ min rust tussen de rondes).*$/, ([l]) => [words(l, 0), words(l, 1)]],
  [/^Test: (.+)$/, ([, w], t) => [`Test: ${t(w)}`, `Test : ${t(w)}`]],
  [/^(.+): (top set|back-off|1RM-test)$/, ([, a, b], t) => [`${t(a)}: ${t(b)}`, `${t(a)} : ${t(b)}`]],
  [/^(Cooldown): (rustig ademen) (\d+ min)$/, ([, a, b, c], t) => [`${t(a)}: ${t(b)} ${c}`, `${t(a)} : ${t(b)} ${c}`]],
  // titles
  [/^(Hyrox: .+?) voor (\d+)$/, ([, h, n], t) => [`${t(h)} for ${n}`, `${t(h)} pour ${n}`]],
  [/^(Hyrox|Spinning|Swiss Jump|Boxing): (.+?)( \(duo\))?$/, ([, k, w, d = '']) => [`${k}: ${KIND_EN[w] ?? w}${d}`, `${k === 'Boxing' ? 'Boxe' : k} : ${KIND_FR[w] ?? w}${d}`]],
  [/^Personal training: (.+)$/, ([, g], t) => [`Personal training: ${goals(g)[0]}`, `Personal training : ${goals(g)[1]}`]],
  [/^Duotraining: (.+)$/, ([, g]) => [`Duo training: ${goals(g)[0]}`, `Entraînement en duo : ${goals(g)[1]}`]],
  [/^Groepstraining voor (\d+): (.+)$/, ([, n, g]) => [`Group training for ${n}: ${goals(g)[0]}`, `Cours collectif pour ${n} : ${goals(g)[1]}`]],
  [/^Blok (\d+)(?:: (.+))?$/, ([, n, r], t) => [`Block ${n}${r ? `: ${t(r)}` : ''}`, `Bloc ${n}${r ? ` : ${t(r)}` : ''}`]],
  [/^Opwarming (\d+) min$/, ([, n]) => [`Warm-up ${n} min`, `Échauffement ${n} min`]],
  [/^Rustig fietsen of wandelen (\d+) min$/, ([, n]) => [`Easy cycling or walking ${n} min`, `Vélo léger ou marche ${n} min`]],
  [/^Inlopen \+ dynamisch (\d+) min$/, ([, n]) => [`Easy run + dynamic warm-up ${n} min`, `Course légère + échauffement dynamique ${n} min`]],
  [/^Cooldown (\d+) min$/, ([, n]) => [`Cool-down ${n} min`, `Retour au calme ${n} min`]],
  // warnings
  [/^De kern duurt (\d+) min in plaats van (\d+) min$/, ([, a, b]) => [`The main part takes ${a} min instead of ${b} min`, `La partie principale dure ${a} min au lieu de ${b} min`]],
  [/^(Haal een ronde of oefening weg|Voeg een ronde of oefening toe), of pas de kern aan$/, ([, w]) => (w.startsWith('Haal') ? ['Remove a round or exercise, or change the main part', 'Retire un tour ou un exercice, ou adapte la partie principale'] : ['Add a round or exercise, or change the main part', 'Ajoute un tour ou un exercice, ou adapte la partie principale'])],
  [/^(.+): geen oefening in de kern gebruikt dit materiaal$/, ([, m], t) => [`${t(m)}: no exercise in the main part uses this material`, `${t(m)} : aucun exercice de la partie principale n’utilise ce matériel`]],
  [/^(.+): geen enkel Hyrox-station gebruikt dit materiaal$/, ([, m], t) => [`${t(m)}: no Hyrox station uses this material`, `${t(m)} : aucun atelier Hyrox n’utilise ce matériel`]],
  [/^(.+): je hebt er (\d+), voor deze vorm en groep zijn er minstens (\d+) nodig$/, ([, m, a, b], t) => [`${t(m)}: you have ${a}, this form and group need at least ${b}`, `${t(m)} : tu en as ${a}, il en faut au moins ${b} pour cette forme et ce groupe`]],
  [/^(.+): geen oefening past bij deze ruimte, dit niveau en deze blessures$/, ([, m], t) => [`${t(m)}: no exercise fits this space, this level and these injuries`, `${t(m)} : aucun exercice ne convient à cet espace, ce niveau et ces blessures`]],
  [/^(.+): geen plaats meer in de kern$/, ([, m], t) => [`${t(m)}: no room left in the main part`, `${t(m)} : plus de place dans la partie principale`]],
  [/^(.+) past niet bij de focus van je blokken$/, ([, m], t) => [`${t(m)} does not fit the focus of your blocks`, `${t(m)} ne correspond pas au focus de tes blocs`]],
  [/^(.+) zit niet in deze training$/, ([, m], t) => [`${t(m)} is not in this training`, `${t(m)} n’est pas dans cet entraînement`]],
  [/^Wel bij (?:focus (.+?))?(?: of )?(?:doel (.+))?$/, ([, f, g]) => {
    const fs = (f ?? '').split(', ').filter(Boolean).map((x) => FOCUS[x] ?? [x, x]), gs = (g ?? '').split(', ').filter(Boolean).map((x) => GOAL[x] ?? [x, x]);
    const say = (i: 0 | 1, a: string, b: string, or: string) => [fs.length ? `${a} ${fs.map((x) => x[i]).join(', ')}` : '', gs.length ? `${b} ${gs.map((x) => x[i]).join(', ')}` : ''].filter(Boolean).join(or);
    return [`It does with ${say(0, 'focus', 'goal', ' or ')}`, `Possible avec ${say(1, 'le focus', 'l’objectif', ' ou ')}`]; }],
  [/^Het past bij station (.+): kies een ander type of een langere kern, of zet er genoeg klaar$/, ([, l]) => [`It fits station ${l}: choose another type or a longer main part, or put out enough of it`, `Il convient à l’atelier ${l} : choisis un autre type ou une partie principale plus longue, ou prévois-en assez`]],
  [/^Deze sessie duurt ongeveer (\d+) min in plaats van (\d+) min: de tijd hangt af van je tempo$/, ([, a, b]) => [`This session takes about ${a} min instead of ${b} min: the time depends on your pace`, `Cette séance dure environ ${a} min au lieu de ${b} min : le temps dépend de ton rythme`]],
  [/^(\d+) loopband(?:en)? voor (\d+) lopers: wie geen loopband heeft, gebruikt een ander toestel of loopt ter plaatse, en jullie wisselen elke ronde$/, ([, a, b]) => [`${a} treadmill${a === '1' ? '' : 's'} for ${b} runners: whoever has no treadmill uses another machine or runs on the spot, and you swap every round`, `${a} tapis pour ${b} coureurs : celui qui n’en a pas utilise une autre machine ou court sur place, et vous changez à chaque tour`]],
  [/^Geen finisher voor (.+): er passen geen oefeningen bij je materiaal, ruimte en blessures$/, ([, w]) => { const f = FINISH[w] ?? [w, w]; return [`No finisher for ${f[0]}: no exercises fit your material, space and injuries`, `Pas de finisher pour ${f[1]} : aucun exercice ne convient à ton matériel, ton espace et tes blessures`]; }],
  [/^Finisher: (.+)$/, ([, w]) => { const f = FINISH[w] ?? [w, w]; return [`Finisher: ${f[0]}`, `Finisher : ${f[1]}`]; }],
  [/^Blok (\d+): maar (\d+) van de (\d+) oefeningen passen bij je materiaal, ruimte en blessures$/, ([, a, b, c]) => [`Block ${a}: only ${b} of the ${c} exercises fit your material, space and injuries`, `Bloc ${a} : seulement ${b} exercices sur ${c} conviennent à ton matériel, ton espace et tes blessures`]],
];
const WANT: Record<string, [string, string]> = {
  'sterker worden': ['getting stronger', 'devenir plus fort'], 'spieren opbouwen': ['building muscle', 'prise de muscle'], 'afvallen en fitter worden': ['losing weight and getting fitter', 'perte de poids et forme'], 'betere conditie': ['better conditioning', 'meilleure condition'],
  'buik, billen en benen': ['belly, glutes and legs', 'ventre, fessiers et jambes'], bovenlichaam: ['upper body', 'haut du corps'], 'sterke core': ['strong core', 'gainage solide'], 'rug en houding': ['back and posture', 'dos et posture'], 'explosief en snel': ['explosive and fast', 'explosif et rapide'], 'fit en in balans': ['fit and in balance', 'en forme et en équilibre'],
};
const ZONE_TEXT: Record<string, [string, string]> = { Herstel: ['Recovery', 'Récupération'], 'Lange trage duur (LSD)': ['Long slow distance (LSD)', 'Longue sortie lente (LSD)'], 'Extensieve duur': ['Extensive endurance', 'Endurance extensive'],
  'Intensieve duur': ['Intensive endurance', 'Endurance intensive'], 'Tempo-interval': ['Tempo interval', 'Intervalles au tempo'], Weerstand: ['Resistance', 'Résistance'] };
const PHASE_TEXT: Record<string, [string, string]> = { stabilisatie: ['stabilisation', 'stabilisation'], krachtuithouding: ['strength endurance', 'endurance de force'], spieropbouw: ['muscle growth', 'hypertrophie'], 'maximale kracht': ['maximal strength', 'force maximale'], 'explosieve kracht': ['power', 'puissance'] };
const RUN_GOAL: Record<string, [string, string]> = { 'Sneller worden': ['Get faster', 'Devenir plus rapide'], 'Sneller en hoger springen': ['Faster and higher', 'Plus vite et plus haut'], 'Hoger springen': ['Jump higher', 'Sauter plus haut'], 'Athletic build': ['Athletic build', 'Physique athlétique'], 'Betere conditie': ['Better fitness', 'Meilleure condition'], 'Terug opstarten': ['Getting back into it', 'Reprise en douceur'], 'Fit en sterk vanaf 55': ['Fit and strong from 55', 'En forme et fort dès 55 ans'], 'Billen en benen': ['Glutes and legs', 'Fessiers et jambes'], 'Bovenlichaam': ['Upper body', 'Haut du corps'], 'Sterke core': ['Strong core', 'Gainage solide'], 'Betere houding': ['Better posture', 'Meilleure posture'], 'Kracht voor lopers': ['Strength for runners', 'Renforcement pour coureurs'], 'Kracht voor fietsers': ['Strength for cyclists', 'Renforcement pour cyclistes'], 'Kracht voor ploegsport': ['Strength for team sports', 'Renforcement pour sports collectifs'], 'Kracht voor Hyrox': ['Strength for Hyrox', 'Renforcement pour Hyrox'], 'Fitter worden': ['Get fitter', 'Être en forme'], Afvallen: ['Lose weight', 'Perdre du poids'], Spieropbouw: ['Build muscle', 'Prendre du muscle'], 'Sterker worden': ['Get stronger', 'Gagner en force'], 'Explosiever worden': ['Become more explosive', 'Devenir plus explosif'], 'Halve marathon': ['Half marathon', 'Semi-marathon'], 'Uithouding opbouwen': ['Build endurance', 'Développer l’endurance'] };
const TRI_NAME: Record<string, [string, string]> = { Sprinttriatlon: ['Sprint triathlon', 'Triathlon sprint'], Kwarttriatlon: ['Quarter triathlon', 'Quart de triathlon'], 'Olympische triatlon': ['Olympic triathlon', 'Triathlon olympique'], 'Halve triatlon': ['Half triathlon', 'Half triathlon'], 'Hele triatlon': ['Full triathlon', 'Triathlon complet'] };
const RUN_KIND: Record<string, [string, string]> = { 'Lange duurloop (LSD)': ['Long slow run (LSD)', 'Longue sortie lente (LSD)'], 'Extensieve duurloop': ['Extensive endurance run', 'Endurance extensive'], 'Intensieve duurloop': ['Intensive endurance run', 'Endurance intensive'],
  Fartlek: ['Fartlek', 'Fartlek'], Heuvels: ['Hills', 'Côtes'] };
const ENDURO: Record<string, [string, string]> = {
  herstelloop: ['recovery run', 'de footing de récupération'], 'lange duurloop': ['long slow run', 'de longue sortie lente'], 'extensieve duurloop': ['extensive endurance run', 'd’endurance extensive'],
  'rustig lopen': ['easy run', 'de course tranquille'], 'heel rustig lopen': ['very easy run', 'de course très tranquille'], lopen: ['run', 'de course'], rustig: ['easy', 'tranquille'], 'rustig doorlopen': ['steady easy run', 'de course tranquille sans arrêt'],
  'op drempeltempo': ['at threshold pace', 'à l’allure seuil'], tempo: ['tempo', 'au tempo'], 'op wedstrijdtempo': ['at race pace', 'à l’allure de course'], 'op marathontempo': ['at marathon pace', 'à l’allure marathon'], 'lopen in zone 2': ['run in zone 2', 'de course en zone 2'],
  'op onverhard terrein': ['off-road', 'sur chemin'], 'rustige duurloop': ['easy long run', 'de footing tranquille'], tijdrit: ['time trial', 'contre-la-montre'], herstelrit: ['recovery ride', 'de vélo de récupération'],
  'op halvemarathontempo': ['at half-marathon pace', 'à l’allure semi-marathon'], wedstrijd: ['race', 'de course officielle'], 'wedstrijd of test': ['race or test', 'de course officielle ou de test'], 'lopen zonder stoppen': ['run without stopping', 'de course sans arrêt'],
  'fietsen op wedstrijdtempo': ['ride at race pace', 'de vélo à l’allure de course'],
  fietsen: ['ride', 'de vélo'], 'rustig fietsen': ['easy ride', 'de vélo tranquille'],
};
const REPEAT: Record<string, [string, string]> = {
  'intensieve duur': ['intensive endurance', 'd’endurance intensive'], 'sneller op gevoel': ['faster by feel', 'plus vite, au feeling'], bergop: ['uphill', 'en montée'], 'tempo-interval': ['tempo interval', 'au tempo'],
  lopen: ['run', 'de course'], 'op wedstrijdtempo': ['at race pace', 'à l’allure de course'], 'op marathontempo': ['at marathon pace', 'à l’allure marathon'], 'op HM-tempo': ['at half-marathon pace', 'à l’allure semi-marathon'], 'op 10 km-tempo': ['at 10 km pace', 'à l’allure 10 km'],
  'op 5 km-tempo': ['at 5 km pace', 'à l’allure 5 km'], 'op Hyrox-looptempo': ['at Hyrox running pace', 'à l’allure de course Hyrox'],
  borstcrawl: ['front crawl', 'crawl'], wisselslag: ['medley', '4 nages'], 'rug of schoolslag': ['backstroke or breaststroke', 'dos ou brasse'], 'snel heuvel op': ['fast uphill', 'rapide en côte'], snel: ['fast', 'rapide'], sprint: ['sprint', 'sprint'],
  'heuvel op': ['uphill', 'en côte'], drempeltempo: ['threshold pace', 'allure seuil'], 'op drempeltempo': ['at threshold pace', 'à l’allure seuil'], 'op vlot': ['brisk', 'à bon rythme'], tempo: ['tempo', 'tempo'], hard: ['hard', 'rapide'], versnellingen: ['accelerations', 'd’accélérations'],
  rustig: ['easy', 'tranquille'], stevig: ['steady, moderately hard', 'soutenu'], 'heel hard': ['very hard', 'très intense'],
};
const BETWEEN: Record<string, [string, string]> = { joggen: ['jog', 'de trot'], wandelen: ['walk', 'de marche'], rust: ['rest', 'de repos'], rustig: ['easy', 'tranquille'], 'rustig terug': ['easy back down', 'retour tranquille'] };
/** A line with a whole session in it ("EMOM 20 min: roeien 12 cal / 12 wall balls"): word by word, longest first. */
const WORDS: [string, string, string][] = [
  ['min rust tussen de rondes', 'min rest between rounds', 'min de repos entre les tours'], ['op wedstrijdtempo', 'at race pace', 'à l’allure de course'], ['scherp maar kort', 'sharp but short', 'vif mais court'], ['heel rustig', 'very easy', 'très tranquille'],
  ['iets sneller', 'slightly faster', 'un peu plus vite'], ['rondes', 'rounds', 'tours'], ['continu', 'continuous', 'en continu'], ['wandelen', 'walk', 'de marche'], ['joggen', 'jog', 'de trot'], ['lopen', 'run', 'de course'], ['roeien', 'rowing', 'rameur'],
  ['rustig', 'easy', 'tranquille'], ['vlot', 'brisk', 'à bon rythme'], ['licht', 'light', 'léger'], ['Duurloop', 'Endurance run', 'Footing d’endurance'], ['Herstelloop', 'Recovery run', 'Footing de récupération'],
  ['Tempo-interval', 'Tempo interval', 'Intervalles au tempo'], ['Interval', 'Interval', 'Intervalles'], ['Run-walk', 'Run-walk', 'Course-marche'], ['push-ups', 'push-ups', 'pompes'], ['deadlifts', 'deadlifts', 'soulevés de terre'], ['lunges', 'lunges', 'fentes'],
];
const words = (l: string, i: 0 | 1) => {
  let x = l;
  for (const w of WORDS) x = x.replace(new RegExp(`(?<![\\p{L}-])${w[0]}(?![\\p{L}-])`, 'giu'), w[i + 1]);
  return i === 0 ? dot(x) : x.replace(/: /g, ' : ').replace(/\s+:/g, ' :');
};
const dot = (s: string) => s.replace(/(\d),(\d)/g, '$1.$2');
const PATTERN: Record<string, [string, string]> = {
  'elke ronde langer': ['longer every round', 'plus long à chaque tour'], 'elke ronde korter': ['shorter every round', 'plus court à chaque tour'],
  'eerst langer, dan weer korter': ['longer first, then shorter again', 'd’abord plus long, puis plus court'],
};
const PACE: Record<string, [string, string]> = {
  'op Hyrox-tempo': ['at Hyrox pace', 'à l’allure Hyrox'], 'iets sneller dan Hyrox-tempo': ['slightly faster than Hyrox pace', 'un peu plus vite que l’allure Hyrox'],
  'op drempeltempo (zwaar maar vol te houden)': ['at threshold pace (hard but sustainable)', 'à l’allure seuil (dur mais tenable)'],
};
const KIND_FR: Record<string, string> = {
  'bag circuit': 'circuit au sac', 'pads with the coach': 'pattes avec le coach', 'partner pads': 'pattes en duo', 'shadowboxing & conditioning': 'shadow boxing et cardio',
  'engine emom': 'EMOM cardio', 'hyrox strength': 'force Hyrox', 'race simulation': 'simulation de course', 'run intervals': 'intervalles de course', 'station circuit': 'circuit d’ateliers', 'station complex': 'ateliers enchaînés',
  'climbing (strength)': 'montée (force)', endurance: 'endurance', 'intervals (hiit)': 'intervalles (HIIT)', mix: 'mix', pyramid: 'pyramide', cardio: 'cardio', 'cardio + strength': 'cardio + force', 'low impact': 'faible impact',
};
const FOCUS: Record<string, [string, string]> = {
  'Full body': ['Full body', 'Corps entier'], Bovenlichaam: ['Upper body', 'Haut du corps'], Onderlichaam: ['Lower body', 'Bas du corps'], Core: ['Core', 'Core'], Duwen: ['Push', 'Poussée'],
  Trekken: ['Pull', 'Tirage'], 'Benen en billen': ['Legs and glutes', 'Jambes et fessiers'], Armen: ['Arms', 'Bras'], 'Rug en houding': ['Back and posture', 'Dos et posture'], Achterkant: ['Posterior chain', 'Chaîne postérieure'],
};
const FINISH: Record<string, [string, string]> = {
  'buik en core': ['abs and core', 'abdos et core'], armen: ['arms', 'bras'], 'benen en billen': ['legs and glutes', 'jambes et fessiers'], conditie: ['conditioning', 'cardio'], explosiviteit: ['power', 'explosivité'], grip: ['grip', 'prise'],
};
const GOAL: Record<string, [string, string]> = {
  kracht: ['strength', 'force'], spieruithouding: ['muscular endurance', 'endurance musculaire'], conditie: ['cardio', 'cardio'], explosiviteit: ['power', 'explosivité'],
  snelheid: ['speed', 'vitesse'], mobiliteit: ['mobility', 'mobilité'], balans: ['balance', 'équilibre'], 'coördinatie': ['coordination', 'coordination'],
};
const goals = (g: string): [string, string] => {
  const p = g.split(' en ').map((x) => GOAL[x] ?? [x, x]);
  return [p.map((x) => x[0]).join(' and '), p.map((x) => x[1]).join(' et ')];
};
/** Texts of the stretching part are written in English: these turn the ones with a number into Dutch or French. */
const LABEL: Record<string, [string, string]> = {
  Hamstrings: ['Hamstrings', 'Ischio-jambiers'], Quadriceps: ['Quadriceps', 'Quadriceps'], Glutes: ['Bilspieren', 'Fessiers'], Calves: ['Kuiten', 'Mollets'], 'Back and lats': ['Rug en lats', 'Dos et grands dorsaux'], 'Lower back': ['Onderrug', 'Bas du dos'],
  Shoulders: ['Schouders', 'Épaules'], Chest: ['Borst', 'Pectoraux'], 'Inner thigh': ['Binnenkant dij', 'Intérieur de la cuisse'], 'Outer hip': ['Buitenkant heup', 'Extérieur de la hanche'], Abs: ['Buikspieren', 'Abdominaux'], Obliques: ['Schuine buikspieren', 'Obliques'],
  Biceps: ['Biceps', 'Biceps'], Triceps: ['Triceps', 'Triceps'], Neck: ['Nek', 'Nuque'], Forearms: ['Onderarmen', 'Avant-bras'], 'Upper back': ['Bovenrug', 'Haut du dos'], 'Hip flexors': ['Heupbuigers', 'Fléchisseurs de la hanche'],
  'Shoulders and upper back': ['Schouders en bovenrug', 'Épaules et haut du dos'], 'Hips and legs': ['Heupen en benen', 'Hanches et jambes'], 'Core and spine': ['Romp en wervelkolom', 'Tronc et colonne'], 'Whole body': ['Hele lichaam', 'Tout le corps'],
  'Heart and whole body': ['Hart en hele lichaam', 'Cœur et tout le corps'], 'Heart and breathing': ['Hart en ademhaling', 'Cœur et respiration'], 'Calm down': ['Tot rust komen', 'Retour au calme'],
  Raise: ['Hartslag omhoog', 'Montée en température'], 'Dynamic mobility': ['Dynamische mobiliteit', 'Mobilité dynamique'], Activation: ['Activatie', 'Activation'], 'Build-up': ['Opbouw', 'Montée en charge'], Game: ['Spel', 'Jeu'],
  Breathing: ['Ademhaling', 'Respiration'], 'Cool down': ['Cooldown', 'Retour au calme'], 'Static stretch': ['Statisch rekken', 'Étirement statique'],
};
const FROM_EN: [RegExp, (m: string[]) => [string, string]][] = [
  [/^([\d.]+) min, easy( to moderate)?$/, ([, n, m]) => [`${n} min, rustig${m ? ' tot matig' : ''}`, `${n} min, facile${m ? ' à modéré' : ''}`]],
  [/^(\d+) reps( per side)?, controlled$/, ([, n, k]) => [`${n} herhalingen${k ? ' per kant' : ''}, gecontroleerd`, `${n} répétitions${k ? ' par côté' : ''}, contrôlées`]],
  [/^(\d+) s, controlled and growing in range$/, ([, n]) => [`${n} s, gecontroleerd en steeds iets verder`, `${n} s, contrôlé, avec une amplitude croissante`]],
  [/^Hold (\d+) s per side, breathe out into it$/, ([, n]) => [`Hou ${n} s vast per kant, adem uit in de rek`, `Tiens ${n} s par côté, expire dans l’étirement`]],
  [/^Hold (\d+) × ([\d–]+) s per side$/, ([, n, r]) => [`Hou ${n} × ${r} s vast per kant`, `Tiens ${n} × ${r} s par côté`]],
  [/^Hold ([\d–]+) s, twice$/, ([, r]) => [`Hou ${r} s vast, twee keer`, `Tiens ${r} s, deux fois`]],
  [/^Hold (\d+) s, then ease out$/, ([, n]) => [`Hou ${n} s vast, laat dan rustig los`, `Tiens ${n} s, puis relâche doucement`]],
];
/** A label or dose of the stretching part ("Hips and legs", "3 reps, controlled") in Dutch or French. */
export function stretchText(s: string, lang: 'nl' | 'fr', ui: (s: string) => string | undefined = () => undefined): string {
  const i = lang === 'nl' ? 0 : 1, hit = LABEL[s]?.[i] ?? ui(s); if (hit) return hit;
  for (const [re, f] of FROM_EN) { const m = re.exec(s); if (m) return f(m as unknown as string[])[i]; }
  return s;
}
function rule(s: string, lang: L, t: (s: string) => string, find: (s: string) => string | undefined): string | undefined {
  const amount = /^((?:\d+ × )?\d+(?: s| m| cal)?|[\d-]{5,}(?: cal)?)( per kant)? ([A-ZÉ].+)$/.exec(s);   // "10 per kant Lunges"
  if (amount) return `${amount[1]}${amount[2] ? (lang === 'en' ? ' per side' : ' par côté') : ''} ${t(amount[3])}`;
  for (const [re, f] of RULES) { const m = re.exec(s); const x = m && f(m as unknown as string[], t); if (x) return upper(x[lang === 'en' ? 0 : 1], s); }
  // an exercise with an amount ("Plank 40 s"), or two to choose from ("Back squat of goblet squat"); only for exercises we know
  const q = /^(.+?) ((?:\d+× )?[\d,]+ (?:s|m|min|passen|stappen))( zwaar)?$/.exec(s), b = q && (find(q[1]) ?? rule(q[1], lang, t, find));
  if (q && b) return `${b} ${q[2].replace(/passen|stappen/, lang === 'en' ? 'steps' : 'pas')}${q[3] ? (lang === 'en' ? ' heavy' : ' lourd') : ''}`;
  const o = s.split(' of '), y = o.length === 2 ? o.map(find) : [];
  if (y[0] && y[1]) return `${y[0]} ${lang === 'en' ? 'or' : 'ou'} ${y[1].charAt(0).toLowerCase()}${y[1].slice(1)}`;
  return undefined;
}

/** The full steps of an exercise, sentence by sentence. Null when a sentence has no translation: then the steps stay as they are. */
export function translateSteps(steps: string[], d: Record<string, string>): string[] | null {
  const out: string[] = [];
  for (const step of steps) {
    const parts = sentences(step).map((x) => { const end = x.endsWith('.') ? '.' : '', t = d[end ? x.slice(0, -1) : x]; return t === undefined ? null : /[?!]$/.test(t) ? t : t + end; });
    if (parts.includes(null)) return null;
    out.push(parts.join(' '));
  }
  return out;
}

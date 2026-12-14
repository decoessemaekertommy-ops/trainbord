// One key per exercise, whatever a program calls it: "Back squat", "Squat", "Barbell back squat" and "Squats" are
// the same lift, so the weights of the last time carry over to a new program. Different lifts stay apart:
// front squat, goblet squat and dumbbell bench press each have their own key, because their weights differ.
// Only names that are clearly the same lift are joined; anything unsure keeps its own key.

const strip = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '');

/** The same cleaning as private.exercise_key in the database, plus accents, hyphens and plurals. */
export function cleanName(name: string): string {
  let s = strip(name.toLowerCase())
    .replace(/\(.*?\)|\{[ms]\}/g, ' ')
    .replace(/\b\d+\s*(×|x)\s*/g, ' ')
    .replace(/\b\d+([.,]\d+)?\s*(s|sec|min|m|km|cal|kcal)\b/g, ' ')
    .replace(/\b\d+([.,]\d+)?\b/g, ' ')
    .replace(/[-_/]/g, ' ')
    .replace(/\s+/g, ' ').trim();
  s = s.split(' of ')[0].trim();                                             // "Back squat of goblet squat": the first
  s = s.replace(/\b(met (de )?(stang|langhalter|barbell)|barbell|langhalter)\b/g, ' ').replace(/\s+/g, ' ').trim();
  return s.split(' ').map((w) => (w === 'ups' ? 'up' : w.length > 4 && w.endsWith('s') && !w.endsWith('ss') && !/^(dips|biceps|triceps|abs)$/.test(w) ? w.slice(0, -1) : w)).join(' ');
}

/** Names of the same lift, after cleanName. The first is the key. */
const SAME: string[][] = [
  ['back squat', 'squat', 'high bar squat', 'kniebuiging', 'squat met halter'],
  ['front squat', 'voorste squat'],
  ['bench press', 'bankdrukken', 'flat bench press', 'bench', 'bankdruk'],
  ['incline bench press', 'schuin bankdrukken', 'incline bankdrukken'],
  ['deadlift', 'conventional deadlift', 'conventionele deadlift'],
  ['romanian deadlift', 'roemeense deadlift', 'rdl'],
  ['overhead press', 'military press', 'ohp', 'strict press', 'shoulder press staand', 'schouderdrukken staand', 'standing overhead press'],
  ['barbell row', 'row', 'bent over row', 'roeien', 'voorovergebogen roeien', 'pendlay row'],
  ['pull up', 'pullup', 'optrekken', 'optrekker'],
  ['chin up', 'chinup'],
  ['hip thrust', 'heup thrust', 'hip thrusts'],
  ['dumbbell bench press', 'dumbbell press', 'db bench press', 'bankdrukken met dumbbell', 'bankdrukken met dumbbells', 'dumbbell bankdrukken'],
  ['dumbbell shoulder press', 'db shoulder press', 'schouderdrukken met dumbbell', 'schouderdrukken met dumbbells', 'zittende dumbbell press'],
  ['dumbbell row', 'db row', 'one arm dumbbell row', 'eenarmig roeien', 'roeien met dumbbell'],
  ['lat pulldown', 'lat pull down', 'latpulldown', 'lat trekken'],
  ['leg press', 'beenpers'],
  ['bulgarian split squat', 'bulgaarse split squat', 'rear foot elevated split squat'],
  ['goblet squat', 'goblet squat met kettlebell', 'goblet squat met dumbbell'],
  ['walking lunge', 'walking lunges', 'wandelende uitvalspas'],
  ['lunge', 'uitvalspas', 'reverse lunge', 'achterwaartse uitvalspas'],
  ['push up', 'pushup', 'opdrukken', 'opdrukker'],
  ['dip', 'dips', 'dips aan de brug'],
  ['biceps curl', 'bicep curl', 'dumbbell curl', 'curl met dumbbell', 'biceps curl met dumbbell'],
  ['kettlebell swing', 'swing', 'kb swing', 'russian swing'],
  ['leg curl', 'hamstring curl', 'lying leg curl'],
  ['leg extension', 'beenstrekker', 'leg extensions'],
  ['calf raise', 'kuitheffen', 'standing calf raise'],
];
const KEY = new Map<string, string>();
for (const g of SAME) for (const n of g) KEY.set(cleanName(n), cleanName(g[0]));

/** The key of an exercise name: names of the same lift share it. */
export function exerciseKey(name: string): string {
  const c = cleanName(name);
  return KEY.get(c) ?? c;
}

/** Same lift? By the library exercise when both are linked to one, otherwise by key. */
export function sameExercise(a: { name: string; id?: string | null }, b: { name: string; id?: string | null }): boolean {
  if (a.id && b.id && a.id === b.id) return true;
  return exerciseKey(a.name) === exerciseKey(b.name);
}

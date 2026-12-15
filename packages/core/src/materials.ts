// Generated from the legacy generator (index.html: MG, MAT, WCFG). Same keys, so trainer_profiles.mats
// and .weights mean the same thing in Settings and in the generator. Regenerate when the generator list changes.

export type MaterialGroup = { k: string; n: string };
/** k: key in trainer_profiles.mats; mach: a machine (default count 1); loc: a place, no count. */
export type Material = { k: string; n: string; g: string; mach?: 1; loc?: 1 };
/** How the weights of an item are written: a list of kg, plate pairs, bar weight or band levels. */
export type WeightConfig = { t: 'list' | 'plates' | 'bar' | 'levels'; l: string; d: string };

export const MATERIAL_GROUPS: MaterialGroup[] = [
 {
  "k": "basis",
  "n": "Klein materiaal"
 },
 {
  "k": "gew",
  "n": "Gewichten"
 },
 {
  "k": "ophang",
  "n": "Elastiek, ophanging & touwen"
 },
 {
  "k": "balans",
  "n": "Balans & herstel"
 },
 {
  "k": "cardio",
  "n": "Cardiotoestellen"
 },
 {
  "k": "fit",
  "n": "Fitnesszaal"
 },
 {
  "k": "gym",
  "n": "Gymzaal"
 },
 {
  "k": "buiten",
  "n": "Buiten / omgeving"
 }
];

export const MATERIALS: Material[] = [
 {
  "k": "matten",
  "n": "Matten",
  "g": "basis"
 },
 {
  "k": "kegels",
  "n": "Kegels / hoedjes",
  "g": "basis"
 },
 {
  "k": "hesjes",
  "n": "Hesjes / lintjes",
  "g": "basis"
 },
 {
  "k": "touw",
  "n": "Springtouwen",
  "g": "basis"
 },
 {
  "k": "ladder",
  "n": "Loopladders",
  "g": "basis"
 },
 {
  "k": "horden",
  "n": "Horden",
  "g": "basis"
 },
 {
  "k": "minih",
  "n": "Minihorden",
  "g": "basis"
 },
 {
  "k": "box",
  "n": "Plyoboxen / jump boxes",
  "mach": 1,
  "g": "basis"
 },
 {
  "k": "bank",
  "n": "Banken / steps",
  "g": "basis"
 },
 {
  "k": "bal",
  "n": "Sportballen",
  "g": "basis"
 },
 {
  "k": "reactie",
  "n": "Reactieballen",
  "g": "basis"
 },
 {
  "k": "blaze",
  "n": "BlazePods / reactielichten",
  "g": "basis"
 },
 {
  "k": "paral",
  "n": "Parallettes / push-up handles",
  "g": "basis"
 },
 {
  "k": "abw",
  "n": "Ab wheels",
  "g": "basis"
 },
 {
  "k": "slider",
  "n": "Sliders / glijschijven",
  "g": "basis"
 },
 {
  "k": "db",
  "n": "Dumbbells",
  "g": "gew"
 },
 {
  "k": "kb",
  "n": "Kettlebells",
  "g": "gew"
 },
 {
  "k": "mb",
  "n": "Medicijnballen",
  "g": "gew"
 },
 {
  "k": "slam",
  "n": "Slam balls",
  "g": "gew"
 },
 {
  "k": "wb",
  "n": "Wall balls",
  "g": "gew"
 },
 {
  "k": "zak",
  "n": "Sandbags",
  "g": "gew"
 },
 {
  "k": "lh",
  "n": "Langhalters",
  "g": "gew"
 },
 {
  "k": "ez",
  "n": "EZ-stangen",
  "g": "gew"
 },
 {
  "k": "plates",
  "n": "Halterschijven",
  "g": "gew"
 },
 {
  "k": "vest",
  "n": "Gewichtsvesten",
  "g": "gew"
 },
 {
  "k": "polsg",
  "n": "Pols- / enkelgewichtjes",
  "g": "gew"
 },
 {
  "k": "el",
  "n": "Weerstandsbanden met handvatten",
  "g": "ophang"
 },
 {
  "k": "loop",
  "n": "Powerbands / minibands (loops)",
  "g": "ophang"
 },
 {
  "k": "trx",
  "n": "TRX / suspension trainer",
  "mach": 1,
  "g": "ophang"
 },
 {
  "k": "rope",
  "n": "Battle ropes",
  "mach": 1,
  "g": "ophang"
 },
 {
  "k": "klim",
  "n": "Klimtouwen",
  "mach": 1,
  "g": "ophang"
 },
 {
  "k": "fitbal",
  "n": "Fitballen",
  "g": "balans"
 },
 {
  "k": "bosu",
  "n": "Bosu balls",
  "mach": 1,
  "g": "balans"
 },
 {
  "k": "balkus",
  "n": "Balanskussens / balansborden",
  "g": "balans"
 },
 {
  "k": "roller",
  "n": "Foamrollers",
  "g": "balans"
 },
 {
  "k": "pring",
  "n": "Pilatesringen",
  "g": "balans"
 },
 {
  "k": "roei",
  "n": "Roeitoestellen",
  "mach": 1,
  "g": "cardio"
 },
 {
  "k": "ski",
  "n": "SkiErgs",
  "mach": 1,
  "g": "cardio"
 },
 {
  "k": "fiets",
  "n": "Air bikes (Assault / Echo)",
  "mach": 1,
  "g": "cardio"
 },
 {
  "k": "spin",
  "n": "Spinningfietsen / hometrainers",
  "mach": 1,
  "g": "cardio"
 },
 {
  "k": "loopband",
  "n": "Loopbanden",
  "mach": 1,
  "g": "cardio"
 },
 {
  "k": "cross",
  "n": "Crosstrainers",
  "mach": 1,
  "g": "cardio"
 },
 {
  "k": "stepper",
  "n": "Steppers / trappenklimmers",
  "mach": 1,
  "g": "cardio"
 },
 {
  "k": "rack",
  "n": "Squat racks / power racks",
  "mach": 1,
  "g": "fit"
 },
 {
  "k": "hbank",
  "n": "Halterbanken (verstelbaar)",
  "mach": 1,
  "g": "fit"
 },
 {
  "k": "rekstok",
  "n": "Rekstok / dipstation",
  "mach": 1,
  "g": "fit"
 },
 {
  "k": "kabel",
  "n": "Kabelstation",
  "mach": 1,
  "g": "fit"
 },
 {
  "k": "slee",
  "n": "Sled / slee",
  "mach": 1,
  "g": "fit"
 },
 {
  "k": "smith",
  "n": "Smith machine",
  "mach": 1,
  "g": "fit"
 },
 {
  "k": "beenpers",
  "n": "Beenpers / hack squat",
  "mach": 1,
  "g": "fit"
 },
 {
  "k": "beenm",
  "n": "Leg curl / leg extension / ab- en adductor",
  "mach": 1,
  "g": "fit"
 },
 {
  "k": "rugm",
  "n": "Lat pulldown / roeimachine / assisted pull-up",
  "mach": 1,
  "g": "fit"
 },
 {
  "k": "bovm",
  "n": "Borst-, schouder- en armmachines",
  "mach": 1,
  "g": "fit"
 },
 {
  "k": "toestel",
  "n": "Andere krachttoestellen",
  "mach": 1,
  "g": "fit"
 },
 {
  "k": "ander",
  "n": "Overig (sledgehammer, autoband…)",
  "mach": 1,
  "g": "fit"
 },
 {
  "k": "wandrek",
  "n": "Wandrek",
  "mach": 1,
  "g": "gym"
 },
 {
  "k": "kast",
  "n": "Zweedse kast / springkast",
  "mach": 1,
  "g": "gym"
 },
 {
  "k": "bok",
  "n": "Bok of plint",
  "mach": 1,
  "g": "gym"
 },
 {
  "k": "valmat",
  "n": "Dikke valmat",
  "mach": 1,
  "g": "gym"
 },
 {
  "k": "ringen",
  "n": "Ringen aan het plafond",
  "mach": 1,
  "g": "gym"
 },
 {
  "k": "tramp",
  "n": "Minitrampolines",
  "mach": 1,
  "g": "gym"
 },
 {
  "k": "bokszak",
  "n": "Bokszakken",
  "mach": 1,
  "g": "fit"
 },
 {
  "k": "bokshand",
  "n": "Bokshandschoenen",
  "g": "basis"
 },
 {
  "k": "pads",
  "n": "Pads (focus mitts)",
  "g": "basis"
 },
 {
  "k": "trap",
  "n": "Trap",
  "loc": 1,
  "mach": 1,
  "g": "buiten"
 },
 {
  "k": "helling",
  "n": "Helling",
  "loc": 1,
  "mach": 1,
  "g": "buiten"
 },
 {
  "k": "pbank",
  "n": "Parkbanken",
  "mach": 1,
  "g": "buiten"
 },
 {
  "k": "piste",
  "n": "Atletiekpiste",
  "loc": 1,
  "mach": 1,
  "g": "buiten"
 }
];

export const WEIGHTS: Record<string, WeightConfig> = {
 "db": {
  "t": "list",
  "l": "Welke dumbbells heb je? (kg per dumbbell)",
  "d": "2-20 per 2"
 },
 "kb": {
  "t": "list",
  "l": "Welke kettlebells? (kg)",
  "d": "8, 12, 16, 20, 24"
 },
 "mb": {
  "t": "list",
  "l": "Welke medicijnballen? (kg)",
  "d": "3, 5, 7"
 },
 "slam": {
  "t": "list",
  "l": "Welke slam balls? (kg)",
  "d": "6, 10"
 },
 "wb": {
  "t": "list",
  "l": "Welke wall balls? (kg)",
  "d": "6, 9"
 },
 "zak": {
  "t": "list",
  "l": "Welke sandbags? (kg)",
  "d": "10, 20"
 },
 "vest": {
  "t": "list",
  "l": "Welke gewichtsvesten? (kg)",
  "d": "10"
 },
 "polsg": {
  "t": "list",
  "l": "Welke gewichtjes? (kg)",
  "d": "1, 2"
 },
 "plates": {
  "t": "plates",
  "l": "Welke schijven heb je? (gewicht × aantal paren)",
  "d": "1,25×1, 2,5×1, 5×1, 10×1, 15×1, 20×2"
 },
 "lh": {
  "t": "bar",
  "l": "Gewicht van de langhalterstang (kg)",
  "d": "20"
 },
 "ez": {
  "t": "bar",
  "l": "Gewicht van de EZ-stang (kg)",
  "d": "10"
 },
 "smith": {
  "t": "bar",
  "l": "Gewicht van de stang van de Smith machine (kg)",
  "d": "15"
 },
 "beenpers": {
  "t": "bar",
  "l": "Gewicht van de slede zonder schijven (kg)",
  "d": "0"
 },
 "slee": {
  "t": "bar",
  "l": "Gewicht van de sled zonder schijven (kg)",
  "d": "0"
 },
 "el": {
  "t": "levels",
  "l": "Welke weerstandsbanden heb je? (van licht naar zwaar)",
  "d": "licht, medium, zwaar, extra zwaar"
 },
 "loop": {
  "t": "levels",
  "l": "Welke minibands heb je? (van licht naar zwaar)",
  "d": "licht, medium, zwaar"
 },
 "kabel": {
  "t": "list",
  "l": "Gewichtsstapel kabelstation (van-tot per stap)",
  "d": "2,5-50 per 2,5"
 },
 "rugm": {
  "t": "list",
  "l": "Gewichtsstapel rugtoestellen (van-tot per stap)",
  "d": "5-100 per 5"
 },
 "beenm": {
  "t": "list",
  "l": "Gewichtsstapel beentoestellen (van-tot per stap)",
  "d": "5-100 per 5"
 },
 "bovm": {
  "t": "list",
  "l": "Gewichtsstapel borst-, schouder- en armtoestellen",
  "d": "5-80 per 5"
 },
 "toestel": {
  "t": "list",
  "l": "Gewichtsstapel andere toestellen",
  "d": "5-100 per 5"
 }
};

/** Count the generator assumes when an item is ticked without a count (same rule as the legacy profile form). */
export const defaultCount = (m: Material) => (m.mach ? 1 : 2);

/** Stored value for a ticked item: places count as 'unlimited' (999), everything else 1–99. */
export const storedCount = (m: Material, n: number) => (m.loc ? 999 : Math.max(1, Math.min(99, Math.round(n) || 1)));

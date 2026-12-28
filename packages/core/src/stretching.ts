// Stretching and mobility as a fixed part of every session: what each stretch is for (muscle), how long or how
// many, and when (warm-up, before the main part, after). The warm-up and cool-down in the generator fill these in,
// so a stretch shows like any other exercise: name, muscle, dose.
// Dynamic mobility belongs in the warm-up; holding stretches belongs after the training or on a rest day.

/** English labels for the muscle keys of the exercise data. */
export const MUSCLE_LABEL: Record<string, string> = {
  hamstrings: 'Hamstrings', quads: 'Quadriceps', glutes: 'Glutes', calves: 'Calves', back: 'Back and lats', lowerback: 'Lower back',
  shoulders: 'Shoulders', chest: 'Chest', adductors: 'Inner thigh', abductors: 'Outer hip', abs: 'Abs', obliques: 'Obliques',
  biceps: 'Biceps', triceps: 'Triceps', neck: 'Neck', forearms: 'Forearms', traps: 'Upper back', hipflexors: 'Hip flexors',
};

// Dutch and English names in the data → muscle key. First match wins, so the specific ones come first.
const BY_NAME: [RegExp, string][] = [
  [/heupbuiger|hip ?flexor|psoas|couch/i, 'hipflexors'],
  [/kuit|calf|calves|achilles|soleus/i, 'calves'],
  [/hamstring|achterkant (van het )?been/i, 'hamstrings'],
  [/quadriceps|quad|bovenbeen voorkant/i, 'quads'],
  [/lies|adductor|vlinder|butterfly/i, 'adductors'],
  [/bil|glute|piriformis|figuur 4|figure 4|pigeon|duif/i, 'glutes'],
  [/borst|chest|pec/i, 'chest'],
  [/triceps/i, 'triceps'],
  [/biceps/i, 'biceps'],
  [/onderrug|lower back|child|kindhouding|cat|kat/i, 'lowerback'],
  [/lat\b|lats|zijkant (van de )?romp|side bend|zijwaarts/i, 'back'],
  [/rug|back|thread the needle|twist|rotatie|rotation/i, 'back'],
  [/schouder|shoulder|arm(en)? (kruisen|zwaaien|cirkels)|wall slide/i, 'shoulders'],
  [/nek|neck/i, 'neck'],
  [/pols|wrist|onderarm|forearm/i, 'forearms'],
  [/buik|abs|cobra/i, 'abs'],
];

/** The muscle a stretch is for: from the data when it has one, otherwise from its name. Null when unclear. */
export function stretchMuscle(name: string, mu?: string[]): string | null {
  const key = mu?.[0] ?? BY_NAME.find(([re]) => re.test(name))?.[1];
  return key ? MUSCLE_LABEL[key] ?? null : null;
}

/** Holding a stretch: one side or both, how long. 45 s per stretch in the cool-down. */
export function holdDose(name: string, seconds: number): string {
  const sided = /per (been|kant|arm)|zijlig|eenzijdig|single|one.?(leg|arm)|lunge|uitval|figuur 4|figure 4|pigeon|duif|kuit|calf|quadriceps|hamstring|heupbuiger|hip flexor|triceps|schouder/i.test(name);
  return sided ? `Hold ${Math.max(15, Math.round(seconds / 2 / 5) * 5 - 5)} s per side, breathe out into it` : `Hold ${Math.max(20, seconds - 15)} s, then ease out`;
}

/** Warm-up phases in the exercise data: s raise the pulse, m dynamic mobility, a activation, p build-up to the main part. */
export const WARM_PHASE: Record<string, string> = { s: 'Raise', m: 'Dynamic mobility', a: 'Activation', p: 'Build-up' };
export const ZONE_LABEL: Record<string, string> = { u: 'Shoulders and upper back', l: 'Hips and legs', c: 'Core and spine' };

/** The dose of a warm-up move: its own reps when the cue has them ("10× voorwaarts"), otherwise the time. */
export function moveDose(cue: string, seconds: number): string {
  const reps = cue.match(/(\d+)\s*[×x](?![a-z])|\b(\d+)\s*(keer|herhalingen|reps|per kant|per been)/i);
  if (reps) return `${reps[1] ?? reps[2]} reps${/per (kant|been)/i.test(cue) ? ' per side' : ''}, controlled`;
  return `${seconds} s, controlled and growing in range`;
}

/**
 * Muscles that get extra attention in the cool-down, per training aim, on top of the muscles that worked.
 * HYROX: running plus sled, lunges and wall balls load calves, hip flexors, quads, glutes and the upper back.
 */
export const AIM_STRETCH: Record<string, string[]> = {
  hyrox: ['calves', 'quads', 'hamstrings', 'glutes', 'back', 'shoulders', 'adductors'],
  conditioning: ['calves', 'quads', 'hamstrings', 'glutes'],
  fitness: ['hamstrings', 'glutes', 'back', 'chest', 'shoulders', 'quads'],
  fatloss: ['quads', 'hamstrings', 'glutes', 'calves', 'chest'],
  performance: ['hamstrings', 'quads', 'calves', 'glutes', 'adductors'],
};

// ── stretching for program workouts ─────────────────────────────────────────────────────────────────────
// Program workouts are written by coaches as a list of exercises. Their stretching is worked out from those
// exercise names, every time the workout is shown, so nothing is added to the coach's program itself.

/** Muscles an exercise loads, from its name (Dutch and English). */
const LOADS: [RegExp, string[]][] = [
  [/hyrox|wall ?ball|sled|slee|burpee broad|sandbag lunge/i, ['quads', 'glutes', 'calves', 'hipflexors', 'shoulders']],
  [/ski ?erg|roei|row(er|ing)? ?(erg|machine)|concept/i, ['back', 'hamstrings', 'shoulders']],
  [/zwem|swim|crawl|schoolslag/i, ['back', 'shoulders', 'chest', 'triceps']],
  [/fiets|bike|cycl|spinning|inrijden|uitrijden/i, ['quads', 'hipflexors', 'hamstrings', 'lowerback']],
  [/run|loop|lopen|duurloop|interval|tempo|sprint|jog|km\b/i, ['calves', 'hamstrings', 'quads', 'hipflexors', 'glutes']],
  [/lunge|uitval|split squat|bulgarian/i, ['quads', 'glutes', 'hipflexors']],
  [/squat|leg press|beenpers|wall sit|step.?up|box jump|jump squat/i, ['quads', 'glutes', 'adductors']],
  [/deadlift|rdl|roemeen|romanian|good morning|swing|hip thrust|glute bridge|bridge|brug|hamstring|leg curl|nordic/i, ['hamstrings', 'glutes', 'lowerback']],
  [/calf|kuit/i, ['calves']],
  [/bench|bankdruk|push.?up|opdruk|chest|borst|fly|dips?\b/i, ['chest', 'shoulders', 'triceps']],
  [/overhead|shoulder press|schouderdruk|military|lateral raise|zijwaarts heffen|arnold|handstand/i, ['shoulders', 'triceps', 'traps']],
  [/pull.?up|chin.?up|optrek|lat ?pull|pulldown|row|roeien|face pull|rug/i, ['back', 'biceps', 'shoulders']],
  [/curl|biceps/i, ['biceps', 'forearms']],
  [/triceps|extension|skull/i, ['triceps']],
  [/plank|crunch|sit.?up|dead bug|hollow|pallof|core|buik|russian twist|leg raise/i, ['abs', 'obliques', 'lowerback']],
  [/farmer|carry|dragen/i, ['forearms', 'traps', 'glutes']],
];

/** Hand-picked stretches per muscle: Dutch name (as elsewhere in the app), cue, sided or not. */
const HOLDS: Record<string, [string, string, boolean][]> = {
  quads: [['Quadricepsstretch staand', 'Hiel naar de bil, knieën naast elkaar, heup licht naar voren', true]],
  hamstrings: [['Hamstringstretch met voet op verhoging', 'Been gestrekt, rug recht, vanuit de heup naar voren', true]],
  glutes: [['Figuur 4 liggend', 'Enkel op de andere knie, dat been naar je toe trekken', true]],
  calves: [['Kuitstretch tegen de muur', 'Achterste been gestrekt, hiel aan de grond; daarna met licht gebogen knie', true]],
  hipflexors: [['Heupbuigerstretch in halfknielend', 'Bil van het achterste been aanspannen, heup naar voren', true]],
  adductors: [['Vlinderstretch zittend', 'Voetzolen tegen elkaar, knieën zakken naar buiten', false]],
  lowerback: [["Child's pose", 'Billen naar de hielen, armen ver voor je, rustig ademen', false]],
  back: [['Lat-stretch tegen de muur', 'Handen op de muur, heup naar achter duwen, rug lang', true]],
  chest: [['Borst openen tegen de muur', 'Onderarm tegen de muur, lichaam wegdraaien', true]],
  shoulders: [['Schouderstretch met arm voor de borst', 'Arm horizontaal, met de andere arm naar je toe trekken', true]],
  triceps: [['Tricepsstretch boven het hoofd', 'Hand tussen de schouderbladen, elleboog zacht naar achter', true]],
  biceps: [['Bicepsstretch tegen de muur', 'Arm gestrekt achter je tegen de muur, lichaam wegdraaien', true]],
  traps: [['Nekstretch zijwaarts', 'Oor naar de schouder, andere schouder laag', true]],
  forearms: [['Onderarmstretch', 'Arm gestrekt, vingers zacht naar je toe trekken, dan naar beneden', true]],
  abs: [['Cobra', 'Op je buik, handen onder de schouders, borst rustig omhoog', false]],
  obliques: [['Liggende twist', 'Knieën naar één kant, schouders op de grond', true]],
};

/** How to do one of these stretches, by its name. */
export const holdCue = (name: string): string | undefined => Object.values(HOLDS).flat().find(([n]) => n.toLowerCase() === name.trim().toLowerCase())?.[1];

/** Dynamic moves before the workout, per body zone. */
const MOVES: Record<'l' | 'u' | 'c', [string, string][]> = {
  l: [['Beenzwaaien voor-achter', '10 per been, steun aan de muur'], ['Heupcirkels', '10 per richting'], ["World's greatest stretch", '5 per kant']],
  u: [['Armcirkels', '10 voorwaarts, 10 achterwaarts'], ['Thoracale rotatie op handen en knieën', '8 per kant'], ['Band pull-aparts of armen kruisen en openen', '15 keer']],
  c: [['Cat-cow', '10 trage herhalingen'], ['Dead bug', '8 per kant, onderrug tegen de grond']],
};
const ZONE_OF: Record<string, 'l' | 'u' | 'c'> = {
  quads: 'l', hamstrings: 'l', glutes: 'l', calves: 'l', hipflexors: 'l', adductors: 'l', lowerback: 'c', abs: 'c', obliques: 'c',
  back: 'u', chest: 'u', shoulders: 'u', triceps: 'u', biceps: 'u', traps: 'u', forearms: 'u',
};

/** A line that only says "cool down" or "stretch", without saying what. */
const GENERAL = /^(cool|uitlopen|uitwandelen|uitfietsen|uitzwemmen|uitrijden|stretchen?\b|rekken\b|opwarm|dynamische|warm)/i;
/** True when a workout names its own stretches (or is about stretching): then none are added. "Cooldown 5 min" does not count. */
export const hasOwnStretch = (names: string[], title = '') => /yoga|stretch|mobilit/i.test(title) || names.some((n) => !GENERAL.test(n.trim()) && /stretch|\brekken\b|mobility|mobiliteit/i.test(n));

export type ProgramStretch = { before: { name: string; cue: string; dose: string; muscle: string; phase: string }[]; after: { name: string; cue: string; dose: string; muscle: string; phase: string }[] };

/**
 * Mobility before and stretches after a program workout, from its exercise names. The most loaded muscles get a
 * stretch first; at most `max` stretches (about 6 minutes). Running and HYROX always include calves and hip flexors.
 */
export function programStretch(names: string[], title = '', max = 6): ProgramStretch {
  const count = new Map<string, number>();
  for (const n of [title, ...names]) {
    for (const [re, mus] of LOADS) if (re.test(n)) { mus.forEach((m, i) => count.set(m, (count.get(m) ?? 0) + (i === 0 ? 2 : 1))); break; }
  }
  if (!count.size) ['quads', 'hamstrings', 'glutes', 'back', 'chest', 'shoulders'].forEach((m, i) => count.set(m, 6 - i));   // unknown exercises: a whole-body set
  const ranked = [...count.entries()].sort((a, b) => b[1] - a[1]).map(([m]) => m).filter((m) => HOLDS[m]);
  const after = ranked.slice(0, max).map((m) => {
    const [name, cue, sided] = HOLDS[m][0];
    return { name, cue, muscle: MUSCLE_LABEL[m] ?? m, dose: sided ? 'Hold 2 × 20–30 s per side' : 'Hold 30–45 s, twice', phase: 'After the training' };
  });
  const zones = new Map<'l' | 'u' | 'c', number>();
  for (const [m, n] of count) { const z = ZONE_OF[m]; if (z) zones.set(z, (zones.get(z) ?? 0) + n); }
  const order = [...zones.entries()].sort((a, b) => b[1] - a[1]).map(([z]) => z);
  const before = order.slice(0, 2).flatMap((z, i) => MOVES[z].slice(0, i === 0 ? 2 : 1)).map(([name, dose]) => ({
    name, cue: 'Dynamic: move in and out of the stretch, growing in range. No long holds before training.', dose, phase: 'Before the training',
    muscle: ZONE_LABEL[order.find((z) => MOVES[z].some((x) => x[0] === name))!],
  }));
  return { before, after };
}

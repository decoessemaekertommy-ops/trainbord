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

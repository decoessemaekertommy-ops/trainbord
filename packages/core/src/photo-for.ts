// Which photo goes with a workout. The words in the title count first (also in English, for a coach's own titles), then the
// goal of the program, the kind and who you train with. Always a photo: a workout without a match gets the bar and kettlebell.
export type WorkoutPhoto = 'strength' | 'muscle' | 'all-programs' | 'team-floor' | 'running' | 'cycling' | 'swimming' | 'spinning' | 'boxing' | 'swiss-jump' | 'hyrox' | 'speed' | 'core'
  | 'flexibility' | 'fat-loss' | 'coach-talk' | 'personal' | 'duo-box' | 'group-circuit' | 'team-gym';
export type PhotoInput = { title: string; kind?: string | null; format?: string | null; goal?: string | null; purpose?: string | null };

const WORDS: [RegExp, WorkoutPhoto][] = [
  [/zwem|swim|borstcrawl|schoolslag|wisselslag|natation/i, 'swimming'],
  [/spinning|indoor cycling/i, 'spinning'], [/swiss ?jump|jumpless|trampoline/i, 'swiss-jump'], [/boks|box(ing|e)\b|kickboks/i, 'boxing'],
  [/^fiets|fietsen|wielren|herstelrit|duurrit|lange rit|\bride\b|cycling|v[ée]lo/i, 'cycling'],
  [/hyrox|station|compromised|simulatie|wall ?ball/i, 'hyrox'],
  [/loop\b|lopen|\brun|running|looptraining|marathon|heuvels|fartlek|course à pied/i, 'running'],
  [/stretch|mobili|flow|yoga|heupen en rug|benen en enkels|schouders en bovenrug|herstel|[ée]tirement/i, 'flexibility'],
  [/spron?g|sprint|snelheid|wendbaar|versnelling|voetenwerk|richtingsverandering|power|jump|speed|agility|plyo/i, 'speed'],
  [/^(core|rug [ab]\b|abs\b|buik)/i, 'core'],
  [/bovenlichaam|upper|\bpush|\bpull|bench|borst|\bpress\b|schouders|\barm(s|en)\b|haut du corps/i, 'muscle'],
  [/onderlichaam|lower|benen|\blegs?\b|billen|squat|deadlift|glutes|bas du corps/i, 'strength'],
  [/circuit|amrap|emom|tabata|bootcamp|conditie|interval|cardio|hiit/i, 'fat-loss'],
];
const BY_GOAL: Record<string, WorkoutPhoto> = { cycling: 'cycling', triathlon: 'cycling', swimming: 'swimming', running: 'running', hyrox: 'hyrox', boxing: 'boxing' };
const BY_FORMAT: Record<string, WorkoutPhoto> = { pt: 'personal', duo: 'duo-box', group: 'group-circuit', spinning: 'spinning', swissjump: 'swiss-jump', jumpless: 'swiss-jump', boxing: 'boxing' };
const BY_KIND: Record<string, WorkoutPhoto> = { run: 'running', mobility: 'flexibility', conditioning: 'fat-loss' };

export function photoFor(w: PhotoInput): WorkoutPhoto {
  if (w.purpose) return 'coach-talk';
  const f = w.format ?? '';
  if (f === 'spinning' || f === 'swissjump' || f === 'jumpless' || f === 'boxing') return BY_FORMAT[f];
  // "Intervallen 4× 4 min" says nothing about the sport: the program does, but only for the endurance part of it
  if (w.goal && BY_GOAL[w.goal] && w.kind !== 'strength' && w.kind !== 'mobility' && !WORDS.slice(0, 7).some(([re]) => re.test(w.title))) return w.kind === 'run' ? 'running' : BY_GOAL[w.goal];
  if (w.goal === 'posture') return 'coach-talk';
  const hit = WORDS.find(([re]) => re.test(w.title))?.[1];
  if (hit) return hit;
  if (BY_FORMAT[f]) return BY_FORMAT[f];
  // Full body A, B, C: not three times the same picture
  if (w.kind && BY_KIND[w.kind]) return BY_KIND[w.kind];
  return (['all-programs', 'team-floor', 'strength'] as const)[Math.max(0, 'ABC'.indexOf(/\b([ABC])$/.exec(w.title.trim())?.[1] ?? 'A'))];
}

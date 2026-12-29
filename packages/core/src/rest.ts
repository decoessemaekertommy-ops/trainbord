// Rest between trainings, as the course teaches it: the same muscles need about 48 hours before they are trained hard again,
// and two hard runs do not follow each other. Another part of the body, easy endurance and mobility can be the next day.
// Everything that puts a training on a day asks here: the generators, the days somebody chose, catching up, planning by hand.
export type Load = 'legs' | 'push' | 'pull' | 'hard';   // hard: hard or long endurance work, that is felt in the legs
export type Work = { title?: string | null; kind?: string | null; names?: string[] };

const ALL: Load[] = ['legs', 'push', 'pull'];
const LEGS = /onderlichaam|\blower\b|\blegs?\b|benen|billen|squat|deadlift|lower body|jambes|sprong/i, PUSH = /\bpush\b|borst|bench|\bpress\b|schouder|triceps|duwen/i, PULL = /\bpull\b|\brug\b|trekken|biceps/i, UPPER = /bovenlichaam|\bupper\b|\barmen\b|upper body/i;
const NONE = /^(core|houding|droogtraining|test:|mobil|stretch|flow|herstel|yoga)|techniek\b(?!.*kracht)/i, WHOLE = /full ?body|hele lichaam/i;
const HARD = /interval|\btempo|fartlek|heuvel|drempel|lange duurloop|lange rit|lange duur|\bLSD\b|wedstrijd|simulatie|\d ?km-test|sprint|topsnelheid|wendbaar|meteen lopen|zwemloop|coopertest/i, BEGIN = /run-walk|loop-wandel/i;
const CIRCUIT = /circuit|bootcamp|\bemom\b|tabata|\bamrap\b|kracht|stations?|kettlebell|compromised|engine|motor|wall ?ball|hyrox/i;
const NAME: [Load, RegExp][] = [['legs', /squat|lunge|deadlift|leg press|leg curl|leg extension|hip thrust|glute bridge|step-?up|swing|sled|box jump|uitval|beenpers|kuit|calf/i], ['push', /bench|push-?up|overhead press|shoulder press|\bpress\b(?!.*leg)|dips|pushdown|wall ball/i], ['pull', /\brow\b|pull-?up|pulldown|chin-?up|inverted|face pull|curl(?!.*leg)/i]];

/** What a training asks of the body, from its title and kind (and its exercises when the title says nothing). */
export function loadOf(w: Work): Load[] {
  const t = w.title ?? '', k = w.kind ?? '';
  if (k === 'mobility' || k === 'swim' || /zwem|swim/i.test(t)) return [];   // in the water the muscles recover fast enough for the next day
  if (k === 'run' || (k !== 'strength' && HARD.test(t) && !CIRCUIT.test(t))) return HARD.test(t) || BEGIN.test(t) ? ['hard'] : [];
  if (k === 'strength' || CIRCUIT.test(t)) {
    if (NONE.test(t)) return [];
    if (WHOLE.test(t)) return ALL;
    const out = new Set<Load>();
    if (UPPER.test(t)) { out.add('push'); out.add('pull'); }
    if (LEGS.test(t)) out.add('legs'); if (PUSH.test(t)) out.add('push'); if (PULL.test(t)) out.add('pull');
    if (!out.size && w.names?.length) for (const [l, r] of NAME) if (w.names.filter((n) => r.test(n)).length >= 2) out.add(l);
    return out.size ? ALL.filter((l) => out.has(l)) : k === 'strength' || w.names?.length ? ALL : k === 'hybrid' ? ['legs', 'hard'] : ALL;
  }
  return [];
}
/** What two trainings have in common; when that is not nothing, there should be a day between them. */
export const shared = (a: Load[], b: Load[]): Load[] => a.filter((x) => b.includes(x));
export const clash = (a: Load[], b: Load[]): boolean => shared(a, b).length > 0;

const DAY = 864e5, at = (d: string) => Date.parse(`${d}T12:00:00Z`), iso = (t: number) => new Date(t).toISOString().slice(0, 10);
export type Busy = { day: string; load: Load[]; title?: string };
const near = (list: Busy[], day: string) => list.filter((b) => Math.abs(at(b.day) - at(day)) <= DAY);

/** The trainings on the same day, or the day before or after, that ask the same of the body. */
export const tooClose = (list: Busy[], day: string, load: Load[]): Busy[] => near(list, day).filter((b) => clash(b.load, load));

/** The first day from `from` on without a training, and with enough rest before and after; null when there is none within `within` days. */
export function nextDay(list: Busy[], load: Load[], from: string, within = 14): string | null {
  const taken = new Set(list.map((b) => b.day));
  for (let i = 0; i < within; i++) { const d = iso(at(from) + i * DAY); if (!taken.has(d) && !tooClose(list, d, load).length) return d; }
  return null;
}
/** Days for several trainings, one after the other; null for the ones that find no place with enough rest. */
export function placeAll(list: Busy[], loads: Load[][], from: string, within = 14): (string | null)[] {
  const busy = [...list];
  return loads.map((load) => { const d = nextDay(busy, load, from, within); if (d) busy.push({ day: d, load }); return d; });
}
/** When the muscles of this training are ready for it again: two days, three after a very hard one. */
export const readyAgain = (day: string, load: Load[], rpe?: number | null): string => iso(at(day) + (load.length ? ((rpe ?? 0) >= 9 && load.some((l) => l !== 'hard') ? 3 : 2) : 1) * DAY);

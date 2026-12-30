// A ready-made program is written for everybody. Pull-ups and dips with the whole body weight are too hard for most women who are
// not advanced yet, and for beginners: they get the same movement with a weight they can choose.
export type Person = { sex: string | null; level: string | null };
const PULL = /^(pull-ups|chin-ups|pull-ups met gewicht|pull-ups of lat pulldown|pull-ups met gewicht of lat pulldown)$/i, DIP = /^dips$/i;

export const needsEasier = (p: Person | null) => !!p && (p.level === 'beginner' || p.sex === 'female' && p.level !== 'advanced');

export function forPerson<T extends { exercise_name: string; notes?: string | null; exercise_id?: string | null }>(items: T[], p: Person | null): T[] {
  if (!needsEasier(p)) return items;
  const has = new Set(items.map((i) => i.exercise_name.toLowerCase()));
  return items.map((i) => {
    const to = PULL.test(i.exercise_name) ? (has.has('lat pulldown') ? 'Pull-up met hulpband' : 'Lat pulldown') : DIP.test(i.exercise_name) ? 'Dips op een bank' : null;
    if (!to) return i;
    const out = { ...i, exercise_name: to, notes: [i.notes, 'Dit is een makkelijkere versie. Lukt de zwaardere al? Wissel de oefening.'].filter(Boolean).join(' ') };
    if ('exercise_id' in i) out.exercise_id = null;
    return out;
  });
}

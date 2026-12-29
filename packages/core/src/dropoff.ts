// Who is slowly dropping out? Compares the last two weeks with what this person normally did in the eight weeks before.
// Only facts (finished trainings) go in, and it says why. Somebody new, or somebody who never trained weekly, gives no signal.
export type DropOff = { kind: 'stopped' | 'less'; usual: number; recent: number; since: number };   // usual and recent: trainings per two weeks; since: days since the last one

const at = (day: string) => Date.parse(`${day}T12:00:00Z`) / 864e5;

/** `days`: one entry per finished training (yyyy-mm-dd), at least the last ten weeks. */
export function dropOff(days: string[], today: string): DropOff | null {
  const t = at(today), ago = days.map((d) => Math.round(t - at(d))).filter((n) => n >= 0 && n < 70).sort((a, b) => a - b);
  const recent = ago.filter((n) => n < 14).length, before = ago.filter((n) => n >= 14);
  if (before.length < 5) return null;
  const span = Math.max(4, Math.ceil((before[before.length - 1] - 13) / 7));   // the weeks they were training, at least four
  const usual = (before.length / span) * 2;
  if (usual < 1.5) return null;
  if (!recent) return { kind: 'stopped', usual: Math.round(usual), recent, since: ago[0] };
  if (usual >= 2.5 && recent <= usual * 0.5) return { kind: 'less', usual: Math.round(usual), recent, since: ago[0] };
  return null;
}

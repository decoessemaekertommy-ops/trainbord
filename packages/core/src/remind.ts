// When the phone reminds somebody of a training: once a day, at the hour they chose, or an hour before when they train early.
export type Coming = { day: string; at: string | null; title: string; minutes: number | null };   // day: 2027-01-04; at: the moment it is planned, if there is one

export function remindersFor(list: Coming[], hour: number, now: Date, max = 14): { at: Date; title: string; minutes: number | null; clock: string | null }[] {
  const seen = new Set<string>();
  return list.flatMap((c) => {
    if (seen.has(c.day)) return [];   // one a day is enough
    let at = new Date(`${c.day}T${String(hour).padStart(2, '0')}:00`); const start = c.at ? new Date(c.at) : null;
    if (start && start.getTime() - at.getTime() < 30 * 60e3) at = new Date(start.getTime() - 60 * 60e3);   // trains earlier than the reminder: an hour before
    if (at <= now) return [];
    seen.add(c.day);
    return [{ at, title: c.title, minutes: c.minutes, clock: start ? `${String(start.getHours()).padStart(2, '0')}:${String(start.getMinutes()).padStart(2, '0')}` : null }];
  }).slice(0, max);
}

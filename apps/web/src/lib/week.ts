import { mondayOf } from '@trainbord/core/progress';
import { isoDay } from '@/lib/data';

/** Weeks by their Monday, as "2026-12-28". */
export const thisWeek = () => mondayOf(isoDay(new Date()));
export const shiftWeek = (w: string, by: number) => mondayOf(isoDay(new Date(new Date(`${w}T12:00`).getTime() + by * 7 * 864e5)));
/** Sunday (from noon) and Monday are the days to look back; on Monday at the week that just ended. */
export function weekToReview(now = new Date()): string | null {
  const day = now.getDay(), w = mondayOf(isoDay(now));
  return day === 0 && now.getHours() >= 12 ? w : day === 1 ? shiftWeek(w, -1) : null;
}

import { dateLocale } from '@/lib/i18n';
import { isoDay } from '@/lib/data';

/** Months as "2026-12". */
export const thisMonth = () => isoDay(new Date()).slice(0, 7);
export function shiftMonth(m: string, by: number): string {
  const [y, n] = m.split('-').map(Number);
  return isoDay(new Date(y, n - 1 + by, 1)).slice(0, 7);
}
export const lastMonth = () => shiftMonth(thisMonth(), -1);
export const monthName = (m: string, year = false) => new Date(`${m}-01T12:00`).toLocaleDateString(dateLocale(), year ? { month: 'long', year: 'numeric' } : { month: 'long' });
/** From the first day to the first day of the next month, in local time. */
export const monthRange = (m: string): [Date, Date] => { const [y, n] = m.split('-').map(Number); return [new Date(y, n - 1, 1), new Date(y, n, 1)]; };

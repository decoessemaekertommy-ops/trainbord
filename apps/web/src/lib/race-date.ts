// A race on a date: how many weeks are left, and on which Monday a program for it starts.
import { mondayOfIso } from '@trainbord/core/schedule';
import { isoDay } from './data';
import { dateLocale } from './i18n';

export const long = (iso: string) => new Date(`${iso}T12:00`).toLocaleDateString(dateLocale(), { weekday: 'long', day: 'numeric', month: 'long' });
export const weekdayOf = (iso: string) => ((new Date(`${iso}T12:00`).getDay() + 6) % 7) + 1;
/** Full weeks from the coming Monday up to the week of the race (at most `most`), and the Monday to start on. */
export function toRace(race: string, most: number): { weeks: number; start: string } {
  const now = isoDay(new Date()), d = new Date(`${mondayOfIso(now)}T12:00`);
  if (weekdayOf(now) !== 1) d.setDate(d.getDate() + 7);
  const end = new Date(`${mondayOfIso(race)}T12:00`), n = Math.round((end.getTime() - d.getTime()) / 6048e5) + 1, weeks = Math.min(most, n);
  end.setDate(end.getDate() - (weeks - 1) * 7);
  return { weeks, start: isoDay(end) };
}

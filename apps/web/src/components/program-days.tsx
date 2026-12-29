'use client';
// The weekdays someone trains a program on: chips to choose, and what that means for the first week.
import { movedForRest, programDates, programStart, type Slot } from '@trainbord/core/schedule';
import { SESSION_TIMES, timeOption } from '@trainbord/core/session-time';
import { dateLocale, useT } from '@/lib/i18n';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function DayChips({ value, onChange, dark = false }: { value: number[]; onChange: (d: number[]) => void; dark?: boolean }) {
  const tx = useT();
  return (
    <div role="group" aria-label={tx('Training days')} className="grid max-w-md grid-cols-7 gap-1">
      {DAYS.map((d, i) => {
        const on = value.includes(i + 1);
        return (
          <button key={d} type="button" aria-pressed={on} onClick={() => onChange(on ? value.filter((x) => x !== i + 1) : [...value, i + 1].sort())}
            className={`min-h-11 min-w-0 rounded-md border text-sm font-semibold ${dark
              ? on ? 'border-ground bg-ground text-ink' : 'border-ground/30 text-ground hover:border-ground'
              : on ? 'border-ink bg-ink text-surface' : 'border-line bg-surface hover:border-ink'}`}>{tx(d)}</button>
        );
      })}
    </div>
  );
}

/** How long a strength workout may take: the app fits the workouts of the program to it. */
export function TimeChips({ value, onChange, dark = false }: { value: number | null; onChange: (m: number) => void; dark?: boolean }) {
  const tx = useT(), now = timeOption(value);
  return (
    <div role="group" aria-label={tx('Time per workout')} className="grid max-w-md grid-cols-4 gap-1">
      {SESSION_TIMES.map((m) => (
        <button key={m} type="button" aria-pressed={m === now} onClick={() => onChange(m)}
          className={`min-h-11 min-w-0 rounded-md border text-sm font-semibold ${dark
            ? m === now ? 'border-ground bg-ground text-ink' : 'border-ground/30 text-ground hover:border-ground'
            : m === now ? 'border-ink bg-ink text-surface' : 'border-line bg-surface hover:border-ink'}`}>{m} min</button>
      ))}
    </div>
  );
}

/** How many different days a week of the program needs (its busiest week). */
export function daysNeeded(slots: Slot[]): number {
  const w = new Map<number, Set<number | string>>();
  for (const s of slots) { if (!w.has(s.week)) w.set(s.week, new Set()); w.get(s.week)!.add(s.day ?? s.id); }
  return Math.max(0, ...[...w.values()].map((x) => x.size));
}

/** Which chosen day the program does not use, because the same muscles would come two days in a row. */
export function RestNote({ slots, days, className = 'mt-1 text-sm' }: { slots: Slot[]; days: number[]; className?: string }) {
  const tx = useT(), m = movedForRest(slots, days);
  if (!m) return null;
  const list = (l: number[]) => l.map((d) => tx(DAYS[d - 1])).join(', ');
  return <p className={className}>{tx('We train on {b} instead of {a}. Otherwise the same muscles come two days in a row, and they need about 48 hours of rest.', { a: list(m.from), b: list(m.to) })}</p>;
}

/** "First week: Mon 28 Dec, Wed 30 Dec, Sat 2 Jan", and a hint when too few days are chosen. */
export function FirstWeek({ start, slots, days, className = '' }: { start: string; slots: Slot[]; days: number[]; className?: string }) {
  const tx = useT();
  if (!slots.length) return null;
  const first = Math.min(...slots.map((s) => s.week)), wk = slots.filter((s) => s.week === first), n = daysNeeded(slots);
  const dates = [...new Set(programDates(programStart(start, wk, days), wk, days).values())].sort();
  const show = (d: string) => new Date(`${d}T12:00`).toLocaleDateString(dateLocale(), { weekday: 'short', day: 'numeric', month: 'short' });
  return (
    <div className={className} aria-live="polite">
      <p><span className="font-semibold">{tx('First week:')}</span> {dates.map(show).join(', ')}</p>
      <RestNote slots={slots} days={days} />
      {days.length > 0 && days.length < n && <p className="mt-1 text-sm">{tx('This program needs {n} days a week. You chose {m}, so we add the days that fit best.', { n, m: days.length })}</p>}
    </div>
  );
}

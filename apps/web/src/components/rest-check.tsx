'use client';
// Planning a workout by hand: says when the day before or after asks the same of the body, and offers the first better day.
import { type Busy, type Load, nextDay, tooClose } from '@trainbord/core/rest';
import { dateLocale, useT } from '@/lib/i18n';
import { exText } from '@/lib/i18n/exercises';

export function RestCheck({ day, load, busy, setDay }: { day: string; load: Load[]; busy: Busy[]; setDay: (d: string) => void }) {
  const tx = useT(), close = day ? tooClose(busy, day, load) : [], better = close.length ? nextDay(busy, load, day) : null;
  if (!close.length) return null;
  return (
    <div role="status" className="mt-2 rounded-md bg-ember-soft p-3 text-sm">
      <p>{tx('On the same day, or the day before or after, you do {a}. That asks the same of your body, so you would not be rested enough.', { a: [...new Set(close.map((c) => exText(c.title ?? '')))].join(', ') })}</p>
      {better && <button type="button" onClick={() => setDay(better)} className="mt-1 min-h-10 font-semibold underline underline-offset-4">{tx('Take {d}', { d: new Date(`${better}T12:00`).toLocaleDateString(dateLocale(), { weekday: 'long', day: 'numeric', month: 'long' }) })}</button>}
    </div>
  );
}

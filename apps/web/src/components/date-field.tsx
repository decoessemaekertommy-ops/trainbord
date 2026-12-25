'use client';
import { dateLocale, t, useT } from '@/lib/i18n';
// A date in one tap: the coming days (or, for things that already happened, the last days) as buttons, and the
// calendar field for any other date. Used wherever a session, class, program or talk gets a date.
import { useId } from 'react';
import { isoDay } from '@/lib/data';

const shift = (iso: string, n: number) => { const d = new Date(`${iso}T12:00`); d.setDate(d.getDate() + n); return isoDay(d); };
function chip(iso: string, today: string): string {
  if (iso === today) return t('Today');
  if (iso === shift(today, 1)) return t('Tomorrow');
  if (iso === shift(today, -1)) return t('Yesterday');
  return new Date(`${iso}T12:00`).toLocaleDateString(dateLocale(), { weekday: 'short', day: 'numeric' });
}

export function DateField({ value, onChange, label = 'Date', name, min, max, past = false, days = 7, dark = false, required = false }: {
  value: string; onChange: (iso: string) => void; label?: string; name?: string; min?: string; max?: string;
  past?: boolean; days?: number; dark?: boolean; required?: boolean;
}) {
  const tx = useT();
  const id = useId();
  const today = isoDay(new Date());
  const list = Array.from({ length: days }, (_, i) => shift(today, past ? -i : i)).filter((d) => (!min || d >= min) && (!max || d <= max));
  const listed = list.includes(value);
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1.5 text-sm">{tx(label)}</legend>
      <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:thin]">
        {list.map((d) => (
          <button key={d} type="button" aria-pressed={value === d} onClick={() => onChange(d)}
            className={`min-h-10 shrink-0 rounded-md border px-3 text-sm tabular-nums ${dark ? 'border-ground/30 hover:border-ground/60 aria-pressed:border-volt aria-pressed:bg-volt aria-pressed:text-volt-ink' : 'border-line bg-surface hover:border-muted aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface'}`}>
            {chip(d, today)}
          </button>
        ))}
      </div>
      <label htmlFor={id} className={`mt-1.5 flex items-center gap-2 text-sm ${dark ? 'text-ground/70' : 'text-muted'}`}>
        {listed ? tx('Other date') : tx('Date')}
        <input id={id} type="date" value={value} min={min} max={max} required={required} name={name}
          onChange={(e) => e.target.value && onChange(e.target.value)}
          className={`field min-h-10 w-auto ${dark ? 'border-ground/30 bg-transparent text-ground [color-scheme:dark]' : ''} ${listed ? 'opacity-70 focus:opacity-100' : ''}`} />
      </label>
    </fieldset>
  );
}

'use client';
// Short forms: a choice that is one line on a phone and buttons on a wide screen, and a line that sums up what usually stays the same.
import { type ReactNode, useId, useState } from 'react';
import { INJURIES } from '@/lib/generator';
import { useT } from '@/lib/i18n';
import { Pills } from './made-shell';

export function Pick<T extends string>({ label, list, value, onChange, note, empty }: { label: string; list: readonly (readonly [T, string])[]; value: T | ''; onChange: (v: T) => void; note?: string; empty?: string }) {
  const tx = useT();
  return (
    <>
      <label className="block sm:hidden"><span className="mb-1.5 block text-sm font-semibold">{tx(label)}</span>
        <select value={value} onChange={(e) => onChange(e.target.value as T)} className="field">{!value && <option value="" disabled>{tx(empty ?? 'Choose')}</option>}{list.map(([k, l]) => <option key={k} value={k}>{tx(l)}</option>)}</select>
        {note && <span className="mt-1.5 block text-sm text-muted">{tx(note)}</span>}</label>
      <div className="max-sm:hidden"><Pills label={label} list={list} value={value as T} onChange={onChange} note={note} /></div>
    </>
  );
}

/** What usually stays the same between two trainings, on one line. The fields stay alive while it is closed. */
export function Fold({ summary, force = false, children }: { summary: (string | false | null | undefined)[]; force?: boolean; children: ReactNode }) {
  const tx = useT(), id = useId(), [mine, setOpen] = useState(false), open = mine || force;
  return (
    <div className="rounded-md border border-line">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls={id} className="flex min-h-12 w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm">
        <span className="min-w-0"><span className="block font-semibold">{tx('Details')}</span><span className="block text-muted">{summary.filter(Boolean).join(' · ')}</span></span>
        <span className="shrink-0 underline underline-offset-4">{open ? tx('Close') : tx('Change')}</span>
      </button>
      <div id={id} hidden={!open} className="space-y-5 border-t border-line p-4">{children}</div>
    </div>
  );
}
/** The first few pieces of material, and how many more there are. */
export const shortList = (l: string[], none: string) => (l.length ? l.slice(0, 2).join(', ') + (l.length > 2 ? ` +${l.length - 2}` : '') : none);
export const spared = (injuries: string, tx: (s: string) => string) => { const l = INJURIES.filter(([k]) => injuries.includes(k)).map(([, n]) => tx(n)); return l.length ? l.join(', ') : tx('no injuries'); };

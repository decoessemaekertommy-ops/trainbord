'use client';
// On a phone a long part of a screen starts folded, as one line to tap; on a large screen it is simply there.
import { t as tr } from '@/lib/i18n';
import { useHash } from '@/lib/hash';
import { useEffect, useRef, useState } from 'react';

export function Fold({ id, label, sub, inside = [], open: ask, children }: { id?: string; label: string; sub?: string; inside?: string[];   // parts in here that links point at
  open?: () => Promise<boolean>; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [wide, setWide] = useState(false);
  const first = useRef(ask);
  useEffect(() => {
    const q = window.matchMedia('(min-width: 1024px)');
    const set = () => setWide(q.matches);
    set(); q.addEventListener('change', set);
    let live = true;
    first.current?.().then((x) => { if (live && x) setOpen(true); }).catch(() => { /* stays folded */ });
    return () => { live = false; q.removeEventListener('change', set); };
  }, []);
  // a link to this part ("/app#recovery") opens it
  useHash([...(id ? [id] : []), ...inside], (h) => { setOpen(true); setTimeout(() => document.getElementById(h)?.scrollIntoView(), 80); });
  // the content is only made when it shows: opening a conversation marks its messages as read
  if (open || wide) return <>{children}</>;
  return (
    <button id={id} onClick={() => setOpen(true)} aria-expanded={false} className="flex w-full items-center justify-between gap-4 rounded-lg border border-line bg-surface px-5 py-4 text-left hover:border-muted">
      <span className="min-w-0"><span className="block font-display text-[24px] leading-tight">{tr(label)}</span>{sub && <span className="block truncate text-sm text-muted">{sub}</span>}</span>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-muted" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
    </button>
  );
}

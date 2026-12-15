'use client';
// The three states every screen has besides its content: loading, empty and something went wrong. One look for all of
// them, so a coach or athlete recognises them anywhere. An empty screen says what to do next; an error says what
// happened and how to fix it, never just "error".
import Link from 'next/link';
import type { ReactNode } from 'react';
import { useT } from '@/lib/i18n';

/** A quiet line while data loads; `rows` draws grey placeholder rows for a list. */
export function Loading({ label = 'Loading…', rows = 0 }: { label?: string; rows?: number }) {
  const tx = useT();
  return (
    <div role="status" aria-live="polite" className="mt-4">
      <p className="text-muted">{tx(label)}</p>
      {rows > 0 && (
        <ul aria-hidden="true" className="mt-3 space-y-2">
          {Array.from({ length: rows }, (_, i) => <li key={i} className="h-14 animate-pulse rounded-lg bg-raised motion-reduce:animate-none" />)}
        </ul>
      )}
    </div>
  );
}

/** Nothing here yet: what it is, and the one action that fills it. */
export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: { href: string; label: string } | { onClick: () => void; label: string } }) {
  const tx = useT();
  return (
    <div className="mt-4 rounded-lg border border-dashed border-line p-6">
      <p className="font-semibold">{tx(title)}</p>
      {children && <div className="mt-1 max-w-[62ch] text-sm text-muted">{children}</div>}
      {action && ('href' in action
        ? <Link href={action.href} className="btn btn-primary mt-4">{tx(action.label)}</Link>
        : <button type="button" onClick={action.onClick} className="btn btn-primary mt-4">{tx(action.label)}</button>)}
    </div>
  );
}

/** Something went wrong: the message (already in plain words) and, when it helps, a way to try again. */
export function ErrorNote({ message, retry }: { message: string; retry?: () => void }) {
  const tx = useT();
  return (
    <div role="alert" className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-danger/40 bg-surface px-4 py-3">
      <p className="text-sm text-danger">{tx(message)}</p>
      {retry && <button type="button" onClick={retry} className="btn btn-quiet min-h-9 px-3 text-sm">{tx('Try again')}</button>}
    </div>
  );
}

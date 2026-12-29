'use client';
// A key figure: the number large, what it counts under it, and where to go for the detail.
import { Odometer } from '@/components/motion';
import Link from 'next/link';
import { useT } from '@/lib/i18n';

export function Stat({ label, value, sub, href }: { label: string; value: number | string | null; sub?: string; href?: string }) {
  const tx = useT();
  const body = (
    <>
      <span className="figure block text-[clamp(28px,3vw,36px)] leading-none">{value == null ? '–' : <Odometer>{value}</Odometer>}</span>
      <span className="mt-2 block text-sm font-semibold">{tx(label)}</span>
      {sub && <span className="block text-xs text-muted">{sub}</span>}
    </>
  );
  return href
    ? <Link href={href} className="glow block rounded-lg border border-line bg-surface p-4 transition-colors hover:border-muted">{body}</Link>
    : <div className="rounded-lg border border-line bg-surface p-4">{body}</div>;
}

/** Four key figures in a row (two on a phone). */
export function StatRow({ children, label }: { children: React.ReactNode; label: string }) {
  const tx = useT();
  return <section aria-label={tx(label)} className="stage mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">{children}</section>;
}

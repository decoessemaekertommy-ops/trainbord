'use client';
// Above every single workout: for whom it is and what you do. Both are links, so changing one keeps the other.
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ModeIcon, WHAT, WHO, type Who } from '@/components/modes';
import { useT } from '@/lib/i18n';

export const WHO_NAME: Record<Who, string> = { pt: 'Personal training', duo: 'Duo training', groep: 'Group training' };
const pill = 'inline-flex min-h-11 items-center rounded-full border border-line bg-surface px-4 text-sm hover:border-muted aria-[current=true]:border-ink aria-[current=true]:bg-ink aria-[current=true]:text-surface';

export function WhoWhat({ who, what }: { who: Who; what: string }) {
  const tx = useT(), router = useRouter(), client = useSearchParams().get('who');
  const to = (w: Who, x: string) => `/app/generator?m=${x === 'gym' ? w : `${x}&w=${w}`}${client ? `&who=${client}` : ''}`;
  return (
    <>
      <Link href="/app/generator" className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline">{tx('← Generator')}</Link>
      <div className="mt-3 flex items-center gap-3"><ModeIcon k={who} /><h1 className="text-[clamp(32px,4vw,44px)]">{tx(WHO_NAME[who])}</h1></div>
      <nav aria-label={tx('For whom')} className="mt-5 max-w-md"><ul className="grid grid-cols-3 gap-1 rounded-md border border-line bg-surface p-1">{WHO.map(([k, n]) => <li key={k}><Link href={to(k, what)} aria-current={k === who} className="flex min-h-11 items-center justify-center rounded text-sm font-semibold text-muted hover:text-ink aria-[current=true]:bg-ink aria-[current=true]:text-surface">{tx(n)}</Link></li>)}</ul></nav>
      <label className="mt-4 block sm:hidden"><span className="mb-1.5 block text-sm font-semibold">{tx('What')}</span><select value={what} onChange={(e) => router.push(to(who, e.target.value))} className="field">{WHAT.map(([k, n]) => <option key={k} value={k}>{tx(n)}</option>)}</select></label>
      <nav aria-label={tx('What')} className="mt-4 max-sm:hidden"><p className="mb-1.5 text-sm font-semibold">{tx('What')}</p><ul className="flex flex-wrap gap-1.5">{WHAT.map(([k, n]) => <li key={k}><Link href={to(who, k)} aria-current={k === what} className={pill}>{tx(n)}</Link></li>)}</ul></nav>
    </>
  );
}

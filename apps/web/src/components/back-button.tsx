'use client';
// The arrow at the top of every screen but the home screen.
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect } from 'react';
import { above, stepBack, track } from '@/lib/back';
import { useT } from '@/lib/i18n';

const Arrow = ({ size = 22 }: { size?: number }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>;

export function BackButton(p: { coach: boolean; place: 'bar' | 'side' }) { return <Suspense><Back {...p} /></Suspense>; }
function Back({ coach, place }: { coach: boolean; place: 'bar' | 'side' }) {
  const tx = useT(), router = useRouter(), path = usePathname(), search = useSearchParams().toString();
  useEffect(() => { track(`${path}${search ? `?${search}` : ''}`); }, [path, search]);
  if (path.replace(/\/$/, '') === '/app') return null;
  const go = () => { if (!stepBack()) router.push(above(path, search, coach)); };
  return place === 'bar'
    ? <button type="button" onClick={go} aria-label={tx('Back')} className="-ml-2 grid size-11 shrink-0 place-items-center rounded-full text-ink transition-colors hover:bg-raised"><Arrow /></button>
    : <button type="button" onClick={go} aria-label={tx('Back')} title={tx('Back')} className="mt-1 flex min-h-10 w-full items-center gap-3 rounded-md px-3 text-[15px] text-muted transition-colors hover:bg-raised hover:text-ink max-lg:justify-center"><Arrow size={18} /><span className="max-lg:hidden">{tx('Back')}</span></button>;
}

/** For the pages outside the app (privacy, news): back to where somebody was. */
export function PageBack() {
  const tx = useT(), router = useRouter();
  return <button type="button" onClick={() => { if (window.history.length > 1) window.history.back(); else router.push('/app'); }} aria-label={tx('Back')} className="-ml-2 grid size-11 shrink-0 place-items-center rounded-full hover:bg-raised"><Arrow /></button>;
}

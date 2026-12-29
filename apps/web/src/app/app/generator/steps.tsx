'use client';
// A program in steps: one subject on each screen, then the result with the answers above it. The step is in the address, so
// the back button of the phone goes one step back instead of leaving the generator.
import { useSearchParams } from 'next/navigation';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { useT } from '@/lib/i18n';

export type Step = { title: string; hint?: string; body: ReactNode; said: string };   // said: the answers on one line
export function useSteps(count: number, ready: boolean) {
  // after a reload the answers are gone, so a step only opens once the ones before it were answered
  const [reached, setReached] = useState(0);
  const q = useSearchParams(), s = q.get('s'), done = s === 'plan' && ready, at = Math.min(count - 1, reached, Math.max(1, Number(s) || 1) - 1);
  const go = (to: number | 'plan', change = false) => {
    setReached((r) => Math.max(r, to === 'plan' ? count : to));
    const n = new URLSearchParams(window.location.search); n.set('s', to === 'plan' ? 'plan' : String(to + 1)); if (change) n.set('change', '1'); else n.delete('change');
    window.history.pushState(null, '', `?${n}`); window.scrollTo({ top: 0 });
  };
  return { at, done, changing: q.get('change') === '1' && ready, go };
}

export function StepForm({ steps, at, changing, error, onNext, onBack, onLeave }: { steps: Step[]; at: number; changing: boolean; error: string; onNext: () => void; onBack: () => void; onLeave: () => void }) {
  const tx = useT(), head = useRef<HTMLHeadingElement>(null), first = useRef(true), s = steps[at], last = at === steps.length - 1;
  // a reader hears where they are; not on the first screen, where the page itself is new
  useEffect(() => { if (first.current) { first.current = false; return; } head.current?.focus({ preventScroll: true }); }, [at]);
  return (
    <form onSubmit={(e) => { e.preventDefault(); onNext(); }} aria-label={tx(s.title)} className="mt-6 max-w-[620px]">
      {!changing && <><p className="text-sm text-muted">{tx('Step {a} of {b}', { a: at + 1, b: steps.length })}</p>
        <div aria-hidden="true" className="mt-2 flex gap-1.5">{steps.map((x, i) => <span key={x.title} className={`h-1.5 flex-1 rounded-full ${i <= at ? 'bg-ink' : 'bg-line'}`} />)}</div></>}
      <div className="mt-5 rounded-lg border border-line bg-surface p-5 sm:p-6">
        <h2 ref={head} tabIndex={-1} className="text-[28px] leading-tight outline-none">{tx(s.title)}</h2>
        {s.hint && <p className="mt-1.5 text-muted">{tx(s.hint)}</p>}
        <div className="mt-6 space-y-6">{s.body}</div>
        {error && <p role="alert" className="mt-5 text-sm text-danger">{error}</p>}
      </div>
      <div className="mt-4 flex gap-3">
        {changing ? <button type="button" onClick={onLeave} className="btn btn-quiet">{tx('Cancel')}</button> : at > 0 && <button type="button" onClick={onBack} className="btn btn-quiet">{tx('Back')}</button>}
        <button className="btn btn-primary flex-1">{changing ? tx('Update the program') : last ? tx('Make the program') : tx('Next')}</button>
      </div>
    </form>
  );
}

/** The answers above the result; each one opens only its own step. */
export function Answers({ steps, onChange }: { steps: Step[]; onChange: (i: number) => void }) {
  const tx = useT();
  return (
    <section aria-label={tx('Your answers')} className="rounded-lg border border-line bg-surface">
      <ul className="divide-y divide-line">{steps.map((s, i) => (
        <li key={s.title}><button type="button" onClick={() => onChange(i)} className="flex min-h-14 w-full items-center justify-between gap-4 px-5 py-3 text-left hover:bg-raised">
          <span className="min-w-0"><span className="block text-sm text-muted">{tx(s.title)}</span><span className="block font-medium">{s.said}</span></span><span className="shrink-0 text-sm underline underline-offset-4">{tx('Change')}</span></button></li>
      ))}</ul>
    </section>
  );
}

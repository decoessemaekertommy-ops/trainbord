'use client';
// A program in steps: one subject on each screen, then the result with the answers above it. The step is in the address, so
// the back button of the phone goes one step back instead of leaving the generator.
import { TextMorph } from '@/components/motion';
import { useSearchParams } from 'next/navigation';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { useT } from '@/lib/i18n';

// The answers are kept for this visit, per generator: coming back from another screen (or a reload) brings back the program.
const keptKey = () => `tb-gen:${new URLSearchParams(window.location.search).get('m')}`;
export function keepAnswers(v: unknown) { try { sessionStorage.setItem(keptKey(), JSON.stringify(v)); } catch { /* private mode: from the start then */ } }
/** The answers of before, when the address says somebody was further than the first step; else null. */
export function keptAnswers<T>(): T | null {
  try { const q = new URLSearchParams(window.location.search); return q.get('s') ? (JSON.parse(sessionStorage.getItem(keptKey()) ?? 'null') as T | null) : null; } catch { return null; }
}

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
  return { at, done, changing: q.get('change') === '1' && ready, go, reach: () => setReached(count), wantsPlan: s === 'plan' };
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
        <div key={at} className="stage mt-6 space-y-6">{s.body}</div>
        {error && <p role="alert" className="mt-5 text-sm text-danger">{error}</p>}
      </div>
      <div className="mt-4 flex gap-3">
        {changing ? <button type="button" onClick={onLeave} className="btn btn-quiet">{tx('Cancel')}</button> : at > 0 && <button type="button" onClick={onBack} className="btn btn-quiet">{tx('Back')}</button>}
        <button className="btn btn-primary flex-1"><TextMorph>{changing ? tx('Update the program') : last ? tx('Make the program') : tx('Next')}</TextMorph></button>
      </div>
    </form>
  );
}

/** The answers above the result; each one opens only its own step. */
export function Answers({ steps, onChange }: { steps: Step[]; onChange: (i: number) => void }) {
  const tx = useT();
  return (
    <section aria-label={tx('Your answers')} className="glow rounded-lg border border-line bg-surface">
      <ul className="stage divide-y divide-line">{steps.map((s, i) => (
        <li key={s.title}><button type="button" onClick={() => onChange(i)} className="flex min-h-14 w-full items-center justify-between gap-4 px-5 py-3 text-left hover:bg-raised">
          <span className="min-w-0"><span className="block text-sm text-muted">{tx(s.title)}</span><span className="block font-medium">{s.said}</span></span><span className="shrink-0 text-sm underline underline-offset-4">{tx('Change')}</span></button></li>
      ))}</ul>
    </section>
  );
}

/** A step that also knows what is not right yet; null when it is fine. */
export type Ask = Step & { check: () => string | null };
/** An answer, and how to put it back. */
export type Held = readonly [unknown, () => void, (v: unknown) => void];
export const hold = <T,>(v: T, set: (v: T) => void): Held => [v, () => set(v), (x) => set(x as T)];
export type Flow = ReturnType<typeof useFlow>;

/** The questions one by one, then the program. `held` is everything that was answered: leaving a step without updating brings back what the program was made with. */
export function useFlow(asks: Ask[], held: readonly Held[]) {
  const [kept, setKept] = useState<readonly Held[] | null>(null), [fresh, setFresh] = useState(false), [error, setError] = useState(''), [jumped, setJumped] = useState(false);
  const { at, done, changing, go, reach, wantsPlan } = useSteps(asks.length, !!kept || fresh), [errorAt, setErrorAt] = useState(at);
  const same = (a: readonly Held[], b: readonly Held[]) => JSON.stringify(a.map((x) => x[0])) === JSON.stringify(b.map((x) => x[0]));
  if (fresh) { setFresh(false); setKept(held); } else if (done && kept && !same(kept, held)) kept.forEach(([, back]) => back());
  // the phone's own back button changes the step too: an error belongs to the step it was made on
  if (errorAt !== at) { setErrorAt(at); if (error && !jumped) setError(''); setJumped(false); }
  const [back, setBack] = useState<'look' | 'make' | 'no'>('look'), now = JSON.stringify(held.map((x) => x[0]));
  useEffect(() => {   // once: put back the answers of before
    const old = keptAnswers<unknown[]>();
    const t = setTimeout(() => {
      if (!old || old.length !== held.length) return setBack('no');
      held.forEach(([, , put], i) => put(old[i])); reach(); setBack(wantsPlan ? 'make' : 'no');
    }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the generator opens
  }, []);
  useEffect(() => { if (back === 'no') keepAnswers(JSON.parse(now)); }, [back, now]);
  return {
    /** The answers are back and the program still has to be made with them. */
    again: back === 'make', madeAgain: () => setBack('no'),
    asks, at, done, changing, error, setError,
    /** The program was just made with these answers: remember them and show it. */
    keep: () => { setFresh(true); setError(''); if (!done && !wantsPlan) go('plan'); },
    next: (make: () => void) => {
      const wrong = asks[at].check(); setError(wrong ?? ''); if (wrong) return;
      if (!changing && at < asks.length - 1) return go(at + 1);
      // everything has to fit together, also after changing one step
      const other = asks.findIndex((a) => a.check()); if (other >= 0) { setError(asks[other].check()!); setJumped(other !== at); return go(other, changing); }
      make();
    },
    back: () => { setError(''); go(at - 1); }, leave: () => { setError(''); go('plan'); }, open: (i: number) => { setError(''); go(i, true); },
  };
}

/** The form step by step; when there is a program, the answers next to it. */
export function Stepped({ flow, steps, make, under, children }: { flow: Flow; steps: Step[]; make: () => void; under?: ReactNode; children: ReactNode }) {
  const { again, madeAgain } = flow;
  useEffect(() => {
    if (!again) return;
    const t = setTimeout(() => { madeAgain(); make(); }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, with the answers that were just put back
  }, [again]);
  if (!flow.done) return <StepForm steps={steps} at={flow.at} changing={flow.changing} error={flow.error} onNext={() => flow.next(make)} onBack={flow.back} onLeave={flow.leave} />;
  return (
    <div className="mt-6 grid items-start gap-8 lg:grid-cols-[340px_minmax(0,1fr)]">
      <div className="lg:sticky lg:top-6"><Answers steps={steps} onChange={flow.open} />{under}</div>
      {children}
    </div>
  );
}

/** One line that sums up a step. */
export const sum = (...parts: (string | 0 | false | null | undefined)[]) => parts.filter(Boolean).join(' · ');
const DAY = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const dayNames = (days: number[], tx: (k: string) => string) => days.map((d) => tx(DAY[d - 1])).join(', ');

/** For whom: only a coach with clients sees it, on the first step. */
export function ForWhom({ clients, who, onPick, note }: { clients: { athlete: string; name: string }[]; who: string; onPick: (id: string) => void; note: string }) {
  const tx = useT();
  return (
    <label className="block"><span className="mb-1.5 block text-sm font-semibold">{tx('For whom')} <span className="font-normal text-muted">{tx('(optional)')}</span></span>
      <select value={who} onChange={(e) => onPick(e.target.value)} className="field"><option value="">{tx('Nobody in particular')}</option>{clients.map((c) => <option key={c.athlete} value={c.athlete}>{c.name}</option>)}</select>
      <span className="mt-1.5 block text-xs text-muted">{tx(note)}</span></label>
  );
}

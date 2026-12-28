'use client';
// Bella, the help bot (dumbbell, barbell, kettlebell). The button is on every page of the app; during a workout, where the rest
// timer sits at the bottom, it is in the bar at the top. The questions and answers are loaded the first time she is opened and
// the search runs on the device: nothing somebody types leaves it, except a question without an answer (see report()).
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Answer, BellaWho, Found } from '@trainbord/core/bella';
import { BellaFigure, type Mood } from '@/components/bella-figure';
import { XIcon } from '@/components/icons';
import { leaveDraft } from '@/components/thread';
import { useLang, useT } from '@/lib/i18n';
import { bellaNow } from '@trainbord/core/bella-level';
import { readCache, readLasting } from '@/lib/cache';
import { useRole } from '@/lib/role';
import { supabase } from '@/lib/supabase';

type Brain = typeof import('@trainbord/core/bella');
type Turn = { n: number; q: string; found: Found; helped?: boolean };
const OPEN = 'tb-bella-open';
/** Her face goes with the answer. With danger or grief there is no mascot: only the words. */
const MOOD = (t: Turn): Mood | null => (t.found.kind === 'answer' ? (t.helped || t.found.answer.id === 'thanks' ? 'happy' : t.found.answer.id === 'hello' ? 'hello' : t.helped === false ? 'unsure' : 'calm')
  : t.found.kind === 'maybe' ? 'think' : t.found.kind === 'none' ? 'unsure' : null);
export const askBella = () => window.dispatchEvent(new Event(OPEN));

export function BellaButton({ place }: { place: 'page' | 'bar' }) {
  const tx = useT(), path = usePathname();
  const inWorkout = path.startsWith('/app/workout');
  if (place === 'bar' && !inWorkout) return null;
  if (place === 'bar') return (
    <button type="button" onClick={askBella} aria-label={tx('Ask Bella')} className="flex size-11 items-center justify-center rounded-full"><BellaFigure head size={36} /></button>
  );
  return (
    <button type="button" onClick={askBella} aria-haspopup="dialog" data-theme="dark"
      className={`fixed right-4 z-30 flex h-14 items-center gap-2 rounded-full border border-gold/60 bg-[#111111] px-1.5 text-gold shadow-lg shadow-black/20 transition-colors hover:border-gold bottom-[calc(4.75rem+env(safe-area-inset-bottom))] md:bottom-6 md:right-6 md:pl-2 md:pr-5 print:hidden ${inWorkout ? 'max-md:hidden md:bottom-24' : ''}`}>
      <BellaFigure head size={44} /><span className="text-sm font-semibold max-md:sr-only">{tx('Ask Bella')}</span>
    </button>
  );
}

export function Bella() {
  const tx = useT(), lang = useLang(), role = useRole(), path = usePathname(), router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null), last = useRef<HTMLDivElement>(null), input = useRef<HTMLInputElement>(null);
  const [brain, setBrain] = useState<Brain | null>(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [who, setWho] = useState<BellaWho>('s');
  const [mine, setMine] = useState<{ level?: number; kg?: number }>({});   // an athlete sees their own Bella, a coach the mascot

  const load = useCallback(() => { setFailed(false); import('@trainbord/core/bella').then(setBrain).catch(() => setFailed(true)); }, []);
  useEffect(() => {
    const show = () => {
      setWho(role === 'coach' ? 'c' : readLasting<boolean>('coached') ? 'a' : 's');   // the menu keeps "coached" up to date
      const done = role === 'coach' ? null : readCache<{ id: string; day: string }[]>('badges');
      if (done) { const { level, kg } = bellaNow(done).now; setMine({ level, kg }); } else setMine({});
      if (!dialog.current?.open) dialog.current?.showModal();
      setOpen(true); load();
      // a keyboard that jumps up would cover the suggestions on a phone
      if (window.matchMedia('(pointer: fine)').matches) input.current?.focus();
    };
    window.addEventListener(OPEN, show);
    return () => window.removeEventListener(OPEN, show);
  }, [role, load]);
  const close = () => dialog.current?.close();
  useEffect(() => { last.current?.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }); }, [turns.length]);

  /** A question without an answer is kept without a name, so an answer can be written. Never one about pain or health. */
  function report(q: string, answer?: string) {
    const clean = brain?.cleanQuestion(q);
    if (clean) supabase.rpc('bella_missed', { p_question: clean, p_lang: lang, p_who: who, ...(answer ? { p_answer: answer } : {}) }).then(() => {}, () => { /* no signal: nothing is lost for the person */ });
  }
  function put(q: string, found: Found) { setTurns((t) => [...t, { n: t.length, q, found }].slice(-20)); }
  function send(f: FormData) {
    const q = String(f.get('q') ?? '').trim().slice(0, 200);
    if (!q || !brain) return;
    const found = brain.ask(q, lang, who);
    if (found.kind === 'none') report(q);
    put(q, found);
  }
  const pick = (a: Answer) => put(a[lang].q, { kind: 'answer', answer: a, also: [] });
  function helped(t: Turn, yes: boolean) {
    setTurns((x) => x.map((y) => (y.n === t.n ? { ...y, helped: yes } : y)));
    if (!yes && t.found.kind === 'answer') report(t.q, t.found.answer.id);
  }
  const toCoach = (q: string) => { leaveDraft(q); close(); router.push('/app/messages'); };

  const start = brain && open ? brain.suggestions(path, who) : [];
  const chips = (list: Answer[]) => (
    <ul className="mt-3 grid gap-2">
      {list.map((a) => <li key={a.id}><button type="button" onClick={() => pick(a)} className="min-h-11 w-full rounded-md border border-line bg-surface px-3 py-2 text-left text-[15px] transition-colors hover:border-ink">{a[lang].q}</button></li>)}
    </ul>
  );

  return (
    <dialog ref={dialog} onClose={() => setOpen(false)} aria-label="Bella" onClick={(e) => { if (e.target === dialog.current) close(); }}
      className="m-0 ml-auto mt-auto h-[88dvh] max-h-none w-full max-w-none overflow-hidden rounded-t-2xl border border-line bg-ground p-0 text-ink backdrop:bg-black/50 md:mb-6 md:mr-6 md:h-[min(680px,calc(100dvh-3rem))] md:w-[420px] md:rounded-2xl print:hidden">
      <div className="flex h-full flex-col">
        <header data-theme="dark" className="flex items-center gap-3 bg-[#111111] px-4 py-3 text-ink">
          <BellaFigure head size={44} />
          <div className="min-w-0 flex-1"><h2 className="text-[24px] leading-tight">Bella</h2><p className="text-sm text-muted">{tx('Help with the app and your training')}</p></div>
          <button type="button" onClick={close} aria-label={tx('Close')} className="grid size-11 shrink-0 place-items-center rounded-full text-muted hover:text-ink"><XIcon size={18} /></button>
        </header>

        <div className="flex-1 overflow-y-auto px-4 py-5" aria-live="polite">
          {failed ? (
            <div role="alert"><p>{tx('Bella could not be loaded. Check your connection and try again.')}</p><button type="button" onClick={load} className="btn btn-quiet mt-3">{tx('Try again')}</button></div>
          ) : !brain ? <p className="text-muted">{tx('Loading…')}</p> : (
            <>
              {!turns.length && <BellaFigure mood="hello" {...mine} size={132} className="mx-auto mb-4" />}
              <p className={turns.length ? '' : 'text-center'}>{who === 'c' ? tx('Hi! What would you like to know? Ask me how something works, for you or for your clients.') : tx('Hi! What would you like to know? Ask me how something works, or choose a question.')}</p>
              {!turns.length && chips(start)}
              {turns.map((t, i) => (
                <div key={t.n} ref={i === turns.length - 1 ? last : undefined} className="mt-6 scroll-mt-2">
                  <p className="ml-auto w-fit max-w-[85%] break-words rounded-lg bg-raised px-4 py-2.5">{t.q}</p>
                  <div className="mt-3 flex items-start gap-3">
                    {MOOD(t) && <BellaFigure mood={MOOD(t)!} level={mine.level} size={54} className="-ml-1" />}
                    <div className="min-w-0 flex-1">
                    {t.found.kind === 'answer' ? (
                      <>
                        {t.q !== t.found.answer[lang].q && <p className="font-semibold">{t.found.answer[lang].q}</p>}
                        {t.found.answer[lang].a.map((p) => <p key={p} className="mt-2 first:mt-0">{p}</p>)}
                        {t.found.answer.href && <Link href={t.found.answer.href} onClick={close} className="btn btn-primary mt-3 min-h-11">{tx('Open {p}', { p: tx(t.found.answer.page!) })}</Link>}
                        {!['hello', 'thanks'].includes(t.found.answer.id) && (t.helped === undefined ? (
                          <p className="mt-3 flex flex-wrap items-center gap-x-4 text-sm text-muted">{tx('Did this help?')}
                            <button type="button" onClick={() => helped(t, true)} className="min-h-9 underline underline-offset-4 hover:text-ink">{tx('Yes')}</button>
                            <button type="button" onClick={() => helped(t, false)} className="min-h-9 underline underline-offset-4 hover:text-ink">{tx('No')}</button></p>
                        ) : <p role="status" className="mt-3 text-sm text-muted">{t.helped ? tx('Good to hear.') : who === 'a' ? tx('Pity. Try it in other words, or ask your coach.') : tx('Pity. Try it in other words.')}</p>)}
                        {t.helped === false && who === 'a' && <button type="button" onClick={() => toCoach(t.q)} className="btn btn-quiet mt-2 min-h-11">{tx('Ask my coach')}</button>}
                        {t.found.also.length > 0 && t.helped !== true && <div className="mt-4"><p className="text-sm text-muted">{tx('Or did you mean:')}</p>{chips(t.found.also)}</div>}
                      </>
                    ) : t.found.kind === 'maybe' ? (
                      <><p>{tx('I am not sure what you mean. Is it one of these?')}</p>{chips(t.found.options)}
                        <button type="button" onClick={() => { report(t.q); setTurns((x) => x.map((y) => (y.n === t.n ? { ...y, found: { kind: 'none' } } : y))); }} className="mt-3 min-h-11 text-sm underline underline-offset-4">{tx('None of these')}</button></>
                    ) : t.found.kind === 'urgent' ? (
                      <div role="alert" className="rounded-lg border border-danger/50 p-4">
                        <p className="font-semibold">{tx('Stop training right away. With chest pain, trouble breathing or after fainting, call 112 now.')}</p>
                        <p className="mt-2">{tx('Do not stay alone and do not drive yourself. Do not start training again until a doctor says you can.')}</p>
                        <a href="tel:112" className="btn btn-primary mt-3 min-h-11">{tx('Call 112')}</a>
                      </div>
                    ) : t.found.kind === 'talk' ? (
                      <div role="alert" className="rounded-lg border border-line bg-surface p-4">
                        <p>{tx('That sounds hard, and I am only a help bot. Please talk to somebody today: someone you trust, or your doctor.')}</p>
                        <p className="mt-2">{tx('In Belgium you can call the Zelfmoordlijn on 1813 (Dutch) or 0800 32 123 (French), day and night. In danger right now? Call 112.')}</p>
                      </div>
                    ) : (
                      <>
                        <p>{who === 'a' ? tx('I do not know the answer to that. Try it in other words, or ask your coach.') : tx('I do not know the answer to that. Try it in other words, or choose a question.')}</p>
                        {who === 'a' && <button type="button" onClick={() => toCoach(t.q)} className="btn btn-primary mt-3 min-h-11">{tx('Ask my coach')}</button>}
                        {chips(start.slice(0, 3))}
                      </>
                    )}
                    </div>
                  </div>
                </div>
              ))}
            </>
          )}
        </div>

        <form action={send} className="border-t border-line bg-surface px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
          <div className="flex gap-2">
            <input ref={input} name="q" required maxLength={200} autoComplete="off" enterKeyHint="send" aria-label={tx('Your question for Bella')} placeholder={tx('Type your question')} className="field min-w-0 flex-1" />
            <button type="submit" disabled={!brain} className="btn btn-primary shrink-0">{tx('Ask')}</button>
          </div>
          <p className="mt-2 text-xs text-muted">{tx('Bella uses fixed answers, no AI. A question she cannot answer is kept without your name for 90 days, to improve her.')}</p>
        </form>
      </div>
    </dialog>
  );
}

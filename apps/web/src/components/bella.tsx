'use client';
// Bella, the help bot (dumbbell, barbell, kettlebell). The button is on every page of the app; during a workout, where the rest
// timer sits at the bottom, it is in the bar at the top. The questions and answers are loaded the first time she is opened and
// the search runs on the device: nothing somebody types leaves it, except a question without an answer (see report()).
import { useGenie } from '@/components/motion';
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
import { calm, gulp } from '@/lib/motion';
import { supabase } from '@/lib/supabase';

type Brain = typeof import('@trainbord/core/bella');
type Turn = { n: number; q: string; found: Found; helped?: boolean };
const OPEN = 'tb-bella-open';
/** Her face goes with the answer. With danger or grief there is no mascot: only the words. */
const MOOD = (t: Turn): Mood | null => (t.found.kind === 'answer' ? (t.helped || t.found.answer.id === 'thanks' ? 'happy' : t.found.answer.id === 'hello' ? 'hello' : t.helped === false ? 'unsure' : 'calm')
  : t.found.kind === 'maybe' ? 'think' : t.found.kind === 'none' ? 'unsure' : null);
export const askBella = () => window.dispatchEvent(new Event(OPEN));

const SPOT = 'tb-bella-spot';
/** Drag Bella to another spot; this device remembers it. Kept as a share of the free room, so it fits every screen; never under the
 *  bar at the top or the menu at the bottom. A tap (moved less than 6 px) opens her as always. */
function useDrag(skin: React.RefObject<HTMLSpanElement | null>) {
  const [spot, setSpot] = useState<{ x: number; y: number } | null>(() => { try { const s = JSON.parse(localStorage.getItem(SPOT) ?? 'null'); return s && s.x >= 0 && s.x <= 1 && s.y >= 0 && s.y <= 1 ? s : null; } catch { return null; } });
  const before = useRef({ x: 0, y: 0 }), rest = useRef(0);
  const g = useRef<{ dx: number; dy: number; x: number; y: number; far: boolean; w: number; h: number } | null>(null), was = useRef(false);
  const at = (x: number, y: number, w: number, h: number) => {
    const phone = window.innerWidth < 768, top = phone ? 68 : 12, bottom = phone ? 76 : 12;
    const roomX = Math.max(1, window.innerWidth - w - 16), roomY = Math.max(1, window.innerHeight - h - top - bottom);
    return { x: Math.min(1, Math.max(0, (x - 8) / roomX)), y: Math.min(1, Math.max(0, (y - top) / roomY)) };
  };
  return {
    moved: () => { const m = was.current; was.current = false; return m; },
    style: spot ? { right: 'auto', bottom: 'auto', left: `${spot.x * 100}vw`, top: `calc(var(--bella-top) + (100dvh - var(--bella-top) - var(--bella-bottom)) * ${spot.y})`, transform: `translate(calc(${-spot.x * 100}% + ${8 - spot.x * 16}px), ${-spot.y * 100}%)` } : undefined,
    on: {
      onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
        if (e.button !== 0) return;
        const r = e.currentTarget.getBoundingClientRect();
        g.current = { dx: e.clientX - r.left, dy: e.clientY - r.top, x: e.clientX, y: e.clientY, far: false, w: r.width, h: r.height }; was.current = false; before.current = { x: e.clientX, y: e.clientY };
        e.currentTarget.setPointerCapture(e.pointerId);
      },
      onPointerMove: (e: React.PointerEvent<HTMLButtonElement>) => {
        const d = g.current;
        if (!d || (!d.far && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6)) return;
        d.far = true; was.current = true;
        // she stretches in the direction she is pulled, and settles when you hold still
        const vx = Math.abs(e.clientX - before.current.x), vy = Math.abs(e.clientY - before.current.y), k = calm() ? 0 : Math.min(0.2, Math.hypot(vx, vy) / 90);
        before.current = { x: e.clientX, y: e.clientY }; window.clearTimeout(rest.current);
        if (skin.current) { skin.current.style.setProperty('scale', vx > vy ? `${1 + k} ${1 - k * 0.8}` : `${1 - k * 0.8} ${1 + k}`); rest.current = window.setTimeout(() => { skin.current?.style.removeProperty('scale'); }, 90); }
        setSpot(at(e.clientX - d.dx, e.clientY - d.dy, d.w, d.h));
      },
      onPointerUp: () => { if (g.current?.far) { window.clearTimeout(rest.current); skin.current?.style.removeProperty('scale'); gulp(skin.current); } if (g.current?.far && spot) try { localStorage.setItem(SPOT, JSON.stringify(spot)); } catch { /* this visit only */ } g.current = null; },
      onPointerCancel: () => { g.current = null; },
    },
  };
}

export function BellaButton({ place }: { place: 'page' | 'bar' }) {
  const tx = useT(), path = usePathname();
  const inWorkout = path.startsWith('/app/workout');
  const skin = useRef<HTMLSpanElement>(null), drag = useDrag(skin);
  if (place === 'bar' && !inWorkout) return null;
  if (place === 'bar') return (
    <button type="button" data-bella onClick={askBella} aria-label={tx('Ask Bella')} className="squish flex size-11 items-center justify-center rounded-full"><BellaFigure head size={36} /></button>
  );
  return (
    <button type="button" data-bella {...drag.on} onClick={() => { if (!drag.moved()) askBella(); }} style={drag.style} aria-haspopup="dialog" aria-label={tx('Ask Bella')}
      className={`[--bella-top:68px] [--bella-bottom:calc(76px+env(safe-area-inset-bottom))] md:[--bella-top:12px] md:[--bella-bottom:12px] fixed right-4 z-30 flex touch-none select-none [-webkit-touch-callout:none] active:cursor-grabbing rounded-lg drop-shadow-[0_3px_5px_rgb(0_0_0/0.28)] transition-transform hover:scale-105 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] md:bottom-6 md:right-6 print:hidden ${inWorkout ? 'max-md:hidden md:bottom-24' : ''}`}>
      <span ref={skin} className="squish block"><BellaFigure head size={64} /></span>
    </button>
  );
}

export function Bella() {
  const tx = useT(), lang = useLang(), role = useRole(), path = usePathname(), router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null), last = useRef<HTMLDivElement>(null), input = useRef<HTMLInputElement>(null);
  const { open: pour, close, onCancel } = useGenie(dialog, '[data-bella]');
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
      pour();
      setOpen(true); load();
      // a keyboard that jumps up would cover the suggestions on a phone
      if (window.matchMedia('(pointer: fine)').matches) input.current?.focus();
    };
    window.addEventListener(OPEN, show);
    return () => window.removeEventListener(OPEN, show);
  }, [role, load, pour]);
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
    <ul className="stage mt-3 grid gap-2">
      {list.map((a) => <li key={a.id}><button type="button" onClick={() => pick(a)} className="min-h-11 w-full rounded-md border border-line bg-surface px-3 py-2 text-left text-[15px] transition-colors hover:border-ink">{a[lang].q}</button></li>)}
    </ul>
  );

  return (
    <dialog ref={dialog} onClose={() => setOpen(false)} onCancel={onCancel} aria-label="Bella" onClick={(e) => { if (e.target === dialog.current) close(); }}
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

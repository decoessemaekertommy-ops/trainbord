'use client';
// The small movements of the app, each with one job: a label that changes its words (TextMorph), a number that rolls to its new
// value (Odometer), an icon that turns into another (IconSwap), a round tick (RingTick), a dial on an arc (ArcPad), and a panel
// that is poured out of its button (useGenie). The real text is always in the page, for screen readers and search.
import { type RefObject, useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { EASE, calm, genie, gulp } from '@/lib/motion';

type Box = { ch: string; x: number; w: number };
/** Where each character stands, from the left of `host`; null when the text runs over more than one line. */
function boxes(text: Text, host: DOMRect): { list: Box[]; top: number; h: number } | null {
  const r = document.createRange(), list: Box[] = []; let top = 0, h = 0;
  for (let i = 0; i < text.data.length; i++) {
    r.setStart(text, i); r.setEnd(text, i + 1); const b = r.getBoundingClientRect();
    if (i && Math.abs(b.top - host.top - top) > 4 && b.width) return null;
    if (!i || !h) { top = b.top - host.top; h = b.height; }
    list.push({ ch: text.data[i], x: b.left - host.left, w: b.width });
  }
  return h ? { list, top, h } : null;
}
const letter = (ch: string, css: Partial<CSSStyleDeclaration>) => { const s = document.createElement('span'); s.textContent = ch; Object.assign(s.style, { position: 'absolute', whiteSpace: 'pre' }, css); return s; };
/** A layer on top of the hidden text while it moves; `stop` puts everything back. */
function layer(host: HTMLElement, real: HTMLElement) {
  const top = document.createElement('span'); top.setAttribute('aria-hidden', 'true'); Object.assign(top.style, { position: 'absolute', inset: '0', pointerEvents: 'none' });
  host.append(top); real.style.opacity = '0';
  return { top, stop: () => { top.remove(); real.style.opacity = ''; } };
}

/** Words that change in place: shared letters glide, new ones sharpen in, old ones blur away, and the width follows. */
export function TextMorph({ children }: { children: string }) {
  const host = useRef<HTMLSpanElement>(null), real = useRef<HTMLSpanElement>(null), was = useRef<{ text: string; list: Box[]; w: number } | null>(null), stop = useRef<(() => void) | null>(null);
  useLayoutEffect(() => {
    const a = host.current, b = real.current, node = b?.firstChild;
    if (!a || !b || !(node instanceof Text)) return;
    stop.current?.(); stop.current = null;
    const box = a.getBoundingClientRect(), now = boxes(node, box), old = was.current;
    was.current = now && { text: children, list: now.list, w: box.width };
    if (!now || !old || old.text === children || calm()) return;
    const l = layer(a, b), used = new Set<number>(), css = { top: `${now.top}px`, lineHeight: `${now.h}px` };
    let from = 0, end: Animation | null = null;
    for (const c of now.list) {
      const i = old.list.findIndex((o, k) => k >= from && !used.has(k) && o.ch === c.ch), el = letter(c.ch, { ...css, left: `${c.x}px` }); l.top.append(el);
      if (i >= 0) { used.add(i); from = i + 1; el.animate([{ transform: `translateX(${old.list[i].x - c.x}px)` }, { transform: 'none' }], { duration: 320, easing: EASE }); }
      else el.animate([{ opacity: 0, filter: 'blur(5px)' }, { opacity: 0, filter: 'blur(5px)', offset: 0.25 }, { opacity: 1, filter: 'none' }], { duration: 320, easing: 'ease-out' });
    }
    old.list.forEach((o, k) => { if (used.has(k)) return; const el = letter(o.ch, { ...css, left: `${o.x}px`, opacity: '0' }); l.top.append(el); el.animate([{ opacity: 1, filter: 'none' }, { opacity: 0, filter: 'blur(5px)' }], { duration: 170, easing: 'ease-in' }); });
    end = a.animate([{ width: `${old.w}px` }, { width: `${box.width}px` }], { duration: 330, easing: EASE });
    stop.current = () => { end?.cancel(); l.stop(); };
    end.onfinish = () => { l.stop(); stop.current = null; };
  }, [children]);
  useEffect(() => () => stop.current?.(), []);
  return <span ref={host} className="relative inline-block whitespace-nowrap"><span ref={real}>{children}</span></span>;
}

/** A number that rolls to its value like a counter, digit by digit from the right. Letters, commas and units stand still. */
export function Odometer({ children, still = false }: { children: string | number; still?: boolean }) {
  const text = String(children), host = useRef<HTMLSpanElement>(null), real = useRef<HTMLSpanElement>(null), was = useRef<string | null>(null), stop = useRef<(() => void) | null>(null);
  useLayoutEffect(() => {
    const a = host.current, b = real.current, node = b?.firstChild, first = was.current == null, old = was.current ?? '';
    was.current = text;
    if (!a || !b || !(node instanceof Text) || text === old || (first && still) || !/\d/.test(text) || calm()) return;
    stop.current?.(); stop.current = null;
    const now = boxes(node, a.getBoundingClientRect()); if (!now) return;
    const value = (s: string) => Number(s.replace(/\D/g, '')) || 0, up = value(text) >= value(old), before = old.replace(/\D/g, ''), digits = text.replace(/\D/g, '').length;
    const l = layer(a, b); let seen = 0, last: Animation | null = null;
    now.list.forEach(({ ch, x, w }) => {
      const at = { left: `${x}px`, top: `${now.top}px`, lineHeight: `${now.h}px` };
      if (!/\d/.test(ch)) return l.top.append(letter(ch, at));
      const back = digits - seen++, to = Number(ch), start = Number(before[before.length - back] ?? 0), steps = up ? (to - start + 10) % 10 : (start - to + 10) % 10;
      if (!steps) return l.top.append(letter(ch, at));
      const col = letter('', { ...at, width: `${w}px`, height: `${now.h}px`, overflow: 'hidden' }), reel = document.createElement('span');
      const list = Array.from({ length: steps + 1 }, (_, i) => (up ? start + i : start - i + 10) % 10); if (!up) list.reverse();
      Object.assign(reel.style, { display: 'block' });
      for (const d of list) { const s = document.createElement('span'); s.textContent = String(d); Object.assign(s.style, { display: 'block', height: `${now.h}px` }); reel.append(s); }
      col.append(reel); l.top.append(col);
      const low = `translateY(${-now.h * steps}px)`;
      last = reel.animate(up ? [{ transform: 'none' }, { transform: low }] : [{ transform: low }, { transform: 'none' }], { duration: first ? 520 + back * 90 : 300 + steps * 25, easing: EASE, fill: 'forwards' });
    });
    const run = l.top.getAnimations({ subtree: true });
    if (!last) return l.stop();
    stop.current = l.stop;
    Promise.allSettled(run.map((x) => x.finished)).then(() => { if (stop.current === l.stop) { l.stop(); stop.current = null; } });
  }, [text, still]);
  useEffect(() => () => stop.current?.(), []);
  return <span ref={host} className="relative inline-block"><span ref={real}>{text}</span></span>;
}

/** One icon turns into the other, in the same place. */
export function IconSwap({ on, a, b }: { on: boolean; a: React.ReactNode; b: React.ReactNode }) {
  const cls = (show: boolean, turn: string) => `col-start-1 row-start-1 grid place-items-center transition-[opacity,scale,rotate,filter] duration-300 ease-[cubic-bezier(.34,1.45,.5,1)] ${show ? '' : `scale-50 opacity-0 blur-[3px] ${turn}`}`;
  return <span aria-hidden="true" className="inline-grid shrink-0 place-items-center"><span className={cls(!on, '-rotate-45')}>{a}</span><span className={cls(on, 'rotate-45')}>{b}</span></span>;
}

/** The round tick: a ring that closes, then the mark inside. The button around it carries the state. */
export function RingTick({ on, size = 30, dashed = false }: { on: boolean; size?: number; dashed?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 30 30" fill="none" strokeLinecap="round" strokeLinejoin="round" stroke="currentColor" aria-hidden="true" className="ring-tick" data-on={on}>
      <circle cx="15" cy="15" r="12.5" strokeWidth="1.5" opacity=".55" strokeDasharray={dashed ? '3 4' : undefined} />
      <circle cx="15" cy="15" r="12.5" strokeWidth="2.25" pathLength={1} className="ring" transform="rotate(-90 15 15)" />
      <path d="m9.5 15.5 3.8 3.8 7.4-8" strokeWidth="2.25" pathLength={1} className="tick" />
    </svg>
  );
}

const C = { x: 160, y: 158, r: 126 };
/** A dial on an arc from `min` to `max`: slide your thumb along it or tap a spot. Underneath sits a real range field, for the keyboard and screen readers. */
export function ArcPad({ value, onChange, min = 1, max = 10, label, say, hint }: { value: number | null; onChange: (v: number) => void; min?: number; max?: number; label: string; say: (v: number) => string; hint: string }) {
  const svg = useRef<SVGSVGElement>(null), hold = useRef(false);
  const spot = (v: number, r = C.r) => { const a = Math.PI * (1 - (v - min) / (max - min)); return [C.x + Math.cos(a) * r, C.y - Math.sin(a) * r] as const; };
  const pick = (e: React.PointerEvent) => {
    const b = svg.current!.getBoundingClientRect(), x = ((e.clientX - b.left) / b.width) * 320 - C.x, y = C.y - ((e.clientY - b.top) / b.height) * 190;
    const a = Math.atan2(Math.max(0, y), x), v = Math.round(min + (1 - a / Math.PI) * (max - min));
    if (v !== value) { onChange(v); try { navigator.vibrate?.(8); } catch { /* not on this phone */ } }
  };
  const arc = `M${spot(min).join(' ')}A${C.r} ${C.r} 0 0 1 ${spot(max).join(' ')}`, share = value == null ? 0 : (value - min) / (max - min), turn = share * 180;
  return (
    <div className="relative mx-auto max-w-[340px] select-none rounded-lg has-[:focus-visible]:outline-[1.5px] has-[:focus-visible]:outline-offset-4 has-[:focus-visible]:outline-ink has-[:focus-visible]:outline">
      <input type="range" min={min} max={max} step={1} value={value ?? min} onChange={(e) => onChange(Number(e.target.value))} aria-label={label} aria-valuetext={value == null ? hint : `${value}: ${say(value)}`} className="sr-only" />
      <svg ref={svg} viewBox="0 0 320 190" className="block w-full" aria-hidden="true">
        <path d={arc} fill="none" stroke="var(--line)" strokeWidth="22" strokeLinecap="round" />
        <path d={arc} fill="none" stroke="var(--ink)" strokeWidth="22" strokeLinecap="round" pathLength={1} strokeDasharray={`${share} 2`} opacity={value == null ? 0 : 1} className="transition-[stroke-dasharray] duration-200" />
        {Array.from({ length: max - min + 1 }, (_, i) => min + i).map((n) => { const [x, y] = spot(n), [tx, ty] = spot(n, C.r - 27); return <g key={n}><circle cx={x} cy={y} r="2.2" fill={value != null && n <= value ? 'var(--surface)' : 'var(--muted)'} /><text x={tx} y={ty + 4.5} textAnchor="middle" fontSize="13" fill={n === value ? 'var(--ink)' : 'var(--muted)'} fontWeight={n === value ? 700 : 400}>{n}</text></g>; })}
        {value != null && <g style={{ transform: `rotate(${turn}deg)`, transformOrigin: `${C.x}px ${C.y}px` }} className="transition-transform duration-200"><circle cx={C.x - C.r} cy={C.y} r="17" fill="var(--volt)" stroke="var(--ink)" strokeWidth="2.5" /></g>}
        <path d={arc} fill="none" stroke="transparent" strokeWidth="58" strokeLinecap="round" pointerEvents="stroke" className="cursor-pointer touch-none"
          onPointerDown={(e) => { hold.current = true; e.currentTarget.setPointerCapture(e.pointerId); pick(e); }} onPointerMove={(e) => { if (hold.current) pick(e); }}
          onPointerUp={() => { hold.current = false; }} onPointerCancel={() => { hold.current = false; }} />
      </svg>
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-[22%] bottom-1 text-center">
        <p className="figure text-[52px]">{value == null ? '–' : <Odometer still>{value}</Odometer>}</p>
        <p className="mt-1 flex min-h-10 items-start justify-center text-sm leading-5 text-muted">{value == null ? hint : say(value)}</p>
      </div>
    </div>
  );
}

/** Opens a <dialog> out of the button it belongs to and pours it back when it closes. `from`: a selector; the first one on screen counts. */
export function useGenie(ref: RefObject<HTMLDialogElement | null>, from: string) {
  const going = useRef<Animation | null>(null);
  const spot = useCallback(() => [...document.querySelectorAll<HTMLElement>(from)].find((x) => x.getBoundingClientRect().width > 0) ?? null, [from]);
  const open = useCallback(() => {
    const d = ref.current; if (!d) return;
    going.current?.cancel(); going.current = null; d.getAnimations().forEach((a) => a.cancel());
    if (d.open) return;
    d.showModal(); const s = spot(); if (s && !calm()) genie(d, s.getBoundingClientRect(), true);
  }, [ref, spot]);
  const close = useCallback(() => {
    const d = ref.current; if (!d?.open || going.current) return;
    const s = spot(); if (!s || calm()) return d.close();
    const run = genie(d, s.getBoundingClientRect(), false); going.current = run;
    let over = false; const end = () => { if (over || going.current !== run) return; over = true; going.current = null; d.close(); run.cancel(); d.getAnimations({ subtree: true }).forEach((a) => { if (a.effect instanceof KeyframeEffect && a.effect.pseudoElement === '::backdrop') a.cancel(); }); gulp(s); };
    run.onfinish = end; window.setTimeout(end, 700);
  }, [ref, spot]);
  return { open, close, onCancel: (e: React.SyntheticEvent) => { e.preventDefault(); close(); } };
}

/** The icons in a bar reach towards your finger or mouse. On a phone you can slide along the bar and let go on the page you want. */
export function useReach(axis: 'x' | 'y') {
  const from = useRef<Element | null>(null);
  const li = (t: EventTarget | null) => (t instanceof Element ? t.closest('li') : null);
  const all = (e: React.PointerEvent<HTMLElement>, f: (el: HTMLElement) => string) => e.currentTarget.querySelectorAll('li').forEach((el) => el.style.setProperty('--reach', f(el)));
  const move = (e: React.PointerEvent<HTMLElement>) => {
    if (calm()) return;
    all(e, (el) => { const r = el.getBoundingClientRect(), d = axis === 'x' ? Math.abs(e.clientX - r.left - r.width / 2) / r.width : Math.abs(e.clientY - r.top - r.height / 2) / r.height; return Math.max(0, 1 - d / 1.5).toFixed(2); });
  };
  const rest = (e: React.PointerEvent<HTMLElement>) => { from.current = null; all(e, () => '0'); };
  return {
    onPointerMove: move, onPointerLeave: rest, onPointerCancel: rest,
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => { from.current = li(e.target); move(e); },
    onPointerUp: (e: React.PointerEvent<HTMLElement>) => {
      const a = from.current, b = li(document.elementFromPoint(e.clientX, e.clientY)), here = e.currentTarget;
      if (e.pointerType === 'mouse') return;
      if (a && b && a !== b && here.contains(b)) b.querySelector<HTMLElement>('a, button')?.click();
      rest(e);
    },
  };
}

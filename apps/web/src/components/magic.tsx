'use client';
// Two pieces adapted from Magic UI (magicui.design, MIT): NumberTicker and AnimatedCircularProgressBar.
// Rewritten without the motion library: requestAnimationFrame and an IntersectionObserver do the same job.
// Both show the final value at once when the visitor prefers reduced motion.
import { dateLocale, t as tr } from '@/lib/i18n';
import { useLayoutEffect, useRef } from 'react';

const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const pace = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

/** Counts up to `value` once it scrolls into view. `as="pace"` shows seconds as minutes:seconds (312 → "5:12"). */
export function NumberTicker({ value, decimals = 0, as, duration = 1400, className }:
  { value: number; decimals?: number; as?: 'pace'; duration?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const show = (n: number) => (as === 'pace' ? pace(n) : n.toLocaleString(dateLocale(), { minimumFractionDigits: decimals, maximumFractionDigits: decimals }));
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || reduced()) return;   // the page already shows the real value
    el.textContent = show(0);       // before the first paint, so the count starts from zero without a flash
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const tick = (t: number) => {
        const p = Math.min(1, (t - t0) / duration), eased = 1 - Math.pow(1 - p, 4);   // fast start, soft landing
        el.textContent = show(p === 1 ? value : Number((value * eased).toFixed(decimals)));
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }, { threshold: 0.4 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, decimals, duration]);
  // screen readers get the real value straight away
  return <span ref={ref} className={`tabular-nums ${className ?? ''}`} aria-label={show(value)}>{show(value)}</span>;
}

/** A gauge that fills to value/max; the number sits in the middle. */
export function ProgressRing({ value, max, size = 72, label }: { value: number; max: number; size?: number; label: string }) {
  const pct = max ? Math.min(100, Math.round((value / max) * 100)) : 0;
  const c = 2 * Math.PI * 42;
  return (
    <div role="img" aria-label={`${tr(label)}: ${value} of ${max}`} className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="size-full -rotate-90">
        <circle cx="50" cy="50" r="42" fill="none" strokeWidth="12" className="stroke-raised" />
        <circle cx="50" cy="50" r="42" fill="none" strokeWidth="12" strokeLinecap="round" className="ring-fill stroke-turf"
          strokeDasharray={`${(pct / 100) * c} ${c}`} style={{ '--ring': c } as React.CSSProperties} />
      </svg>
      <span className="figure absolute inset-0 grid place-items-center text-[clamp(14px,28%,22px)]">{pct}%</span>
    </div>
  );
}

'use client';
// Adapted from Magic UI (magicui.design, MIT): AnimatedCircularProgressBar, without the motion library.
// It shows the final value at once when the visitor prefers reduced motion.
import { dateLocale, t as tr } from '@/lib/i18n';
import { useLayoutEffect, useRef } from 'react';

const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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

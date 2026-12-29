// Shared by the moving parts of the app. People who ask their device for less motion get none of it.
export const calm = () => typeof window === 'undefined' || document.hidden || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const EASE = 'cubic-bezier(.2,.7,.2,1)';

const smooth = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const ROWS = 14, FRAMES = 16;

/** The genie: the panel is drawn through a funnel into (or out of) the button it belongs to. */
export function genie(el: HTMLElement, to: DOMRect, open: boolean): Animation {
  const r = el.getBoundingClientRect(), cx = to.left + to.width / 2 - r.left, cy = Math.min(r.height, Math.max(0, to.top + to.height / 2 - r.top));
  const half = to.width / 4, far = Math.max(cy, r.height - cy) || 1, below = cy > r.height / 2;
  const shape = (p: number) => {
    const left: string[] = [], right: string[] = [];
    for (let i = 0; i <= ROWS; i++) {
      const y = (r.height * i) / ROWS, away = below ? Math.max(0, cy - y) : Math.max(0, y - cy);   // what is nearest to the button narrows first; past it the neck stays as narrow
      const s = smooth(p * 1.9 - (away / far) * 0.9);
      left.push(`${((cx - half) * s).toFixed(1)}px ${y.toFixed(1)}px`); right.unshift(`${(r.width + (cx + half - r.width) * s).toFixed(1)}px ${y.toFixed(1)}px`);
    }
    return `polygon(${[...left, ...right].join(',')})`;
  };
  const frames: Keyframe[] = Array.from({ length: FRAMES + 1 }, (_, i) => {
    const p = i / FRAMES, q = smooth((p - 0.25) / 0.75);
    return { clipPath: shape(p), transform: `scaleY(${(1 - q * 0.97).toFixed(3)})`, transformOrigin: `${cx}px ${cy}px`, opacity: p > 0.9 ? (1 - p) * 10 : 1 };
  });
  if (open) frames.reverse();
  const time = { duration: open ? 440 : 380, easing: open ? 'cubic-bezier(.2,.6,.3,1)' : 'cubic-bezier(.4,0,.7,.6)' };
  try { el.animate(open ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 0 }], { ...time, fill: open ? 'none' : 'forwards', pseudoElement: '::backdrop' }); } catch { /* an older browser: the backdrop simply appears */ }
  return el.animate(frames, { ...time, fill: open ? 'none' : 'forwards' });
}

/** Squash and stretch: it gives, springs past its shape and settles. The volume stays the same. */
export const gulp = (el: Element | null) => { if (el && !calm()) el.animate([{ scale: '1' }, { scale: '1.16 .82', offset: 0.25 }, { scale: '.92 1.1', offset: 0.55 }, { scale: '1.03 .97', offset: 0.8 }, { scale: '1' }], { duration: 480, easing: 'ease-out' }); };

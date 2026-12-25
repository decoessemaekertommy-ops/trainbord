'use client';
// Which plates go on the bar: one line under the sets, and a drawing with your own bar when you tap it.
import { useState } from 'react';
import { platesPerSide } from '@trainbord/core/lifting';
import { Modal } from '@/components/modal';
import { useT } from '@/lib/i18n';

const KEY = 'tb-bar', BARS = [20, 15, 10];
const num = (n: number) => String(n).replace('.', ',');
export function readBar(): number { try { const n = Number(localStorage.getItem(KEY)); return BARS.includes(n) ? n : 20; } catch { return 20; } }

// height and width of each plate, and its shade: the heavier, the darker
const LOOK: Record<number, [h: number, w: number, fill: string]> = {
  25: [116, 17, '#1D1B18'], 20: [116, 14, '#4B4E3C'], 15: [100, 12, '#8A6429'], 10: [82, 11, '#B98E4C'], 5: [62, 9, '#D3B57E'], 2.5: [46, 8, '#D5CCBC'], 1.25: [36, 6, '#EFE8DB'],
};

export function Plates({ kg }: { kg: number }) {
  const tx = useT();
  const [open, setOpen] = useState(false);
  const [bar, setBar] = useState(readBar);
  const [text, setText] = useState(num(kg));
  const line = platesPerSide(kg, bar);
  if (!line) return null;
  const want = Number(text.replace(',', '.')), p = platesPerSide(want, bar);
  const left = (i: number) => 60 + p!.plates.slice(0, i).reduce((n, k) => n + LOOK[k][1] + 2, 0);
  return (
    <>
      <button type="button" onClick={() => { setText(num(kg)); setOpen(true); }} className="mt-2 block text-left text-sm text-muted underline decoration-line underline-offset-4 hover:text-ink print:hidden">
        {line.plates.length ? tx('Per side: {p}', { p: line.plates.map(num).join(' + ') }) : tx('Only the bar')} · {tx('bar {n} kg', { n: bar })}
      </button>
      {open && (
        <Modal title={tx('Plates on the bar')} onClose={() => setOpen(false)}>
          <div className="flex flex-wrap items-end gap-5">
            <label className="text-sm"><span className="mb-1 block text-muted">{tx('Weight (kg)')}</span>
              <input inputMode="decimal" value={text} onChange={(e) => setText(e.target.value)} className="field w-28 text-lg tabular-nums" /></label>
            <div role="group" aria-label={tx('Bar')}>
              <p className="mb-1 text-sm text-muted">{tx('Bar')}</p>
              <div className="flex gap-1.5">{BARS.map((b) => (
                <button key={b} type="button" aria-pressed={b === bar} onClick={() => { setBar(b); try { localStorage.setItem(KEY, String(b)); } catch { /* this time only */ } }}
                  className="min-h-11 rounded-md border border-line px-3 text-sm tabular-nums hover:border-muted aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface">{b} kg</button>
              ))}</div>
            </div>
          </div>
          {!p ? <p role="alert" className="mt-6 text-sm text-danger">{tx('Fill in a weight from {n} kg (the bar alone).', { n: bar })}</p> : (
            <>
              <svg viewBox="0 0 320 140" className="mt-6 w-full max-w-md" role="img" aria-label={p.plates.length ? tx('Per side: {p}', { p: p.plates.map(num).join(' + ') }) : tx('Only the bar')}>
                <rect x="0" y="66" width="52" height="8" rx="2" fill="#A79B86" /><rect x="50" y="56" width="8" height="28" rx="2" fill="#8C8069" /><rect x="58" y="63" width="240" height="14" rx="3" fill="#D5CCBC" stroke="#A79B86" />
                {p.plates.map((k, i) => { const [h, w, fill] = LOOK[k]; return <rect key={i} x={left(i)} y={70 - h / 2} width={w} height={h} rx="3" fill={fill} stroke="#8C8069" strokeWidth=".8" />; })}
              </svg>
              <p className="mt-4 text-sm text-muted">{tx('On each side, from the inside out')}</p>
              <p className="figure mt-1 text-3xl">{p.plates.length ? p.plates.map(num).join(' + ') : tx('No plates')}</p>
              {p.left > 0 && <p className="mt-2 text-sm">{tx('{n} kg cannot be made with these plates: {m} kg is on the bar.', { n: num(p.left), m: num(want - p.left) })}</p>}
            </>
          )}
        </Modal>
      )}
    </>
  );
}

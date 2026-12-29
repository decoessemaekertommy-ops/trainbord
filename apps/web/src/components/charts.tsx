'use client';
import { Odometer } from '@/components/motion';
import { useEffect, useRef, useState } from 'react';
import { t as tr } from '@/lib/i18n';

// Small SVG charts drawn at the real width of their box. Marks carry the colour, text stays in text
// tokens; thin bars with a 4px rounded top, 2px lines, a hairline grid, a tooltip on hover or tap,
// a legend for more than one series and a table view of the same numbers.

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.floor(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

/** Round tick values: 0 and 3-5 clean steps up to at least the maximum. */
function ticks(max: number): number[] {
  if (max <= 0) return [0, 1];
  const raw = max / 4, mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw)!;
  const out = [];
  for (let v = 0; v <= max + step * 0.001; v += step) out.push(Math.round(v * 100) / 100);
  if (out[out.length - 1] < max) out.push(Math.round((out[out.length - 1] + step) * 100) / 100);
  return out;
}
/** Clean ticks around a range that does not start at zero: round start and end on the same step. */
function rangeTicks(lo: number, hi: number): number[] {
  if (hi - lo < 1e-9) { const pad = Math.max(1, Math.abs(hi) * 0.05); lo -= pad; hi += pad; }
  const raw = (hi - lo) / 4, mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw)!;
  const start = Math.max(0, Math.floor(lo / step) * step), end = Math.ceil(hi / step) * step;
  const out = [];
  for (let v = start; v <= end + step * 0.001; v += step) out.push(Math.round(v * 1000) / 1000);
  return out;
}
const fmt = (n: number) => (Math.round(n * 10) / 10).toLocaleString('nl-BE');
const H = 200, PAD = { l: 36, r: 12, t: 12, b: 26 };

export type Series = { key: string; label: string; color: string };

/** Columns per period, stacked by series, with a 2px gap between segments. */
export function StackedColumns({ data, series, unit, title }: {
  data: { label: string; long: string; values: Record<string, number> }[]; series: Series[]; unit: string; title: string;
}) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const totals = data.map((d) => series.reduce((s, x) => s + (d.values[x.key] ?? 0), 0));
  const t = ticks(Math.max(...totals, 1)), top = t[t.length - 1];
  const iw = Math.max(0, w - PAD.l - PAD.r), ih = H - PAD.t - PAD.b, band = data.length ? iw / data.length : 0;
  const bw = Math.min(24, band * 0.6), y = (v: number) => PAD.t + ih - (v / top) * ih;
  const every = Math.ceil(data.length / Math.max(1, Math.floor(iw / 44)));

  return (
    <figure>
      {series.length > 1 && <Legend series={series} />}
      <div ref={ref} className="relative mt-3" onMouseLeave={() => setHover(null)}>
        {w > 0 && (
          <svg width={w} height={H} role="img" aria-label={tr('{a}. Exact numbers are in the table below.', { a: title })}>
            {t.map((v) => (
              <g key={v}>
                <line x1={PAD.l} x2={w - PAD.r} y1={y(v)} y2={y(v)} stroke="var(--line)" strokeWidth={1} />
                <text x={PAD.l - 8} y={y(v)} dy="0.32em" textAnchor="end" fontSize={11} fill="var(--muted)">{fmt(v)}</text>
              </g>
            ))}
            {data.map((d, i) => {
              const cx = PAD.l + band * i + band / 2;
              let base = 0;
              const segs = series.filter((s) => (d.values[s.key] ?? 0) > 0);
              return (
                <g key={d.label} opacity={hover == null || hover === i ? 1 : 0.45}>
                  {segs.map((s, j) => {
                    const v = d.values[s.key], y0 = y(base), y1 = y(base + v);
                    base += v;
                    const last = j === segs.length - 1, h = Math.max(0, y0 - y1 - (j ? 2 : 0));
                    const yTop = y1, r = last ? Math.min(4, h, bw / 2) : 0;
                    // square at the baseline and between segments, 4px rounded on the top end of the column
                    const p = `M${cx - bw / 2},${yTop + h} V${yTop + r} Q${cx - bw / 2},${yTop} ${cx - bw / 2 + r},${yTop} H${cx + bw / 2 - r} Q${cx + bw / 2},${yTop} ${cx + bw / 2},${yTop + r} V${yTop + h} Z`;
                    return <path key={s.key} d={p} fill={s.color} />;
                  })}
                  {i % every === 0 && <text x={cx} y={H - 8} textAnchor="middle" fontSize={11} fill="var(--muted)">{tr(d.label)}</text>}
                  <rect x={PAD.l + band * i} y={PAD.t} width={band} height={ih} fill="transparent"
                    onMouseEnter={() => setHover(i)} onClick={() => setHover(hover === i ? null : i)} />
                </g>
              );
            })}
          </svg>
        )}
        {hover != null && w > 0 && (
          <Tip x={PAD.l + band * hover + band / 2} w={w}>
            <p className="font-semibold">{data[hover].long}</p>
            {series.map((s) => (
              <p key={s.key} className="flex items-center gap-2"><Swatch c={s.color} />{tr(s.label)}<span className="ml-auto pl-3 tabular-nums">{fmt(data[hover].values[s.key] ?? 0)}</span></p>
            ))}
            {series.length > 1 && <p className="mt-1 border-t border-line pt-1 tabular-nums">Total {fmt(totals[hover])} {unit}</p>}
          </Tip>
        )}
      </div>
      <Table head={[tr('Week'), ...series.map((s) => s.label)]} rows={data.map((d) => [d.long, ...series.map((s) => fmt(d.values[s.key] ?? 0))])} />
    </figure>
  );
}

/** One measure over time: 2px line, dots with a surface ring, crosshair and tooltip, value at the end. */
export function Line({ points, color, unit, title, lowerIsBetter, format = fmt }: {
  points: { x: string; long: string; y: number }[]; color: string; unit: string; title: string; lowerIsBetter?: boolean; format?: (n: number) => string;
}) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  if (!points.length) return null;
  const ys = points.map((p) => p.y);
  const t = rangeTicks(Math.min(...ys), Math.max(...ys)), top = t[t.length - 1], bot = t[0];
  const iw = Math.max(0, w - PAD.l - PAD.r - 40), ih = H - PAD.t - PAD.b;
  const x = (i: number) => PAD.l + (points.length === 1 ? iw / 2 : (i / (points.length - 1)) * iw);
  const y = (v: number) => PAD.t + ih - ((v - bot) / (top - bot || 1)) * ih;
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p.y)}`).join(' ');
  const last = points.length - 1;
  const every = Math.ceil(points.length / Math.max(1, Math.floor(iw / 56)));
  const near = (px: number) => points.reduce((b, _, i) => (Math.abs(x(i) - px) < Math.abs(x(b) - px) ? i : b), 0);

  return (
    <figure>
      <div ref={ref} className="relative mt-3" onMouseLeave={() => setHover(null)}>
        {w > 0 && (
          <svg width={w} height={H} role="img" aria-label={`${tr(title)}${lowerIsBetter ? tr(', lower is better') : ''}. Exact numbers are in the table below.`}
            onMouseMove={(e) => setHover(near(e.clientX - e.currentTarget.getBoundingClientRect().left))}
            onClick={(e) => setHover(near(e.clientX - e.currentTarget.getBoundingClientRect().left))}>
            {t.map((v) => (
              <g key={v}>
                <line x1={PAD.l} x2={PAD.l + iw} y1={y(v)} y2={y(v)} stroke="var(--line)" strokeWidth={1} />
                <text x={PAD.l - 8} y={y(v)} dy="0.32em" textAnchor="end" fontSize={11} fill="var(--muted)">{format(v)}</text>
              </g>
            ))}
            {points.map((p, i) => i % every === 0 && <text key={p.x + i} x={x(i)} y={H - 8} textAnchor="middle" fontSize={11} fill="var(--muted)">{p.x}</text>)}
            {hover != null && <line x1={x(hover)} x2={x(hover)} y1={PAD.t} y2={PAD.t + ih} stroke="var(--muted)" strokeWidth={1} />}
            <path d={d} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
            {points.map((p, i) => (
              <circle key={i} cx={x(i)} cy={y(p.y)} r={hover === i || i === last ? 5 : 4} fill={color} stroke="var(--surface)" strokeWidth={2} />
            ))}
            <text x={x(last) + 10} y={y(points[last].y)} dy="0.32em" fontSize={12} fontWeight={600} fill="var(--ink)">{format(points[last].y)}</text>
          </svg>
        )}
        {hover != null && w > 0 && (
          <Tip x={x(hover)} w={w}><p className="font-semibold">{points[hover].long}</p><p className="tabular-nums">{format(points[hover].y)} {unit}</p></Tip>
        )}
      </div>
      <Table head={[tr('Date'), title]} rows={points.map((p) => [p.long, `${format(p.y)} ${unit}`])} />
    </figure>
  );
}

function Tip({ x, w, children }: { x: number; w: number; children: React.ReactNode }) {
  const left = Math.min(Math.max(x - 90, 0), w - 180);
  return (
    <div role="status" className="pointer-events-none absolute top-0 z-10 w-[180px] rounded-md border border-line bg-raised px-3 py-2 text-xs shadow-lg" style={{ left }}>
      {children}
    </div>
  );
}
const Swatch = ({ c }: { c: string }) => <span className="inline-block size-2.5 shrink-0 rounded-sm" style={{ background: c }} aria-hidden="true" />;

function Legend({ series }: { series: Series[] }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
      {series.map((s) => <li key={s.key} className="flex items-center gap-2"><Swatch c={s.color} />{tr(s.label)}</li>)}
    </ul>
  );
}

function Table({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <details className="mt-2 text-sm">
      <summary className="cursor-pointer text-muted underline-offset-4 hover:text-ink hover:underline">{tr('Show as table')}</summary>
      <div className="mt-2 max-h-64 overflow-auto rounded-md border border-line">
        <table className="w-full text-left">
          <thead className="sticky top-0 bg-surface text-muted"><tr>{head.map((h) => <th key={h} className="px-3 py-2 font-medium">{tr(h)}</th>)}</tr></thead>
          <tbody className="divide-y divide-line">{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className="px-3 py-1.5 tabular-nums">{c}</td>)}</tr>)}</tbody>
        </table>
      </div>
    </details>
  );
}

/** A headline number with its label. */
export function Stat({ value, label, note }: { value: string; label: string; note?: string }) {
  return (
    <div className="flex min-w-0 flex-col rounded-lg border border-line bg-surface p-3 sm:p-5">
      <p className="text-xs text-muted sm:text-sm">{tr(label)}</p>
      <p className="figure whitespace-nowrap text-[28px] leading-tight max-sm:order-first sm:mt-1 sm:text-5xl"><Odometer>{value}</Odometer></p>
      {note && <p className="mt-1 text-sm text-muted max-sm:hidden">{note}</p>}
    </div>
  );
}

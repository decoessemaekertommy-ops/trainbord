'use client';
import { t as tr, useT } from '@/lib/i18n';
import { useState } from 'react';
import { fmt } from '@/lib/nutrition';

/** Calories eaten as a ring around the remaining number. Over the goal, the ring turns red. */
export function CalorieRing({ eaten, goal, incomplete }: { eaten: number; goal: number | null; incomplete: number }) {
  const tx = useT();
  const r = 84, c = 2 * Math.PI * r;
  const share = goal ? Math.min(1, eaten / goal) : 0;
  const over = goal != null && eaten > goal;
  return (
    <figure className="relative mx-auto grid size-[220px] place-items-center" aria-label={goal ? tr('{a} of {b} kcal eaten', { a: fmt(eaten), b: fmt(goal) }) : tr('{a} kcal eaten', { a: fmt(eaten) })}>
      <svg viewBox="0 0 200 200" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="100" cy="100" r={r} fill="none" stroke="var(--line)" strokeWidth="14" />
        {goal != null && (
          <circle cx="100" cy="100" r={r} fill="none" stroke={over ? 'var(--danger)' : 'var(--ember)'} strokeWidth="14" strokeLinecap="round"
            strokeDasharray={c} strokeDashoffset={c * (1 - share)} style={{ transition: 'stroke-dashoffset .6s cubic-bezier(.2,.7,.2,1)' }} />
        )}
      </svg>
      <figcaption className="text-center">
        {goal != null ? (
          <>
            <span className={`figure block text-[56px] ${over ? 'text-danger' : ''}`}>{fmt(Math.abs(goal - eaten))}</span>
            <span className="text-sm text-muted">{over ? tx('kcal over goal') : tx('kcal left')}</span>
          </>
        ) : (
          <>
            <span className="figure block text-[56px]">{fmt(eaten)}</span>
            <span className="text-sm text-muted">{tx('kcal eaten')}</span>
          </>
        )}
        {incomplete > 0 && <span className="mt-1 block text-xs text-muted">{incomplete} {tx('without calories')}</span>}
      </figcaption>
    </figure>
  );
}

/** A labelled progress bar; without a goal it only shows the amount. */
export function Progress({ label, value, goal, unit, color = 'bg-ember', missing = 0, decimals = 0 }: {
  label: string; value: number; goal?: number | null; unit: string; color?: string; missing?: number; decimals?: number;
}) {
  const pct = goal ? Math.min(100, (value / goal) * 100) : 0;
  const tx = useT();
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className="font-semibold">{tx(label)}</span>
        <span className="tabular-nums text-muted">
          <span className="text-ink">{fmt(value, decimals)}</span>{goal ? ` / ${fmt(goal)}` : ''} {unit}
          {missing > 0 && <span title={tx('{n} item(s) have no value for {l}', { n: missing, l: tx(label).toLowerCase() })}> *</span>}
        </span>
      </div>
      {goal ? (
        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-line" role="progressbar" aria-label={tx(label)} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={goal}>
          <div className={`h-full rounded-full ${value > goal ? 'bg-danger' : color}`} style={{ width: `${pct}%`, transition: 'width .5s ease' }} />
        </div>
      ) : null}
    </div>
  );
}

/** Bar chart with an optional goal line and a tooltip on hover/focus. Bars can be stacked. */
export function Bars({ data, series, goal, unit, height = 220 }: {
  data: { label: string; title: string; values: (number | null)[] }[];
  series: { name: string; color: string }[];
  goal?: number | null; unit: string; height?: number;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const totals = data.map((d) => d.values.reduce<number>((a, v) => a + (v ?? 0), 0));
  const max = Math.max(1, goal ?? 0, ...totals) * 1.1;
  const W = 100 / Math.max(1, data.length);
  const step = Math.max(1, Math.ceil(data.length / 12));
  return (
    <div className="relative">
      {series.length > 1 && (
        <ul className="mb-3 flex flex-wrap gap-4 text-sm text-muted">
          {series.map((s) => <li key={s.name} className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm" style={{ background: s.color }} />{tr(s.name)}</li>)}
        </ul>
      )}
      <div className="relative" style={{ height }}>
        <svg viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full" role="img" aria-label={tr('Chart in {a}', { a: unit })}>
          {data.map((d, i) => {
            let y = height;
            return (
              <g key={i} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
                <rect x={i * W} y={0} width={W} height={height} fill={hover === i ? 'var(--raised)' : 'transparent'} />
                {d.values.map((v, j) => {
                  const h = ((v ?? 0) / max) * height;
                  y -= h;
                  return <rect key={j} x={i * W + W * 0.18} y={y} width={W * 0.64} height={h} fill={series[j].color} rx={0.6} />;
                })}
              </g>
            );
          })}
          {goal ? <line x1={0} x2={100} y1={height - (goal / max) * height} y2={height - (goal / max) * height} stroke="var(--muted)" strokeDasharray="1.5 2" vectorEffect="non-scaling-stroke" /> : null}
        </svg>
        {hover != null && (
          <div className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 -translate-y-full rounded-md border border-line bg-raised px-3 py-2 text-xs shadow-lg"
            style={{ left: `${(hover + 0.5) * W}%` }}>
            <p className="font-semibold">{data[hover].title}</p>
            {series.map((s, j) => <p key={s.name} className="tabular-nums text-muted">{series.length > 1 ? `${s.name}: ` : ''}<span className="text-ink">{fmt(data[hover].values[j], 1)}</span> {unit}</p>)}
          </div>
        )}
      </div>
      <div className="mt-2 flex text-[11px] text-muted">
        {data.map((d, i) => <span key={i} className="text-center" style={{ width: `${W}%` }}>{i % step === 0 ? tr(d.label) : ''}</span>)}
      </div>
      {/* the same numbers as a table, for screen readers */}
      <div className="sr-only"><table>
        <tbody>{data.map((d) => <tr key={d.title}><th>{tr(d.title)}</th>{d.values.map((v, j) => <td key={j}>{fmt(v, 1)} {unit}</td>)}</tr>)}</tbody>
      </table></div>
    </div>
  );
}

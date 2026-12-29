'use client';
// Is the goal achievable? One clear word in colour at the top of a generated program, with the reasons, and what does
// work when it is not. Going on anyway is allowed, but only after saying so (OwnRisk, next to the save button).
import type { ReactNode } from 'react';
import { useT } from '@/lib/i18n';

export type Verdict = 'no' | 'tight' | 'ok' | 'ample';
const STEPS: Verdict[] = ['no', 'tight', 'ok', 'ample'];
const LOOK: Record<Verdict, { box: string; head: string; path: string }> = {
  no: { box: 'border-2 border-danger', head: 'bg-danger text-white', path: 'M12 4 2.8 20h18.4L12 4Zm0 6v4.6m0 2.6v.1' },
  tight: { box: 'border border-gold', head: 'bg-gold-soft text-ink', path: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 4.6v5.2m0 3.1v.1' },
  ok: { box: 'border border-turf', head: 'bg-turf-soft text-ink', path: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm-4 9.3 2.8 2.8 5.4-5.8' },
  ample: { box: 'border border-turf', head: 'bg-turf-soft text-ink', path: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm-4 9.3 2.8 2.8 5.4-5.8' },
};
export function GoalCheck({ level, title, sub, reasons, instead = [], coach, small }: { level: Verdict; title: string; sub?: string; reasons: string[]; instead?: { label: string; go: () => void }[]; coach: boolean; small?: ReactNode }) {
  const tx = useT(), k = LOOK[level];
  return (
    <div role={level === 'no' ? 'alert' : 'status'} className={`mt-4 overflow-hidden rounded-lg bg-surface ${k.box}`}>
      <div className={`flex items-center gap-3 px-5 py-3.5 ${k.head}`}>
        <svg viewBox="0 0 24 24" className="size-7 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={k.path} /></svg>
        <div className="min-w-0"><p className="font-display text-[24px] leading-tight">{title}</p>{sub && <p className="mt-0.5 text-sm tabular-nums">{sub}</p>}
          {/* where it stands between not achievable and well achievable */}
          <div className="mt-2 flex gap-1" aria-hidden="true">{STEPS.map((x, i) => <span key={x} className={`h-1.5 w-8 rounded-full bg-current ${i <= STEPS.indexOf(level) ? '' : 'opacity-20'}`} />)}</div>
        </div>
      </div>
      <div className="px-5 py-4 text-sm">
        <ul className="space-y-2">{reasons.map((r) => <li key={r}>{r}</li>)}</ul>
        {instead.length > 0 && (
          <div className="mt-4">
            <p className="font-semibold">{tx('This does work')}</p>
            <div className="mt-2 flex flex-wrap gap-2">{instead.map((x) => <button key={x.label} type="button" onClick={x.go} className="btn btn-primary">{x.label}</button>)}</div>
          </div>
        )}
        {level === 'no' && <p className="mt-4 border-t border-line pt-3">{coach ? tx('Your client may still try, but at their own risk. Talk it through first.') : tx('You may still try, but at your own risk.')}</p>}
        {small && <p className="mt-3 text-xs text-muted">{small}</p>}
      </div>
    </div>
  );
}

/** Goes above the save button when the goal is not achievable; on the dark panel. */
export function OwnRisk({ ok, onChange, coach }: { ok: boolean; onChange: (v: boolean) => void; coach: boolean }) {
  const tx = useT();
  return (
    <label className="mb-4 mt-4 flex cursor-pointer items-start gap-3 rounded-md border border-ground/40 p-3.5 text-sm first:mt-0">
      <input type="checkbox" checked={ok} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 size-5 shrink-0 [--cb-line:var(--ground)] [--cb-off:var(--ink)] [--cb-tick:var(--ink)] [--cb:var(--volt)]" />
      <span><span className="block font-semibold">{tx('This goal is not achievable with this program.')}</span>
        {coach ? tx('I talked about it with my client, who wants to try at their own risk.') : tx('I know that and want to try at my own risk. I stop when something hurts.')}</span>
    </label>
  );
}

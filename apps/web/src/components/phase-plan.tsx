'use client';
// The build-up of a program in phases (OPT model of the course): which weeks are which phase, with its reps, sets,
// tempo and rest. Click a block to go to its first week.
import { PHASES, PHASE_SHORT, type Phase, phaseBlocks } from '@trainbord/core/phases';
import { useT } from '@/lib/i18n';

/** plain: for the client, without the figures (the workout itself says what to do). */
export function PhasePlan({ weeks, week, onWeek, plain = false }: { plain?: boolean; weeks: { week: number; phase: number | null }[]; week: number; onWeek?: (w: number) => void }) {
  const tx = useT();
  const blocks = phaseBlocks(weeks);
  if (!blocks.length) return null;
  return (
    <section className="mt-8" aria-labelledby="h-phases">
      <h2 id="h-phases" className="text-[28px]">{tx('Build-up in phases')}</h2>
      <ol className="mt-3 grid gap-2 sm:grid-cols-3">
        {blocks.map((b) => {
          const on = week >= b.from && week <= b.to;
          return (
            <li key={b.from}>
              <button type="button" onClick={() => onWeek?.(b.from)} aria-current={on ? 'step' : undefined}
                className={`h-full w-full rounded-lg border p-4 text-left ${on ? 'border-ink bg-surface' : 'border-line bg-surface/60 hover:border-muted'}`}>
                <span className="block text-sm text-muted">{b.from === b.to ? tx('Week {a}', { a: b.from }) : tx('Week {a}–{b}', { a: b.from, b: b.to })}</span>
                <span className="mt-0.5 block font-semibold">{tx('Phase {n}', { n: b.phase })} · {tx(PHASE_SHORT[b.phase])}</span>
                <span className="mt-1 block text-sm text-muted">{tx(PHASES[b.phase].focus)}</span>
                {!plain && <span className="mt-2 block text-xs tabular-nums text-muted">{phaseText(tx, b.phase)}</span>}
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/** "12–20 reps · 1–3 sets · tempo 4/2/1 · 50–70% · rest up to 90 s", translated part by part. */
export function phaseText(tx: (k: string, v?: Record<string, string | number>) => string, p: Phase) {
  const r = PHASES[p];
  return [
    tx('{a}–{b} reps', { a: r.reps[0], b: r.reps[1] }), tx('{a}–{b} sets', { a: r.sets[0], b: r.sets[1] }), tx('tempo {t}', { t: r.tempo }), r.intensity,
    r.rest[0] ? tx('rest {a}–{b} min', { a: r.rest[0] / 60, b: r.rest[1] / 60 }) : tx('rest up to {s} s', { s: r.rest[1] }),
  ].join(' · ');
}

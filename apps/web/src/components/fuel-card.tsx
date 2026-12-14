'use client';
// Recovery and food together: the recovery status with its reasons, the training hint, food for recovery and
// water. On the athlete's Recovery section (full) and on the Nutrition page (food first).
import { GENERAL_NOTE, type Plan } from '@trainbord/core/fuel';
import Link from 'next/link';

const TONE: Record<Plan['status'], string> = { recovered: 'border-turf', recovering: 'border-lane', strained: 'border-danger' };
const LOAD: Record<Plan['load']['today'], string> = { rest: 'Rest', light: 'Light', moderate: 'Moderate', hard: 'Hard' };

export function FuelCard({ plan, variant = 'recovery' }: { plan: Plan; variant?: 'recovery' | 'nutrition' }) {
  const food = (
    <div>
      <h3 className="font-semibold">{plan.food.title}</h3>
      <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm">{plan.food.tips.map((t) => <li key={t}>{t}</li>)}</ul>
      <p className="mt-2 text-sm"><span className="font-semibold">Water.</span> {plan.water}</p>
    </div>
  );
  if (variant === 'nutrition') {
    return (
      <section aria-labelledby="h-fuel" className={`rounded-lg border border-l-4 border-line bg-surface p-4 sm:p-5 ${TONE[plan.status]}`}>
        <p id="h-fuel" className="text-sm text-muted">Today&apos;s training and recovery · <Link href="/app#recovery" className="underline underline-offset-4">{plan.title.toLowerCase()}</Link></p>
        <div className="mt-2">{food}</div>
        <p className="mt-3 text-xs text-muted">{GENERAL_NOTE}</p>
      </section>
    );
  }
  return (
    <div className={`mt-4 rounded-lg border border-l-4 border-line bg-surface p-5 ${TONE[plan.status]}`}>
      <p className="text-sm text-muted">Recovery status</p>
      <p className="text-lg font-semibold">{plan.title}</p>
      {plan.reasons.length > 0 && <p className="mt-1 text-sm">Because of: {plan.reasons.join(', ')}.</p>}
      <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm">
        <div><dt className="inline text-muted">Today </dt><dd className="inline font-semibold">{LOAD[plan.load.today]}</dd></div>
        <div><dt className="inline text-muted">Yesterday </dt><dd className="inline font-semibold">{LOAD[plan.load.yesterday]}</dd></div>
        <div><dt className="inline text-muted">Load 7 days </dt><dd className="inline font-semibold tabular-nums">{plan.load.week}</dd></div>
      </dl>
      {plan.training && <p className="mt-3 rounded-md bg-raised px-3 py-2 text-sm"><span className="font-semibold">Training.</span> {plan.training}</p>}
      <div className="mt-4 border-t border-line pt-4">{food}</div>
      <p className="mt-3 text-xs text-muted">Load: minutes × effort (RPE) of your sessions. {GENERAL_NOTE} <Link href="/app/nutrition" className="underline underline-offset-4">Open nutrition</Link></p>
    </div>
  );
}

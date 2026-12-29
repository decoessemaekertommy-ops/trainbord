'use client';
import { t as tr, useT } from '@/lib/i18n';
import { PremiumInterest } from '@/components/premium-interest';
import { kindBar, type Kind } from '@/lib/data';

// A week the athlete has no access to yet: its workout titles blurred behind a short explanation.
// Only titles reach the browser (from locked_preview): the exercises stay in the database.

export type LockedWorkout = { week: number; day: number | null; position: number; title: string; kind: Kind; est_minutes: number | null };
const DAY = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function LockedWeek({ week, list, lastWeek }: { week: number; list: LockedWorkout[]; lastWeek: number }) {
  const tx = useT();
  return (
    <div className="relative mt-4 overflow-hidden rounded-lg border border-line bg-surface">
      <ul aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 select-none divide-y divide-line blur-[5px]">
        {list.map((w) => (
          <li key={`${w.day}-${w.position}-${tx(w.title)}`} className="flex items-center gap-4 px-5 py-4">
            <span className={`h-10 w-1 shrink-0 rounded-full ${kindBar[w.kind]}`} />
            <span className="w-10 shrink-0 text-sm text-muted">{w.day ? tx(DAY[w.day - 1]) : ''}</span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{tx(w.title)}</span>
              <span className="block text-sm text-muted">{w.est_minutes ? `${w.est_minutes} min` : tx('Workout')}</span>
            </span>
          </li>
        ))}
        {!list.length && <li className="px-5 py-10" />}
      </ul>
      <div className="relative grid min-h-72 place-items-center bg-surface/40 p-5">
        <div className="max-w-sm rounded-lg border border-line bg-surface p-5 text-center shadow-sm">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" className="mx-auto text-gold-ink" aria-hidden="true">
            <rect x="5" y="10.5" width="14" height="10" rx="2" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" /><path d="M12 14.5v2.5" />
          </svg>
          <p className="mt-2 font-semibold">{tx('Week')}{' '}{week} {tx('is locked')}</p>
          <p className="mt-1 text-sm text-muted">
            {lastWeek > 2 ? tx('Week 1 is free, so you can try the program first. Weeks 2 to {n} are part of Premium, which is coming soon.', { n: lastWeek }) : tx('Week 1 is free, so you can try the program first. Week 2 is part of Premium, which is coming soon.')}
          </p>
          <PremiumInterest className="mt-4" />
        </div>
      </div>
    </div>
  );
}

/** A lock next to a week number in the week tabs. */
export const LockIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="ml-1 inline -translate-y-px" aria-label={tr('locked')}>
    <rect x="5" y="10.5" width="14" height="10" rx="2" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
  </svg>
);

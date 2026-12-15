'use client';
// The coach's feed: what their clients did in the last two weeks, newest first, each with the action that follows from it.
import { FEELING_LABEL } from '@trainbord/core/feedback';
import Link from 'next/link';
import type { Activity } from '@/lib/activity';
import { dateLocale, useT } from '@/lib/i18n';
import { Empty } from '@/components/states';


function ago(iso: string, tx: (s: string, v?: Record<string, string | number>) => string) {
  const min = Math.round((Date.now() - Date.parse(iso)) / 6e4);
  if (min < 60) return min <= 1 ? tx('just now') : tx('{n} min ago', { n: min });
  const h = Math.round(min / 60);
  if (h < 24) return tx('{n} h ago', { n: h });
  const d = new Date(iso);
  return d.toLocaleDateString(dateLocale(), { weekday: 'short', day: 'numeric', month: 'short' });
}

export function ActivityFeed({ items }: { items: Activity[] }) {
  const tx = useT();
  if (!items.length) return <Empty title={tx('Nothing new in the last two weeks.')}>{tx('Finished sessions, check-ins and messages from your clients appear here.')}</Empty>;
  return (
    <ol className="mt-4 divide-y divide-line rounded-lg border border-line bg-surface">
      {items.map((a) => (
        <li key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-5">
          <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${a.kind === 'session' ? 'bg-turf' : a.kind === 'checkin' ? 'bg-ink' : a.kind === 'message' ? 'bg-muted' : 'bg-volt ring-1 ring-ink'}`} />
          <div className="min-w-0 flex-1 basis-60">
            <p className="text-sm">
              <Link href={`/app/athletes/view?id=${a.athleteId}`} className="font-semibold hover:underline hover:underline-offset-4">{a.athlete}</Link>{' '}
              {a.kind === 'session' && <>{tx('finished')} <span className="font-medium">{a.what}</span></>}
              {a.kind === 'checkin' && tx('sent the weekly check-in')}
              {a.kind === 'message' && tx('sent a message')}
              {a.kind === 'client' && tx('became your client')}
            </p>
            {a.kind === 'message' && <p className="mt-0.5 truncate text-sm text-muted">{a.what}</p>}
            {a.kind === 'session' && (a.feel || a.pain) && (
              <p className="mt-0.5 text-xs text-muted">
                {a.feel ? tx('Felt {f}', { f: tx(FEELING_LABEL[a.feel - 1] ?? '').toLowerCase() }) : ''}{a.feel && a.pain ? ' · ' : ''}
                {a.pain && <span className="font-semibold text-danger">{tx('reported pain')}</span>}
              </p>
            )}
          </div>
          <span className="text-xs text-muted">{ago(a.at, tx)}</span>
          <Link href={a.href} className="btn btn-quiet min-h-9 px-3 text-sm">
            {a.kind === 'session' ? tx('View session') : a.kind === 'checkin' ? (a.what === 'to review' ? tx('Review') : tx('Open')) : a.kind === 'message' ? tx('Reply') : tx('Open client')}
          </Link>
        </li>
      ))}
    </ol>
  );
}

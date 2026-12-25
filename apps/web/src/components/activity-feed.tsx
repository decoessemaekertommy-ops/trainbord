'use client';
// The coach's feed: what their clients did in the last two weeks, newest first, each with the action that follows from it.
import { FEELING_LABEL } from '@trainbord/core/feedback';
import { type Badge, badges } from '@trainbord/core/badges';
import Link from 'next/link';
import { useState } from 'react';
import { Medal } from '@/components/badges';
import { CheckIcon } from '@/components/icons';
import { supabase, userId } from '@/lib/supabase';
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

/** The badges in one line of the feed, as earned. */
const ALL = badges([]).list;
const badgesOf = (a: Activity): Badge[] => (a.badges ?? []).map((k) => ALL.find((b) => b.key === k)).filter((b): b is Badge => !!b).map((b) => ({ ...b, day: a.at.slice(0, 10) }));

/** One tap sends the client a message; after that it links to the conversation. */
function Congratulate({ a }: { a: Activity }) {
  const tx = useT();
  const [state, setState] = useState<'' | 'busy' | 'sent' | 'error'>(a.sent ? 'sent' : '');
  async function send() {
    setState('busy');
    const won = badgesOf(a);
    const body = tx(won.length === 1 ? 'Congratulations on your badge "{b}"! {n} Keep it up!' : 'Congratulations on your badges "{b}"! {n} Keep it up!', { b: won.map((b) => tx(b.name)).join('", "'), n: won.map((b) => tx(b.note)).join(' ') });
    const { error } = await supabase.from('messages').insert({ coach_athlete_id: a.link, sender_id: await userId(), body });
    if (error) return setState('error');
    setState('sent');
    await Promise.all((a.notices ?? []).map((id) => supabase.rpc('mark_notification_read', { p_id: id })));
  }
  if (state === 'sent') return <Link href={a.href} className="inline-flex min-h-9 items-center gap-1.5 px-3 text-sm text-turf hover:underline"><CheckIcon /> {tx('Congratulated')}</Link>;
  return (
    <span className="flex items-center gap-2">
      {state === 'error' && <span role="alert" className="text-xs text-danger">{tx('Not sent. Try again.')}</span>}
      <button onClick={send} disabled={state === 'busy'} className="btn btn-primary min-h-9 px-3 text-sm">{state === 'busy' ? tx('Sending…') : tx('Congratulate')}</button>
    </span>
  );
}

export function ActivityFeed({ items }: { items: Activity[] }) {
  const tx = useT();
  if (!items.length) return <Empty title={tx('Nothing new in the last two weeks.')}>{tx('Finished sessions, check-ins and messages from your clients appear here.')}</Empty>;
  return (
    <ol className="mt-4 divide-y divide-line rounded-lg border border-line bg-surface">
      {items.map((a) => (
        <li key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-5">
          {a.kind === 'badge' && badgesOf(a)[0] ? <Medal badge={badgesOf(a)[0]} size={44} className="shrink-0" /> : <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${a.kind === 'session' ? 'bg-turf' : a.kind === 'checkin' ? 'bg-ink' : a.kind === 'message' ? 'bg-muted' : a.kind === 'badge' ? 'bg-gold' : 'bg-volt ring-1 ring-ink'}`} />}
          <div className="min-w-0 flex-1 basis-60">
            <p className="text-sm">
              <Link href={`/app/athletes/view?id=${a.athleteId}`} className="font-semibold hover:underline hover:underline-offset-4">{a.athlete}</Link>{' '}
              {a.kind === 'session' && <>{tx('finished')} <span className="font-medium">{tx(a.what)}</span></>}
              {a.kind === 'checkin' && tx('sent the weekly check-in')}
              {a.kind === 'message' && tx('sent a message')}
              {a.kind === 'client' && tx('became your client')}
              {a.kind === 'badge' && <>{tx(badgesOf(a).length === 1 ? 'earned the badge' : 'earned the badges')} <span className="font-medium">{badgesOf(a).map((b) => tx(b.name)).join(', ')}</span></>}
            </p>
            {a.kind === 'badge' && <p className="mt-0.5 text-sm text-muted">{badgesOf(a).map((b) => tx(b.note)).join(' ')}</p>}
            {a.kind === 'message' && <p className="mt-0.5 truncate text-sm text-muted">{tx(a.what)}</p>}
            {a.kind === 'session' && (a.feel || a.pain) && (
              <p className="mt-0.5 text-xs text-muted">
                {a.feel ? tx('Felt {f}', { f: tx(FEELING_LABEL[a.feel - 1] ?? '').toLowerCase() }) : ''}{a.feel && a.pain ? ' · ' : ''}
                {a.pain && <span className="font-semibold text-danger">{tx('reported pain')}</span>}
              </p>
            )}
          </div>
          <span className="text-xs text-muted">{ago(a.at, tx)}</span>
          {a.kind === 'badge' ? <Congratulate a={a} /> : <Link href={a.href} className="btn btn-quiet min-h-9 px-3 text-sm">
            {a.kind === 'session' ? tx('View session') : a.kind === 'checkin' ? (a.what === 'to review' ? tx('Review') : tx('Open')) : a.kind === 'message' ? tx('Reply') : tx('Open client')}
          </Link>}
        </li>
      ))}
    </ol>
  );
}

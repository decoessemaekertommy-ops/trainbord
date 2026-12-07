'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useState } from 'react';
import { Thread } from '@/components/thread';
import { type AthleteOption, myAthletes } from '@/lib/data';
import { supabase, userId } from '@/lib/supabase';

export default function Page() {
  return <Suspense fallback={<p className="text-muted">Loading messages…</p>}><Messages /></Suspense>;
}

function Messages() {
  const active = useSearchParams().get('c');
  const [threads, setThreads] = useState<(AthleteOption & { unread: number; last?: string })[] | null>(null);

  const [v, setV] = useState(0);
  const bump = useCallback(() => setV((x) => x + 1), []);
  useEffect(() => {
    let live = true;
    (async () => {
    const [list, me] = await Promise.all([myAthletes(), userId()]);
    const { data } = await supabase.from('messages').select('coach_athlete_id, sender_id, read_at, created_at')
      .in('coach_athlete_id', list.map((a) => a.link)).order('created_at', { ascending: false }).limit(1000);
    if (!live) return;
    setThreads(list.map((a) => {
      const mine = (data ?? []).filter((m) => m.coach_athlete_id === a.link);
      return { ...a, last: mine[0]?.created_at, unread: mine.filter((m) => m.sender_id !== me && !m.read_at).length };
    }).sort((x, y) => (y.last ?? '').localeCompare(x.last ?? '')));
    })();
    return () => { live = false; };
  }, [v]);

  const current = threads?.find((t) => t.link === active);
  return (
    <>
      <title>Messages · Trainbord</title>
      <h1 className="text-[clamp(40px,5vw,56px)]">Messages</h1>
      <div className="mt-8 grid min-h-[60dvh] overflow-hidden rounded-lg border border-line md:grid-cols-[260px_1fr]">
        <nav aria-label="Conversations" className={`border-line bg-surface md:border-r ${current ? 'max-md:hidden' : ''}`}>
          {!threads ? <p className="p-4 text-muted">Loading…</p> : !threads.length ? (
            <p className="p-4 text-sm text-muted">Add an athlete to start a conversation. <Link className="underline" href="/app/athletes">Go to athletes</Link></p>
          ) : (
            <ul>
              {threads.map((t) => (
                <li key={t.link}>
                  <Link href={`/app/messages?c=${t.link}`} aria-current={t.link === active ? 'page' : undefined}
                    className="flex min-h-14 items-center justify-between gap-3 border-b border-line px-4 hover:bg-raised aria-[current=page]:bg-raised">
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">{t.name}</span>
                      <span className="block text-xs text-muted">{t.last ? new Date(t.last).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : 'No messages yet'}</span>
                    </span>
                    {t.unread > 0 && <span className="grid min-w-6 place-items-center rounded-full bg-ember px-1.5 text-xs font-semibold text-surface" aria-label={`${t.unread} unread`}>{t.unread}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </nav>
        {current ? <Thread key={current.link} link={current.link} name={current.name} onRead={bump} back="/app/messages" />
          : <p className="grid place-items-center p-8 text-muted max-md:hidden">Choose an athlete to read and send messages.</p>}
      </div>
    </>
  );
}

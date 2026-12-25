'use client';
import { useT, dateLocale } from '@/lib/i18n';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useState } from 'react';
import { MessageTools } from '@/components/message-tools';
import { Thread } from '@/components/thread';
import { type AthleteOption, myAthletes } from '@/lib/data';
import { type MyCoach, myCoaches } from '@/lib/my-coaches';
import { useRole } from '@/lib/role';
import { supabase, userId } from '@/lib/supabase';

export default function Page() {
  const tx = useT();
  return <Suspense fallback={<p className="text-muted">{tx('Loading messages…')}</p>}><ByRole /></Suspense>;
}

function ByRole() { return useRole() === 'coach' ? <Messages /> : <Mine />; }

/** The client's side: straight into the conversation with their coach. */
function Mine() {
  const tx = useT();
  const asked = useSearchParams().get('c');
  const [list, setList] = useState<MyCoach[] | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let live = true;
    myCoaches().then((l) => { if (live) setList(l); }).catch(() => { if (live) setError(true); });
    return () => { live = false; };
  }, []);
  const read = useCallback(() => { window.dispatchEvent(new Event('tb-messages-read')); }, []);
  const now = list?.find((c) => c.link === asked) ?? list?.[0];
  return (
    <>
      <title>{tx('Messages · Trainbord')}</title>
      <h1 className="text-[clamp(40px,5vw,56px)]">{tx('Messages')}</h1>
      {error ? <p role="alert" className="mt-4 text-danger">{tx('Messages could not be loaded.')}</p> : !list ? <p className="mt-4 text-muted">{tx('Loading…')}</p> : !now ? (
        <section className="mt-6 max-w-xl rounded-lg border border-line bg-surface p-5">
          <h2 className="text-[28px]">{tx('Your coach')}</h2>
          <p className="mt-2 text-muted">{tx('Training with a coach? Open the invite link they sent you, or enter their code: check-ins and messages then appear here, and every week of your program opens.')}</p>
          <Link href="/app/settings#gyms" className="btn btn-quiet mt-4">{tx('Enter a code from your coach')}</Link>
        </section>
      ) : (
        <>
          {list.length > 1 && (
            <nav aria-label={tx('Conversations')} className="mt-4 flex flex-wrap gap-2">
              {list.map((c) => <Link key={c.link} href={`/app/messages?c=${c.link}`} aria-current={c.link === now.link ? 'page' : undefined} className="btn btn-quiet min-h-10 px-3 text-sm aria-[current=page]:border-ink aria-[current=page]:bg-raised">{c.name}</Link>)}
            </nav>
          )}
          <div className="mt-6 max-w-3xl overflow-hidden rounded-lg border border-line">
            <Thread key={now.link} link={now.link} name={now.name} onRead={read} empty={tx('No messages yet. Ask {name} anything here.', { name: now.name.split(' ')[0] })} />
          </div>
        </>
      )}
    </>
  );
}

function Messages() {
  const tx = useT();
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
      <title>{tx('Messages · Trainbord')}</title>
      <h1 className="text-[clamp(40px,5vw,56px)]">{tx('Messages')}</h1>
      <div className={current ? 'max-md:hidden' : ''}><MessageTools onSent={bump} /></div>
      <div className="mt-6 grid min-h-[60dvh] overflow-hidden rounded-lg border border-line md:grid-cols-[260px_1fr]">
        <nav aria-label={tx('Conversations')} className={`border-line bg-surface md:border-r ${current ? 'max-md:hidden' : ''}`}>
          {!threads ? <p className="p-4 text-muted">{tx('Loading…')}</p> : !threads.length ? (
            <p className="p-4 text-sm text-muted">{tx('Add an athlete to start a conversation.')}{' '}<Link className="underline" href="/app/athletes">{tx('Go to athletes')}</Link></p>
          ) : (
            <ul>
              {threads.map((t) => (
                <li key={t.link}>
                  <Link href={`/app/messages?c=${t.link}`} aria-current={t.link === active ? 'page' : undefined}
                    className="flex min-h-14 items-center justify-between gap-3 border-b border-line px-4 hover:bg-raised aria-[current=page]:bg-raised">
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">{t.name}</span>
                      <span className="block text-xs text-muted">{t.last ? new Date(t.last).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short' }) : tx('No messages yet')}</span>
                    </span>
                    {t.unread > 0 && <span className="grid min-w-6 place-items-center rounded-full bg-ember px-1.5 text-xs font-semibold text-surface" aria-label={`${t.unread} unread`}>{t.unread}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </nav>
        {current ? <Thread key={current.link} link={current.link} name={current.name} onRead={bump} back="/app/messages" />
          : <p className="grid place-items-center p-8 text-muted max-md:hidden">{tx('Choose an athlete to read and send messages.')}</p>}
      </div>
    </>
  );
}

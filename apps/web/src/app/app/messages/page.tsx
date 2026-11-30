'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { type AthleteOption, myAthletes } from '@/lib/data';
import { supabase, userId } from '@/lib/supabase';

type Msg = { id: string; sender_id: string | null; body: string; created_at: string; read_at: string | null };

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
                    {t.unread > 0 && <span className="grid min-w-6 place-items-center rounded-full bg-ember px-1.5 text-xs font-semibold text-white" aria-label={`${t.unread} unread`}>{t.unread}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </nav>
        {current ? <Thread key={current.link} link={current.link} name={current.name} onRead={bump} />
          : <p className="grid place-items-center p-8 text-muted max-md:hidden">Choose an athlete to read and send messages.</p>}
      </div>
    </>
  );
}

function Thread({ link, name, onRead }: { link: string; name: string; onRead: () => void }) {
  const [me, setMe] = useState('');
  const [msgs, setMsgs] = useState<Msg[] | null>(null);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const end = useRef<HTMLDivElement>(null);

  const [tick, setTick] = useState(0);
  const load = () => setTick((x) => x + 1);

  useEffect(() => {
    let live = true;
    (async () => {
      const uid = await userId();
      const { data, error } = await supabase.from('messages').select('id, sender_id, body, created_at, read_at')
        .eq('coach_athlete_id', link).order('created_at').limit(500);
      if (!live) return;
      setMe(uid);
      if (error) return setError('Messages could not be loaded.');
      setMsgs(data);
      const unread = data.filter((m) => m.sender_id !== uid && !m.read_at).map((m) => m.id);
      if (unread.length) { await supabase.from('messages').update({ read_at: new Date().toISOString() }).in('id', unread); onRead(); }
    })();
    return () => { live = false; };
  }, [link, tick, onRead]);

  // new messages from the athlete arrive live
  useEffect(() => {
    const ch = supabase.channel(`messages-${link}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `coach_athlete_id=eq.${link}` }, () => setTick((x) => x + 1))
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [link]);
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [msgs]);

  async function send() {
    const body = text.trim();
    if (!body) return;
    setText(''); setError('');
    const { error } = await supabase.from('messages').insert({ coach_athlete_id: link, sender_id: me, body });
    if (error) { setText(body); return setError('Not sent. Try again.'); }
    load();
  }

  return (
    <section aria-label={`Conversation with ${name}`} className="flex max-h-[70dvh] min-h-[60dvh] flex-col">
      <header className="flex items-center gap-3 border-b border-line px-5 py-3">
        <Link href="/app/messages" className="text-sm text-muted md:hidden">Back</Link>
        <p className="font-semibold">{name}</p>
      </header>
      <div className="flex-1 space-y-2 overflow-y-auto p-5">
        {msgs?.length === 0 && <p className="text-muted">No messages yet. Say hi, or send the plan for this week.</p>}
        {msgs?.map((m) => {
          const mine = m.sender_id === me;
          return (
            <div key={m.id} className={`flex ${mine ? 'justify-end' : ''}`}>
              <p className={`max-w-[75%] whitespace-pre-wrap rounded-lg px-4 py-2.5 ${mine ? 'bg-ember text-white' : 'bg-raised'}`}>
                {m.body}
                <span className={`mt-1 block text-[11px] ${mine ? 'text-white/70' : 'text-muted'}`}>
                  {new Date(m.created_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                  {mine && m.read_at ? ' · read' : ''}
                </span>
              </p>
            </div>
          );
        })}
        <div ref={end} />
      </div>
      <form action={send} className="flex gap-2 border-t border-line p-3">
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={1} maxLength={4000} aria-label={`Message to ${name}`} placeholder="Write a message"
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }}
          className="field flex-1 resize-none py-2.5" />
        <button className="btn btn-primary" disabled={!text.trim()}>Send</button>
      </form>
      {error && <p role="alert" className="px-4 pb-3 text-sm text-danger">{error}</p>}
    </section>
  );
}

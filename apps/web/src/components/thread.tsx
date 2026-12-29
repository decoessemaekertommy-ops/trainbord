'use client';
import { t as tr, useT, dateLocale } from '@/lib/i18n';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { supabase, userId } from '@/lib/supabase';
import { VoicePlayer, VoiceRecorder, canRecord, voiceOf } from '@/components/voice';
import { SubmitButton } from '@/components/submit-button';

type Msg = { id: string; sender_id: string | null; body: string; created_at: string; read_at: string | null; attachments?: unknown };

/** A question that Bella passes on: it waits in the message box, and the person sends it. */
const DRAFT = 'tb-draft';
export function leaveDraft(text: string) { try { sessionStorage.setItem(DRAFT, text); } catch { /* storage blocked: an empty box */ } }
function takeDraft(): string {
  try { return sessionStorage.getItem(DRAFT) ?? ''; } catch { return ''; }
}

/** One coach–athlete conversation: loads, marks read, updates live. */
export function Thread({ link, name, onRead, back, empty = 'No messages yet. Say hi, or send the plan for this week.' }: { link: string; name: string; onRead?: () => void; back?: string; empty?: string }) {
  const tx = useT();
  const [me, setMe] = useState('');
  const [msgs, setMsgs] = useState<Msg[] | null>(null);
  const [text, setText] = useState(takeDraft);
  const [error, setError] = useState('');
  const [talking, setTalking] = useState(false);   // recording, or listening back
  const end = useRef<HTMLDivElement>(null);

  const [tick, setTick] = useState(0);
  const load = () => setTick((x) => x + 1);

  useEffect(() => {
    let live = true;
    (async () => {
      const uid = await userId();
      const { data, error } = await supabase.from('messages').select('id, sender_id, body, created_at, read_at, attachments')
        .eq('coach_athlete_id', link).order('created_at', { ascending: false }).limit(500);
      if (!live) return;
      setMe(uid);
      if (error) return setError(tr('Messages could not be loaded.'));
      setMsgs([...data].reverse());   // the newest 500, oldest on top
      const unread = data.filter((m) => m.sender_id !== uid && !m.read_at).map((m) => m.id);
      if (unread.length) { await supabase.from('messages').update({ read_at: new Date().toISOString() }).in('id', unread); await supabase.rpc('mark_notifications_read', { p_kind_prefix: 'message' }); onRead?.(); }
    })();
    return () => { live = false; };
  }, [link, tick, onRead]);

  // new messages from the other side arrive live
  useEffect(() => {
    const ch = supabase.channel(`messages-${link}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `coach_athlete_id=eq.${link}` }, () => setTick((x) => x + 1))
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [link]);
  // keep the newest message in view by scrolling the message list only, never the page around it
  useEffect(() => { const box = end.current?.parentElement; if (box) box.scrollTop = box.scrollHeight; }, [msgs]);

  async function send() {
    const body = text.trim();
    if (!body) return;
    setText(''); setError('');
    try { sessionStorage.removeItem(DRAFT); } catch { /* nothing kept */ }
    const { error } = await supabase.from('messages').insert({ coach_athlete_id: link, sender_id: me, body });
    if (error) { setText(body); return setError(tx('Not sent. Try again.')); }
    load();
  }

  return (
    <section aria-label={tr('Conversation with {n}', { n: name })} className="flex max-h-[70dvh] min-h-[60dvh] flex-col">
      <header className="flex items-center gap-3 border-b border-line px-5 py-3">
        {back && <Link href={back} className="text-sm text-muted md:hidden">{tx('Back')}</Link>}
        <p className="font-semibold">{name}</p>
      </header>
      <div className="flex-1 space-y-2 overflow-y-auto p-5">
        {msgs?.length === 0 && <p className="text-muted">{tx(empty)}</p>}
        {msgs?.map((m) => {
          const mine = m.sender_id === me, voice = voiceOf(m.attachments);
          return (
            <div key={m.id} className={`flex ${mine ? 'justify-end' : ''}`}>
              <p className={`max-w-[75%] whitespace-pre-wrap rounded-lg px-4 py-2.5 ${mine ? 'bg-ember text-surface' : 'bg-raised'}`}>
                {voice ? <VoicePlayer v={voice} mine={mine} /> : m.body}
                <span className={`mt-1 block text-[11px] ${mine ? 'text-surface/70' : 'text-muted'}`}>
                  {new Date(m.created_at).toLocaleString(dateLocale(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                  {mine && m.read_at ? tx(' · read') : ''}
                </span>
              </p>
            </div>
          );
        })}
        <div ref={end} />
      </div>
      <form action={send} className="flex items-end gap-2 border-t border-line p-3">
        {canRecord() && !text.trim() && <VoiceRecorder link={link} onSent={load} onError={setError} onBusy={setTalking} />}
        {!talking && <><textarea value={text} onChange={(e) => setText(e.target.value)} rows={text.length > 34 || text.includes("\n") ? Math.min(7, Math.ceil(text.length / 26) + text.split("\n").length - 1) : 1} maxLength={4000} aria-label={tr('Message to {n}', { n: name })} placeholder={tx('Write a message')}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }}
          className="field flex-1 resize-none py-2.5" />
        {(!!text.trim() || !canRecord()) && <SubmitButton className="btn btn-primary" disabled={!text.trim()}>{tx('Send')}</SubmitButton>}</>}
      </form>
      {error && <p role="alert" className="px-4 pb-3 text-sm text-danger">{error}</p>}
    </section>
  );
}

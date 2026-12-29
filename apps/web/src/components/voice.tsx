'use client';
// Voice messages in a conversation: record up to two minutes, listen back, then send. The microphone is only on while you
// record. The file sits in a private bucket that only the two sides of the conversation can open.
import { useEffect, useRef, useState } from 'react';
import { useT } from '@/lib/i18n';
import { supabase, userId } from '@/lib/supabase';

const BUCKET = 'voice-messages', MAX = 120;
export type Voice = { type: 'voice'; path: string; seconds: number };
export const voiceOf = (a: unknown): Voice | null => { const x = Array.isArray(a) ? (a[0] as Voice | undefined) : undefined; return x?.type === 'voice' && typeof x.path === 'string' ? x : null; };
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const canRecord = () => typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;

export async function removeMyVoices() {
  const me = await userId(), { data } = await supabase.from('messages').select('attachments').eq('sender_id', me).neq('attachments', '[]').limit(1000);
  const paths = (data ?? []).map((m) => voiceOf(m.attachments)?.path).filter(Boolean) as string[];
  if (paths.length) await supabase.storage.from(BUCKET).remove(paths);
}

export function VoicePlayer({ v, mine }: { v: Voice; mine: boolean }) {
  const tx = useT(), el = useRef<HTMLAudioElement>(null), [url, setUrl] = useState(''), [on, setOn] = useState(false), [at, setAt] = useState(0), [bad, setBad] = useState(false);
  async function toggle() {
    const a = el.current; if (!a) return;
    if (on) return a.pause();
    try {
      if (!url) { const { data } = await supabase.storage.from(BUCKET).createSignedUrl(v.path, 3600); if (!data) return setBad(true); setUrl(data.signedUrl); a.src = data.signedUrl; }
      await a.play();
    } catch { setBad(true); }
  }
  return (
    <span className="flex min-w-48 items-center gap-3">
      <audio ref={el} preload="none" onPlay={() => { setOn(true); setBad(false); }} onPause={() => setOn(false)} onEnded={() => { setOn(false); setAt(0); }} onTimeUpdate={(e) => setAt(e.currentTarget.currentTime)} onError={() => { if (url) setBad(true); }} />
      <button type="button" onClick={toggle} aria-label={on ? tx('Pause') : tx('Play voice message')} className={`grid size-10 shrink-0 place-items-center rounded-full ${mine ? 'bg-surface text-ink' : 'bg-ink text-surface'}`}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">{on ? <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" /> : <path d="M8 5v14l11-7z" />}</svg></button>
      <span className="flex-1"><span className={`block h-1 overflow-hidden rounded-full ${mine ? 'bg-surface/25' : 'bg-line'}`}><span className="block h-full bg-gold" style={{ width: `${Math.min(100, (at / v.seconds) * 100)}%` }} /></span>
        <span className="mt-1 block text-xs tabular-nums opacity-70">{bad ? tx('This recording cannot be played here.') : clock(on || at ? at : v.seconds)}</span></span>
    </span>
  );
}

const TYPES = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus'];
export function VoiceRecorder({ link, onSent, onError, onBusy }: { link: string; onSent: () => void; onError: (m: string) => void; onBusy: (on: boolean) => void }) {
  const tx = useT(), rec = useRef<MediaRecorder | null>(null), began = useRef(0), keep = useRef(true);
  const [state, setState] = useState<'idle' | 'on' | 'ready' | 'sending'>('idle'), [sec, setSec] = useState(0), [take, setTake] = useState<{ blob: Blob; url: string; type: string } | null>(null);
  useEffect(() => () => { if (take) URL.revokeObjectURL(take.url); }, [take]);
  useEffect(() => () => { keep.current = false; if (rec.current?.state === 'recording') rec.current.stop(); }, []);
  useEffect(() => {
    if (state !== 'on') return;
    const t = setInterval(() => { const s = (Date.now() - began.current) / 1000; setSec(s); if (s >= MAX) rec.current?.stop(); }, 200);
    return () => clearInterval(t);
  }, [state]);
  async function start() {
    onError('');
    let stream: MediaStream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { return onError(tx('The microphone is not allowed. Turn it on for Trainbord in the settings of your phone or browser.')); }
    const type = TYPES.find((x) => MediaRecorder.isTypeSupported(x)), r = new MediaRecorder(stream, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: 48000 }), parts: Blob[] = [];
    r.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
    r.onstop = () => {
      stream.getTracks().forEach((x) => x.stop());
      if (!keep.current) return;
      const base = (r.mimeType || type || 'audio/webm').split(';')[0], blob = new Blob(parts, { type: base });
      setSec(Math.min(MAX, Math.max(1, Math.round((Date.now() - began.current) / 1000))));
      if (!blob.size) { setState('idle'); onBusy(false); return; }
      setTake({ blob, url: URL.createObjectURL(blob), type: base }); setState('ready');
    };
    keep.current = true; rec.current = r; began.current = Date.now(); setSec(0); r.start(1000); setState('on'); onBusy(true);
  }
  const drop = () => { setTake(null); setState('idle'); onBusy(false); };
  async function send() {
    if (!take) return;
    setState('sending'); onError('');
    const me = await userId(), ext = take.type === 'audio/mp4' ? 'm4a' : take.type === 'audio/ogg' ? 'ogg' : 'webm', path = `${link}/${me}/${crypto.randomUUID()}.${ext}`;
    const up = await supabase.storage.from(BUCKET).upload(path, take.blob, { contentType: take.type });
    if (up.error) { setState('ready'); return onError(tx('Not sent. Try again.')); }
    const { error } = await supabase.from('messages').insert({ coach_athlete_id: link, sender_id: me, body: tx('Voice message'), attachments: [{ type: 'voice', path, seconds: Math.max(1, Math.round(sec)) }] });
    if (error) { await supabase.storage.from(BUCKET).remove([path]); setState('ready'); return onError(tx('Not sent. Try again.')); }
    drop(); onSent();
  }
  if (state === 'idle') return (
    <button type="button" onClick={start} aria-label={tx('Record a voice message')} title={tx('Record a voice message')} className="btn btn-quiet px-3.5">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" /></svg></button>
  );
  return (
    <div className="flex flex-1 flex-wrap items-center gap-2">
      {state === 'on' ? <>
        <span className="size-2.5 animate-pulse rounded-full bg-danger" aria-hidden="true" /><span role="timer" className="flex-1 tabular-nums">{tx('Recording')} {clock(sec)} <span className="text-muted">/ {clock(MAX)}</span></span>
        <button type="button" onClick={() => rec.current?.stop()} className="btn btn-primary">{tx('Stop')}</button>
      </> : <>
        {/* eslint-disable-next-line jsx-a11y/media-has-caption -- the person's own recording */}
        <audio src={take?.url} controls className="h-11 w-full" />
        <button type="button" onClick={drop} disabled={state === 'sending'} className="btn btn-quiet flex-1">{tx('Delete')}</button>
        <button type="button" onClick={send} disabled={state === 'sending'} className="btn btn-primary flex-1">{state === 'sending' ? tx('Sending…') : tx('Send')}</button>
      </>}
    </div>
  );
}

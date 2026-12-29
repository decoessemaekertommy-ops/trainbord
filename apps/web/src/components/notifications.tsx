'use client';
// The bell: everything the app wanted to tell somebody, newest first. The notices themselves are written by the database
// (a message, homework, a badge, a class). A dot shows what came in since the bell was last opened on this device.
import { BellIcon } from '@/components/icons';
import { Modal } from '@/components/modal';
import { readLasting, recent, writeLasting } from '@/lib/cache';
import { friendly } from '@/lib/errors';
import { inApp } from '@/lib/health';
import { dateLocale, useT } from '@/lib/i18n';
import { type PushState, pushState, turnOff, turnOn } from '@/lib/push';
import { supabase } from '@/lib/supabase';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

type Notice = { id: string; kind: string; title: string; body: string; url: string; created_at: string; read_at: string | null };
const SEEN = 'bell-seen', EVENT = 'tb-bell';
const fresh = (n: Notice, seen: string) => !n.read_at && n.created_at > seen;

/** The newest notices, and how many are new; asked again on every page and each minute. */
function useNotices(path: string) {
  const [list, setList] = useState<Notice[] | null>(null), [seen, setSeen] = useState(''), [failed, setFailed] = useState(false);
  const load = useCallback(async (ms = 8_000) => {
    const { data, error } = await recent('notices', ms, async () => await supabase.from('notifications').select('id, kind, title, body, url, created_at, read_at').order('created_at', { ascending: false }).limit(50));   // the bell stands in the bar and in the sidebar: one request for both
    setSeen(readLasting<string>(SEEN) ?? ''); setFailed(!!error);
    if (!error) setList(data as Notice[]);
  }, []);
  useEffect(() => {
    const run = () => { if (!document.hidden) load().catch(() => setFailed(true)); };
    const first = setTimeout(run, 0), t = setInterval(run, 60_000);
    const now = () => { load(300).catch(() => setFailed(true)); };   // something was just read
    window.addEventListener(EVENT, now); document.addEventListener('visibilitychange', run);
    return () => { clearTimeout(first); clearInterval(t); window.removeEventListener(EVENT, now); document.removeEventListener('visibilitychange', run); };
  }, [load, path]);
  return { list, seen, failed, count: (list ?? []).filter((n) => fresh(n, seen)).length };
}

export function NotificationBell({ coach, place }: { coach: boolean; place: 'bar' | 'side' }) {
  const tx = useT(), path = usePathname(), { list, seen, failed, count } = useNotices(path), [open, setOpen] = useState(false);
  const label = count ? (count === 1 ? tx('Notifications, 1 new') : tx('Notifications, {n} new', { n: count })) : tx('Notifications');
  const dot = count > 0 && <span aria-hidden="true" className="absolute -right-1.5 -top-1.5 flex min-w-4.5 items-center justify-center rounded-full bg-danger px-1 text-[10.5px] font-semibold leading-[18px] text-white tabular-nums">{count > 9 ? '9+' : count}</span>;
  return (
    <>
      {place === 'bar'
        ? <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-label={label} className="flex size-11 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:text-ink"><span className="relative"><BellIcon size={22} />{dot}</span></button>
        : <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-label={label} title={label} className="mt-1 flex min-h-10 w-full items-center gap-3 rounded-md px-3 text-[15px] text-muted transition-colors hover:bg-raised hover:text-ink max-lg:justify-center"><span className="relative"><BellIcon size={18} />{dot}</span><span className="max-lg:hidden">{tx('Notifications')}</span></button>}
      {open && createPortal(<Panel coach={coach} list={list} seen={seen} failed={failed} onClose={() => setOpen(false)} />, document.body)}{/* outside the black bar, so it has the colours of the page */}
    </>
  );
}

function when(iso: string, tx: ReturnType<typeof useT>) {
  const d = new Date(iso), min = Math.round((Date.now() - d.getTime()) / 60e3);
  if (min < 1) return tx('just now');
  if (min < 60) return tx('{n} min ago', { n: min });
  const time = d.toLocaleTimeString(dateLocale(), { hour: '2-digit', minute: '2-digit' });
  return d.toDateString() === new Date().toDateString() ? time : `${d.toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short' })}, ${time}`;
}

function Panel({ coach, list, seen, failed, onClose }: { coach: boolean; list: Notice[] | null; seen: string; failed: boolean; onClose: () => void }) {
  const tx = useT(), [was] = useState(seen);   // what is new stays marked while the panel is open
  useEffect(() => {
    if (!list) return;
    writeLasting(SEEN, list[0]?.created_at ?? new Date().toISOString());
    // read on every device; a badge stays open for the coach, who can still congratulate
    const kinds = [...new Set(list.filter((n) => !n.read_at && !(coach && n.kind === 'badge')).map((n) => n.kind))];
    Promise.all(kinds.map((k) => supabase.rpc('mark_notifications_read', { p_kind_prefix: k }))).then(() => window.dispatchEvent(new Event(EVENT))).catch(() => { /* next time */ });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when it opens
  }, [!!list]);
  const [marked] = useState(() => new Set((list ?? []).filter((n) => fresh(n, was)).map((n) => n.id)));
  return (
    <Modal title={tx('Notifications')} onClose={onClose}>
      {!list ? <p className={failed ? 'text-danger' : 'text-muted'}>{failed ? tx('Your notifications could not be loaded. Check your connection and try again.') : tx('Loading…')}</p>
        : !list.length ? <p className="rounded-md border border-dashed border-line px-4 py-8 text-center text-muted">{coach ? tx('Nothing yet. Here you see messages from clients, new clients, badges they earn and bookings for your classes.') : tx('Nothing yet. Here you see messages and homework from your coach, badges you earn and your class bookings.')}</p>
          : <ul className="-mx-2 divide-y divide-line">{list.map((n) => {
            const inner = <><span aria-hidden="true" className={`mt-2 size-2 shrink-0 rounded-full ${marked.has(n.id) ? 'bg-gold' : 'bg-transparent'}`} />
              <span className="min-w-0 flex-1"><span className={`block ${marked.has(n.id) ? 'font-semibold' : 'font-medium'}`}>{n.title}{marked.has(n.id) && <span className="sr-only"> ({tx('new')})</span>}</span>{n.body && <span className="block text-sm text-muted">{n.body}</span>}<span className="mt-0.5 block text-xs text-muted">{when(n.created_at, tx)}</span></span></>;
            return <li key={n.id}>{n.url.startsWith('/') ? <Link href={n.url} onClick={onClose} className="flex gap-3 rounded-md px-2 py-3 hover:bg-raised">{inner}</Link> : <span className="flex gap-3 px-2 py-3">{inner}</span>}</li>;
          })}</ul>}
      <OnDevice coach={coach} onClose={onClose} />
    </Modal>
  );
}

/** Also a sound on this phone or computer, when the app is closed. */
function OnDevice({ coach, onClose }: { coach: boolean; onClose: () => void }) {
  const tx = useT(), [state, setState] = useState<PushState | null>(null), [busy, setBusy] = useState(false), [error, setError] = useState('');
  useEffect(() => { let live = true; if (!inApp()) pushState().then((s) => { if (live) setState(s); }).catch(() => {}); return () => { live = false; }; }, []);
  async function set(to: 'on' | 'off') { setBusy(true); setError(''); try { await (to === 'on' ? turnOn : turnOff)(); setState(to); } catch (e) { setError(friendly(e)); } setBusy(false); }
  return (
    <div className="mt-5 border-t border-line pt-4 text-sm">
      {state === 'off' && <><p>{tx('Also get them when the app is closed?')}</p><button type="button" onClick={() => set('on')} disabled={busy} className="btn btn-primary mt-3 w-full">{busy ? tx('Turning on…') : tx('Turn on notifications')}</button></>}
      {state === 'on' && <p className="text-muted">{tx('Notifications are on for this device.')} <button type="button" onClick={() => set('off')} disabled={busy} className="min-h-9 underline underline-offset-4">{tx('Turn off')}</button></p>}
      {state === 'blocked' && <p className="text-muted">{tx('Notifications are blocked for this site. Allow them in your browser or phone settings, then reload this page.')}</p>}
      {error && <p role="alert" className="mt-2 text-danger">{error}</p>}
      {!coach && <Link href="/app/settings#reminders" onClick={onClose} className="mt-3 inline-block min-h-9 underline underline-offset-4">{tx('Choose which reminders you get')}</Link>}
    </div>
  );
}

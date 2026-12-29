'use client';
import { useGenie, useReach } from '@/components/motion';
import { useT } from '@/lib/i18n';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useCompanies } from '@/lib/company';
import { myAthletes } from '@/lib/data';
import { readLasting, writeLasting, recent } from '@/lib/cache';
import { myCoaches } from '@/lib/my-coaches';
import type { Role } from '@/lib/role';
import { supabase, userId } from '@/lib/supabase';
import { XIcon } from '@/components/icons';

const items: { href: string; label: string; athlete?: boolean; coach?: boolean }[] = [
  { href: '/app', label: 'Home', athlete: true },
  { href: '/app/athletes', label: 'Athletes' },
  { href: '/app/calendar', label: 'Calendar', athlete: true },
  { href: '/app/programs', label: 'Programs', athlete: true, coach: false },   // the catalogue; coaches find programs in the Library
  { href: '/app/progress', label: 'Progress', athlete: true, coach: false },
  { href: '/app/library', label: 'Library' },   // exercises and programs
  { href: '/app/check-ins', label: 'Check-ins' },
  { href: '/app/messages', label: 'Messages' },
  { href: '/app/nutrition', label: 'Nutrition', athlete: true },
  { href: '/app/generator', label: 'Generator' },
  { href: '/app/team', label: 'Team' },
  { href: '/app/settings', label: 'Settings', athlete: true },
];

export function Nav({ role }: { role: Role }) {
  const tx = useT();
  const path = usePathname().replace(/\/$/, '');
  const { platformAdmin } = useCompanies();
  const list = platformAdmin && role === 'coach' ? [...items.slice(0, -1), { href: '/app/admin', label: 'Platform' }, items[items.length - 1]] : items;
  return (
    // on a phone the tab bar at the bottom takes over
    <ul className="flex gap-1 text-[15px] max-lg:hidden lg:flex-col">
      {list.filter((i) => (role === 'coach' && i.coach !== false) || (role === 'athlete' && i.athlete)).map((i) => (
        <li key={i.href}>
          <Link href={i.href} aria-current={(i.href === '/app' ? path === '/app' : path.startsWith(i.href) || (i.href === '/app/library' && path.startsWith('/app/programs'))) ? 'page' : undefined}
            className="relative flex min-h-10 items-center whitespace-nowrap rounded-md px-3 text-[15px] text-muted transition-colors hover:text-ink aria-[current=page]:bg-raised aria-[current=page]:text-ink aria-[current=page]:before:absolute aria-[current=page]:before:inset-y-2.5 aria-[current=page]:before:left-0 aria-[current=page]:before:w-px aria-[current=page]:before:bg-gold">
            {tx(i.label)}
          </Link>
        </li>
      ))}
    </ul>
  );
}

// ── athlete tab bar (phones) ─────────────────────────────────────────────────────────────────────────────
// Home first (where the app opens), then the places athletes go most. Always at hand, also after scrolling.
const icon = { width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true };
const TABS: { href: string; label: string; icon: React.ReactNode; count?: 'unread' }[] = [
  { href: '/app', label: 'Home', icon: <svg {...icon}><path d="M3.5 10.5 12 3.5l8.5 7" /><path d="M5.5 9v10.5a1 1 0 0 0 1 1H10v-6h4v6h3.5a1 1 0 0 0 1-1V9" /></svg> },
  { href: '/app/calendar', label: 'Calendar', icon: <svg {...icon}><rect x="3.5" y="5" width="17" height="15.5" rx="2.5" /><path d="M3.5 10h17M8 3v4M16 3v4" /><path d="M8 14h2M14 14h2M8 17.5h2" /></svg> },
  { href: '/app/progress', label: 'Progress', icon: <svg {...icon}><path d="M4 20V4" /><path d="M4 20h16" /><path d="m7.5 15 4-4.5 3 3L20 7" /><path d="M16 7h4v4" /></svg> },
  { href: '/app/nutrition', label: 'Nutrition', icon: <svg {...icon}><path d="M12 7.5c-1.4-1.3-3.6-1.8-5.3-.6-2.2 1.6-2.2 5.3-.6 8.4 1.2 2.4 3 4.3 4.6 4.3.6 0 .9-.3 1.3-.3s.7.3 1.3.3c1.6 0 3.4-1.9 4.6-4.3 1.6-3.1 1.6-6.8-.6-8.4-1.7-1.2-3.9-.7-5.3.6Z" /><path d="M12 7.5c0-2 1-3.6 3-4.5" /></svg> },
  { href: '/app/messages', label: 'Messages', count: 'unread', icon: <svg {...icon}><path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v10a1.5 1.5 0 0 1-1.5 1.5H9l-5 4V5.5Z" /><path d="M8 9h8M8 12.5h5" /></svg> },
];

const I = {
  athletes: <svg {...icon}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5" /><path d="M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.8c2 .6 3.2 2.3 3.5 5.2" /></svg>,
  messages: <svg {...icon}><path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v10a1.5 1.5 0 0 1-1.5 1.5H9l-5 4V5.5Z" /><path d="M8 9h8M8 12.5h5" /></svg>,
  more: <svg {...icon}><rect x="4" y="4" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" /></svg>,
  classes: <svg {...icon}><circle cx="7" cy="7.5" r="2.5" /><circle cx="17" cy="7.5" r="2.5" /><circle cx="12" cy="12" r="2.5" /><path d="M3 19c.4-2.5 2-4 4-4M21 19c-.4-2.5-2-4-4-4M7.5 21c.5-2.8 2.2-4.5 4.5-4.5s4 1.7 4.5 4.5" /></svg>,
  library: <svg {...icon}><rect x="3.5" y="4" width="4" height="16" rx="1" /><rect x="9.5" y="4" width="4" height="16" rx="1" /><path d="m15.2 5.6 3.7-.9 3 14.6-3.7.9z" /><path d="M3.5 8h4M9.5 8h4" /></svg>,
  checkins: <svg {...icon}><rect x="4" y="4" width="16" height="16" rx="3" /><path d="m8.5 12.5 2.5 2.5 4.5-5.5" /></svg>,
  generator: <svg {...icon}><path d="M12 3.5 13.8 9l5.7 1.8-5.7 1.8L12 18.2l-1.8-5.6-5.7-1.8L10.2 9 12 3.5Z" /><path d="M19 3v3M17.5 4.5h3M5 17v3M3.5 18.5h3" /></svg>,
};
/** A phone tab by its route, never by position: removing a tab must not shift what the others point to. */
const tab = (href: string) => TABS.find((t) => t.href === href)!;
type Tab = { href: string; label: string; icon: React.ReactNode; count?: 'unread' };
const COACH_TABS: Tab[] = [
  tab('/app'),
  { href: '/app/athletes', label: 'Athletes', icon: I.athletes },
  tab('/app/calendar'),
  { href: '/app/library', label: 'Library', icon: I.library },
];
/** The coach's other pages, in the More sheet. */
const COACH_MORE: { href: string; label: string; icon: React.ReactNode; count?: 'checkIns' | 'unread' }[] = [
  { href: '/app/messages', label: 'Messages', icon: I.messages, count: 'unread' },
  { href: '/app/check-ins', label: 'Check-ins', icon: I.checkins, count: 'checkIns' },
  { href: '/app/generator', label: 'Generator', icon: I.generator },
  { href: '/app/team', label: 'Team', icon: I.athletes },
  tab('/app/nutrition'),
];

/** Unread messages and check-ins to review, for the coach's badges; refreshed on every page change and each minute. */
export function useCoachCounts(on: boolean, path: string) {
  const [c, setC] = useState({ unread: 0, checkIns: 0 });
  useEffect(() => {
    if (!on) return;
    let live = true;
    const load = () => recent('coach-counts', 8_000, async () => {
      const me = await userId();
      const links = (await recent('badge-athletes', LINKS, myAthletes)).map((a) => a.link);
      const [m, k] = await Promise.all([
        links.length ? supabase.from('messages').select('id', { count: 'exact', head: true }).in('coach_athlete_id', links).neq('sender_id', me).is('read_at', null) : Promise.resolve({ count: 0 }),
        supabase.from('check_ins').select('id, coach_athletes!inner(coach_id)', { count: 'exact', head: true })
          .eq('coach_athletes.coach_id', me).not('submitted_at', 'is', null).is('reviewed_at', null),
      ]);
      return { unread: m.count ?? 0, checkIns: k.count ?? 0 };
    });
    const run = () => { if (!document.hidden) load().then((x) => { if (live) setC(x); }).catch(() => { /* badges are a bonus */ }); };
    run();
    const t = setInterval(run, 60_000);
    document.addEventListener('visibilitychange', run);
    return () => { live = false; clearInterval(t); document.removeEventListener('visibilitychange', run); };
  }, [on, path]);
  return c;
}
/** The sidebar and the tab bar both show badges and ask at the same moment: one request for both. Who your coaches or clients are hardly changes. */
const LINKS = 5 * 60_000;

/** With a coach or on their own, and the unread messages: it decides the last tab (Messages or Programs). */
export function useMyCoaching(on: boolean, path: string) {
  const [c, setC] = useState<{ unread: number; coached: boolean }>(() => ({ unread: 0, coached: readLasting<boolean>('coached') ?? false }));
  useEffect(() => {
    if (!on) return;
    let live = true;
    const load = (ms = 8_000) => recent('my-coaching', ms, async () => {
      const links = await recent('my-links', LINKS, myCoaches);
      const { count } = links.length ? await supabase.from('messages').select('id', { count: 'exact', head: true }).in('coach_athlete_id', links.map((l) => l.link)).neq('sender_id', await userId()).is('read_at', null) : { count: 0 };
      writeLasting('coached', links.length > 0);
      return { unread: count ?? 0, coached: links.length > 0 };
    });
    const show = (p: ReturnType<typeof load>) => { p.then((x) => { if (live) setC(x); }).catch(() => { /* a badge is a bonus */ }); };
    const run = () => { if (!document.hidden) show(load()); }, now = () => show(load(300));   // messages were just read
    run();
    const t = setInterval(run, 60_000);
    window.addEventListener('tb-messages-read', now); document.addEventListener('visibilitychange', run);
    return () => { live = false; clearInterval(t); window.removeEventListener('tb-messages-read', now); document.removeEventListener('visibilitychange', run); };
  }, [on, path]);
  return c;
}

const Badge = ({ n, label }: { n: number; label: string }) => (n > 0
  ? <span aria-label={`${n} ${label}`} className="absolute -right-1 -top-1 flex min-w-5 items-center justify-center rounded-full bg-danger px-1 text-[11px] font-semibold leading-5 text-white tabular-nums">{n > 99 ? '99+' : n}</span>
  : null);

// active tab: the icon and label turn white, with a small champagne mark beneath; no filled pill
const tabCls = 'group relative flex min-h-16 w-full flex-col items-center justify-center gap-1 text-[11px] font-medium tracking-[0.01em] text-muted transition-colors aria-[current=page]:text-ink aria-expanded:text-ink after:absolute after:bottom-2 after:h-px after:w-5 after:bg-gold after:opacity-0 after:transition-opacity aria-[current=page]:after:opacity-100';
const pill = 'relative flex h-7 w-10 items-center justify-center';

export function TabBar({ role }: { role: Role }) {
  const tx = useT();
  const path = usePathname().replace(/\/$/, '');
  const coach = role === 'coach';
  const own = useMyCoaching(!coach, path), all = useCoachCounts(coach, path);
  const counts = coach ? all : { unread: own.unread, checkIns: 0 };
  const [more, setMore] = useState(false), reach = useReach('x');
  const isOn = (href: string) => (href === '/app' ? path === '/app'
    : href === '/app/library' ? path.startsWith('/app/library') || path.startsWith('/app/programs') : path.startsWith(href));
  const tabs: Tab[] = coach ? COACH_TABS : own.coached ? TABS : TABS.map((t) => (t.href === '/app/messages' ? { href: '/app/programs', label: 'Programs', icon: I.library } : t));
  const moreOn = coach && COACH_MORE.some((m) => isOn(m.href));
  return (
    <>
      <nav aria-label={tx('Main')} data-theme="dark"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] text-ink print:hidden md:hidden">
        <ul {...reach} className="reach mx-auto grid max-w-lg touch-none select-none grid-cols-5 [-webkit-touch-callout:none]">
          {tabs.map((t) => (
            <li key={t.href}>
              <Link href={t.href} draggable={false} aria-current={isOn(t.href) ? 'page' : undefined} className={tabCls}>
                <span data-icon className={pill}>{t.icon}{t.count && <Badge n={counts[t.count]} label={tx("unread")} />}</span>
                {tx(t.label)}
              </Link>
            </li>
          ))}
          {coach && (
            <li>
              <button type="button" data-more onClick={() => setMore(true)} aria-expanded={more} aria-haspopup="dialog"
                aria-current={moreOn ? 'page' : undefined} className={tabCls}>
                <span data-icon className={pill}>{I.more}{counts.checkIns + counts.unread > 0 && <span aria-label={tx('New messages or check-ins')} className="absolute right-1 top-0.5 size-2.5 rounded-full bg-danger" />}</span>
                {tx('More')}
              </button>
            </li>
          )}
        </ul>
      </nav>
      {more && <MoreSheet onClose={() => setMore(false)} isOn={isOn} counts={counts} />}
    </>
  );
}

/** Slides up from the bottom: the coach's other pages as tiles. */
function MoreSheet({ onClose, isOn, counts }: { onClose: () => void; isOn: (href: string) => boolean; counts: { unread: number; checkIns: number } }) {
  const tx = useT();
  const ref = useRef<HTMLDialogElement>(null), { open, close, onCancel } = useGenie(ref, '[data-more]');
  useEffect(() => { open(); }, [open]);
  return (
    <dialog ref={ref} onClose={onClose} onCancel={onCancel} aria-label={tx('More')} data-theme="dark"
      onClick={(e) => { if (e.target === ref.current) close(); }}
      className="mb-0 mt-auto w-full max-w-none rounded-t-2xl border-t border-line bg-surface p-0 pb-[env(safe-area-inset-bottom)] text-ink backdrop:bg-black/50 md:hidden">
      <div className="mx-auto max-w-lg px-4 pb-6 pt-3">
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-line" aria-hidden />
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-xl">{tx('More')}</h2>
          <button onClick={() => close()} className="grid size-10 place-items-center rounded-full text-muted hover:bg-raised" aria-label={tx('Close')}><XIcon size={18} /></button>
        </div>
        <ul className="stage grid grid-cols-3 gap-2">
          {COACH_MORE.map((m) => (
            <li key={m.href}>
              <Link href={m.href} onClick={() => close()} aria-current={isOn(m.href) ? 'page' : undefined}
                className="relative flex min-h-24 flex-col items-center justify-center gap-2 rounded-xl border border-line text-sm font-medium transition-colors hover:border-muted aria-[current=page]:border-gold aria-[current=page]:text-ink">
                {m.icon}{tx(m.label)}
                {m.count && counts[m.count] > 0 && <span className="absolute right-2 top-2 rounded-full bg-danger px-1.5 text-[11px] font-semibold leading-5 text-white tabular-nums">{counts[m.count]}</span>}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </dialog>
  );
}

export const SettingsIcon = () => (
  <svg {...icon}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" /></svg>
);

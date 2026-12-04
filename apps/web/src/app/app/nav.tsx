'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import type { Role } from '@/lib/role';

const items: { href: string; label: string; athlete?: boolean; coach?: boolean }[] = [
  { href: '/app', label: 'Home', athlete: true },
  { href: '/app/athletes', label: 'Athletes' },
  { href: '/app/calendar', label: 'Calendar', athlete: true },
  { href: '/app/classes', label: 'Classes' },   // athletes book classes from their calendar
  { href: '/app/progress', label: 'Progress', athlete: true, coach: false },
  { href: '/app/programs', label: 'Programs' },
  { href: '/app/check-ins', label: 'Check-ins' },
  { href: '/app/messages', label: 'Messages' },
  { href: '/app/nutrition', label: 'Nutrition', athlete: true },
  { href: '/app/news', label: 'News', athlete: true },
  { href: '/app/generator', label: 'Generator' },
  { href: '/app/settings', label: 'Settings', athlete: true },
];

export function Nav({ role }: { role: Role }) {
  const path = usePathname().replace(/\/$/, '');
  return (
    // athletes on a phone use the tab bar at the bottom instead
    <ul className={`flex gap-1 text-[15px] lg:flex-col max-lg:overflow-x-auto ${role === 'athlete' ? 'max-lg:hidden' : ''}`}>
      {items.filter((i) => (role === 'coach' && i.coach !== false) || (role === 'athlete' && i.athlete)).map((i) => (
        <li key={i.href}>
          <Link href={i.href} aria-current={(i.href === '/app' ? path === '/app' : path.startsWith(i.href)) ? 'page' : undefined}
            className="flex min-h-10 items-center whitespace-nowrap rounded-md px-3 text-muted hover:bg-raised hover:text-ink aria-[current=page]:bg-volt aria-[current=page]:font-semibold aria-[current=page]:text-volt-ink">
            {i.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

// ── athlete tab bar (phones) ─────────────────────────────────────────────────────────────────────────────
// Home first (where the app opens), then the places athletes go most. Always at hand, also after scrolling.
const icon = { width: 24, height: 24, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true };
const TABS: { href: string; label: string; icon: React.ReactNode }[] = [
  { href: '/app', label: 'Home', icon: <svg {...icon}><path d="M3.5 10.5 12 3.5l8.5 7" /><path d="M5.5 9v10.5a1 1 0 0 0 1 1H10v-6h4v6h3.5a1 1 0 0 0 1-1V9" /></svg> },
  { href: '/app/calendar', label: 'Calendar', icon: <svg {...icon}><rect x="3.5" y="5" width="17" height="15.5" rx="2.5" /><path d="M3.5 10h17M8 3v4M16 3v4" /><path d="M8 14h2M14 14h2M8 17.5h2" /></svg> },
  { href: '/app/progress', label: 'Progress', icon: <svg {...icon}><path d="M4 20V4" /><path d="M4 20h16" /><path d="m7.5 15 4-4.5 3 3L20 7" /><path d="M16 7h4v4" /></svg> },
  { href: '/app/nutrition', label: 'Nutrition', icon: <svg {...icon}><path d="M12 7.5c-1.4-1.3-3.6-1.8-5.3-.6-2.2 1.6-2.2 5.3-.6 8.4 1.2 2.4 3 4.3 4.6 4.3.6 0 .9-.3 1.3-.3s.7.3 1.3.3c1.6 0 3.4-1.9 4.6-4.3 1.6-3.1 1.6-6.8-.6-8.4-1.7-1.2-3.9-.7-5.3.6Z" /><path d="M12 7.5c0-2 1-3.6 3-4.5" /></svg> },
  { href: '/app/news', label: 'News', icon: <svg {...icon}><path d="M5 4.5h11.5a1 1 0 0 1 1 1V18a2 2 0 0 0 2 2H6a2 2 0 0 1-2-2V5.5a1 1 0 0 1 1-1Z" /><path d="M17.5 9h2a1 1 0 0 1 1 1v8a2 2 0 0 1-2 2" /><path d="M7.5 8.5h6.5M7.5 12h6.5M7.5 15.5h4" /></svg> },
];

export function TabBar() {
  const path = usePathname().replace(/\/$/, '');
  return (
    <nav aria-label="Main" data-theme="dark"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] text-ink print:hidden lg:hidden">
      <ul className="mx-auto grid max-w-lg grid-cols-5">
        {TABS.map((t) => (
          <li key={t.href}>
            <Link href={t.href} aria-current={(t.href === '/app' ? path === '/app' : path.startsWith(t.href)) ? 'page' : undefined}
              className="group flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-medium text-muted aria-[current=page]:text-ink">
              <span className="flex h-8 w-12 items-center justify-center rounded-full transition-colors group-aria-[current=page]:bg-volt group-aria-[current=page]:text-volt-ink">{t.icon}</span>
              {t.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export const SettingsIcon = () => (
  <svg {...icon}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" /></svg>
);

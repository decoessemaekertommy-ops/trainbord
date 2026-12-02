'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import type { Role } from '@/lib/role';

const items: { href: string; label: string; athlete?: boolean; coach?: boolean }[] = [
  { href: '/app', label: 'Home', athlete: true },
  { href: '/app/athletes', label: 'Athletes' },
  { href: '/app/calendar', label: 'Calendar', athlete: true },
  { href: '/app/classes', label: 'Classes', athlete: true },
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
    <ul className="flex gap-1 text-[15px] lg:flex-col max-lg:overflow-x-auto">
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

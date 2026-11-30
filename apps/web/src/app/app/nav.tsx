'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const items = [
  { href: '/app', label: 'Home' },
  { href: '/app/athletes', label: 'Athletes' },
  { href: '/app/calendar', label: 'Calendar' },
  { href: '/app/programs', label: 'Programs' },
  { href: '/app/check-ins', label: 'Check-ins' },
  { href: '/app/messages', label: 'Messages' },
  { href: '/app/nutrition', label: 'Nutrition' },
  { href: '/app/generator', label: 'Generator' },
];

export function Nav() {
  const path = usePathname().replace(/\/$/, '');
  return (
    <ul className="flex gap-1 text-[15px] lg:flex-col max-lg:overflow-x-auto">
      {items.map((i) => (
        <li key={i.href}>
          <Link href={i.href} aria-current={(i.href === '/app' ? path === '/app' : path.startsWith(i.href)) ? 'page' : undefined}
            className="flex min-h-10 items-center whitespace-nowrap rounded-md px-3 text-muted hover:bg-raised hover:text-ink aria-[current=page]:bg-raised aria-[current=page]:font-semibold aria-[current=page]:text-ink">
            {i.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const items = [
  { href: '/app', label: 'Today' },
  { href: '/app/athletes', label: 'Athletes' },
  { label: 'Programs' },
  { label: 'Calendar' },
  { label: 'Check-ins' },
  { label: 'Messages' },
];

export function Nav() {
  const path = usePathname();
  return (
    <ul className="flex gap-1 text-[15px] lg:flex-col max-lg:overflow-x-auto">
      {items.map((i) =>
        i.href ? (
          <li key={i.label}>
            <Link href={i.href} aria-current={path === i.href ? 'page' : undefined}
              className="flex min-h-10 items-center whitespace-nowrap rounded-md px-3 text-muted hover:bg-raised hover:text-ink aria-[current=page]:bg-raised aria-[current=page]:font-semibold aria-[current=page]:text-ink">
              {i.label}
            </Link>
          </li>
        ) : (
          // shortcut: not built yet, shown so coaches see what is coming; becomes a link when the screen exists
          <li key={i.label} className="flex min-h-10 items-center justify-between gap-3 whitespace-nowrap px-3 text-muted/60">
            {i.label}<span className="text-xs">Soon</span>
          </li>
        ),
      )}
    </ul>
  );
}

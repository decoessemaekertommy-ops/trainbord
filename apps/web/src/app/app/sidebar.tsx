'use client';
import { useReach } from '@/components/motion';
import { useT } from '@/lib/i18n';
// The left navigation on tablets and computers. Grouped, one line icon per item (lucide, 18 px), the label next to it.
// From 1024 px the labels show; between 768 and 1024 px it folds into a rail of icons with a tooltip per item.
// Phones use the tab bar at the bottom (TabBar in nav.tsx). Routes are the same as before; only the order and grouping changed.
import {
  ArrowLeftRight, Apple, Blocks, Building2, CalendarDays, ClipboardCheck, ClipboardList, House, Library,
  LogOut, MessageSquare, Newspaper, Settings, ShieldCheck, TrendingUp, Users, type LucideIcon,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { CompanySwitcher } from '@/components/company-switcher';
import { BackButton } from '@/components/back-button';
import { NotificationBell } from '@/components/notifications';
import { BrandLogo } from '@/components/brand-logo';
import type { CompanyBrand } from '@/lib/brand';
import { setView, useCompanies } from '@/lib/company';
import type { Role } from '@/lib/role';
import { useCoachCounts, useMyCoaching } from './nav';

type Item = { label: string; icon: LucideIcon; href?: string; onClick?: () => void; count?: 'unread' | 'checkIns' };
type Group = { label: string; items: Item[] };

const isActive = (path: string, href?: string) => !!href && (href === '/app' ? path === '/app'
  : href === '/app/library' ? path.startsWith('/app/library') || path.startsWith('/app/programs') : path.startsWith(href));

export function Sidebar({ role, accountRole, name, email, brand, onSignOut }: { role: Role; accountRole: Role; name: string; email: string; brand: CompanyBrand | null; onSignOut: () => void }) {
  const tx = useT();
  const path = usePathname().replace(/\/$/, '');
  const router = useRouter();
  const { platformAdmin } = useCompanies(), reach = useReach('y');
  const coach = role === 'coach';
  const own = useMyCoaching(!coach, path), all = useCoachCounts(coach, path);
  const counts = coach ? all : { unread: own.unread, checkIns: 0 };

  const groups: Group[] = coach ? [
    { label: 'Overview', items: [{ label: 'Home', icon: House, href: '/app' }] },
    { label: 'Coaching', items: [
      { label: 'Athletes', icon: Users, href: '/app/athletes' },
      { label: 'Calendar', icon: CalendarDays, href: '/app/calendar' },
      { label: 'Check-ins', icon: ClipboardCheck, href: '/app/check-ins', count: 'checkIns' },
      { label: 'Messages', icon: MessageSquare, href: '/app/messages', count: 'unread' },
    ] },
    { label: 'Training', items: [
      { label: 'Library', icon: Library, href: '/app/library' },
      { label: 'Generator', icon: Blocks, href: '/app/generator' },
    ] },
    { label: 'Management', items: [
      { label: 'Nutrition', icon: Apple, href: '/app/nutrition' },
      { label: 'Team', icon: Building2, href: '/app/team' },
      ...(platformAdmin ? [{ label: 'Platform', icon: ShieldCheck, href: '/app/admin' }] : []),
    ] },
  ] : [
    { label: 'Overview', items: [{ label: 'Home', icon: House, href: '/app' }] },
    { label: 'Training', items: [
      { label: 'Calendar', icon: CalendarDays, href: '/app/calendar' },
      { label: 'Programs', icon: ClipboardList, href: '/app/programs' },
      { label: 'Progress', icon: TrendingUp, href: '/app/progress' },
      { label: 'Nutrition', icon: Apple, href: '/app/nutrition' },
    ] },
    { label: 'Updates', items: [...(own.coached ? [{ label: 'Messages', icon: MessageSquare, href: '/app/messages', count: 'unread' as const }] : []), { label: 'News', icon: Newspaper, href: '/app/news' }] },
  ];

  return (
    <div className="flex h-full flex-col">
      <Link href="/app" aria-label={tx('Trainbord, home')} className="flex h-11 items-center max-lg:justify-center lg:px-2">
        <span className="lg:hidden"><BrandLogo brand={brand} word={false} /></span>
        <span className="max-lg:hidden"><BrandLogo brand={brand} /></span>
      </Link>

      <div className="mt-3"><NotificationBell coach={coach} place="side" /><BackButton coach={coach} place="side" /></div>
      <nav {...reach} aria-label={tx('App')} className="reach-side mt-3 flex-1 lg:overflow-y-auto lg:overflow-x-hidden lg:[scrollbar-width:none]">
        {groups.map((g, gi) => (
          <div key={tx(g.label)} className={gi ? 'mt-5' : ''}>
            <p className="mb-1.5 px-3 text-[11px] font-medium uppercase tracking-[0.08em] text-muted/70 max-lg:sr-only">{tx(g.label)}</p>
            {gi > 0 && <span aria-hidden="true" className="mx-auto mb-3 block h-px w-6 bg-line lg:hidden" />}
            <ul className="flex flex-col gap-0.5">
              {g.items.map((i) => <li key={tx(i.label)}><Row item={i} active={isActive(path, i.href)} count={i.count ? counts[i.count] : 0} /></li>)}
            </ul>
          </div>
        ))}
      </nav>

      <div className="mt-4 flex flex-col gap-3">
        {accountRole === 'coach' && <div className="max-lg:hidden"><CompanySwitcher dark /></div>}
        {/* on the icon rail the Coach / My training switch above is hidden; one button flips the view instead */}
        {accountRole === 'coach' && (
          <div className="lg:hidden">
            <Row item={{ label: role === 'coach' ? tx('Switch to My training') : tx('Switch to Coach'), icon: ArrowLeftRight, onClick: () => { setView(role === 'coach' ? 'athlete' : 'coach'); router.push('/app'); } }} active={false} count={0} />
          </div>
        )}
        <Row item={{ label: 'Settings', icon: Settings, href: '/app/settings' }} active={isActive(path, '/app/settings')} count={0} />
        <div className="flex items-center gap-3 border-t border-line pt-4 max-lg:justify-center lg:px-2">
          <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-raised text-xs font-semibold max-lg:hidden">{(name || email).slice(0, 1).toUpperCase()}</span>
          <span className="min-w-0 flex-1 max-lg:hidden">
            <span className="block truncate text-sm font-medium">{name || email}</span>
            <span className="block truncate text-xs text-muted">{email}</span>
          </span>
          <button onClick={onSignOut} className="group relative grid size-10 shrink-0 place-items-center rounded-md text-muted transition-colors hover:bg-raised hover:text-ink">
            <LogOut size={18} strokeWidth={1.5} aria-hidden="true" />
            <span className="sr-only">{tx('Sign out')}</span>
            <Tip>{tx('Sign out')}</Tip>
          </button>
        </div>
      </div>
    </div>
  );
}

/** One navigation row: icon in a fixed column, label beside it; on the rail only the icon, with a tooltip. */
function Row({ item, active, count }: { item: Item; active: boolean; count: number }) {
  const tx = useT();
  const Icon = item.icon;
  const cls = `group relative flex min-h-10 w-full items-center gap-3 rounded-md px-3 text-[15px] transition-colors max-lg:justify-center max-lg:px-0
    ${active ? 'bg-raised text-ink before:absolute before:inset-y-2.5 before:left-0 before:w-px before:bg-gold' : 'text-muted hover:bg-raised/60 hover:text-ink'}`;
  const inner = (
    <>
      <Icon data-icon size={18} strokeWidth={1.5} aria-hidden="true" className="shrink-0" />
      <span className="truncate max-lg:sr-only">{tx(item.label)}</span>
      {count > 0 && (
        <span aria-label={`${count} new`} className="ml-auto min-w-5 rounded-full bg-danger px-1.5 text-center text-[11px] font-semibold leading-5 text-white tabular-nums max-lg:absolute max-lg:right-2 max-lg:top-1 max-lg:ml-0 max-lg:min-w-4 max-lg:px-1 max-lg:leading-4">
          {count > 99 ? '99+' : count}
        </span>
      )}
      <Tip>{tx(item.label)}</Tip>
    </>
  );
  return item.href
    ? <Link href={item.href} aria-current={active ? 'page' : undefined} className={cls}>{inner}</Link>
    : <button type="button" onClick={item.onClick} className={cls}>{inner}</button>;
}

/** Tooltip for the icon rail (768–1024 px): appears on hover and keyboard focus, never on the full sidebar. */
function Tip({ children }: { children: React.ReactNode }) {
  return (
    <span role="tooltip" aria-hidden="true"
      className="pointer-events-none absolute left-full top-1/2 z-50 ml-3 -translate-y-1/2 whitespace-nowrap rounded-md border border-line bg-raised px-2.5 py-1.5 text-sm text-ink opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 lg:hidden">
      {children}
    </span>
  );
}

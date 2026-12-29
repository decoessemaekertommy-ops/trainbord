'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { MODE_GROUPS, ModeIcon } from '@/components/modes';
import { fullName, myAthletes } from '@/lib/data';
import { useRole } from '@/lib/role';
import { readCache, writeCache } from '@/lib/cache';
import { workingCompany } from '@/lib/company';
import { supabase, userId } from '@/lib/supabase';
import { AthleteHome } from './athlete-home';
import { Fold } from '@/components/fold';
import { CoachOverview } from './coach-overview';
import { GettingStarted } from '@/components/getting-started';
import { ActivityFeed } from '@/components/activity-feed';
import { Stat, StatRow } from '@/components/stat';
import { ErrorNote, Loading } from '@/components/states';
import { type Activity, type CoachFigures, coachActivity } from '@/lib/activity';
import { t as tr, dateLocale, useT } from '@/lib/i18n';

type Next = { title: string; scheduled_at: string; athletes: { first_name: string; last_name: string } | null } | null;
type Counts = { name: string; athletes: number; today: number; next: Next; programs: number; checkIns: number; unread: number };

const greeting = (h: number) => (h < 6 ? tr('Good night') : h < 12 ? tr('Good morning') : h < 18 ? tr('Good afternoon') : tr('Good evening'));

export default function Home() {
  return useRole() === 'athlete' ? <AthleteHome /> : <CoachHome />;
}

/** Opened from the notification of a badge: straight to the activity, where the button to congratulate is. */
const fromBadge = async () => { const yes = window.location.search.includes('badge='); if (yes) setTimeout(() => document.getElementById('h-activity')?.scrollIntoView(), 300); return yes; };

function CoachHome() {
  const [c, setC] = useState<Counts | null>(() => readCache<Counts>('home-coach'));
  const [act, setAct] = useState<{ figures: CoachFigures; feed: Activity[] } | null>(() => readCache('home-activity'));
  const [actError, setActError] = useState(false);
  const [av, setAv] = useState(0);
  const tx = useT();
  useEffect(() => {
    let live = true;
    coachActivity().then((r) => { if (!live) return; const x = { figures: r.figures, feed: r.feed }; setAct(x); setActError(false); writeCache('home-activity', x); })
      .catch(() => { if (live) setActError(true); });
    return () => { live = false; };
  }, [av]);

  useEffect(() => {
    (async () => {
      const me = await userId();
      const start = new Date(); start.setHours(0, 0, 0, 0);
      const end = new Date(start); end.setDate(end.getDate() + 1);
      const [list, co] = await Promise.all([myAthletes(), workingCompany()]);
      const links = list.map((a) => a.link);
      // in more than one company: only what belongs to the company you work in now
      const inCo = <T extends { eq: (c: string, v: string) => T }>(q: T) => (co ? q.eq('company_id', co) : q);
      const [profile, today, next, programs, checkIns, unread] = await Promise.all([
        supabase.from('profiles').select('first_name').eq('id', me).single(),
        inCo(supabase.from('workouts').select('id', { count: 'exact', head: true }).eq('coach_id', me)).gte('scheduled_at', start.toISOString()).lt('scheduled_at', end.toISOString()),
        inCo(supabase.from('workouts').select('title, scheduled_at, athletes(first_name, last_name)').eq('coach_id', me)).eq('status', 'planned')
          .gte('scheduled_at', new Date().toISOString()).order('scheduled_at').limit(1).maybeSingle(),
        supabase.from('plans').select('id', { count: 'exact', head: true }).eq('owner_id', me).is('archived_at', null),
        supabase.from('check_ins').select('id, coach_athletes!inner(coach_id)', { count: 'exact', head: true })
          .eq('coach_athletes.coach_id', me).in('coach_athlete_id', links.length ? links : ['00000000-0000-0000-0000-000000000000']).not('submitted_at', 'is', null).is('reviewed_at', null),
        links.length
          ? supabase.from('messages').select('id', { count: 'exact', head: true }).in('coach_athlete_id', links).neq('sender_id', me).is('read_at', null)
          : Promise.resolve({ count: 0 }),
      ]);
      const fresh: Counts = {
        name: profile.data?.first_name ?? '', athletes: links.length, today: today.count ?? 0, next: next.data as Next,
        programs: programs.count ?? 0, checkIns: checkIns.count ?? 0, unread: unread.count ?? 0,
      };
      setC(fresh);
      writeCache('home-coach', fresh);
    })();
  }, []);

  const now = new Date();
  const when = (iso: string) => {
    const d = new Date(iso), t = d.toLocaleTimeString(dateLocale(), { hour: '2-digit', minute: '2-digit' });
    return d.toDateString() === now.toDateString() ? tx('today at {t}', { t }) : tx('{d} at {t}', { d: d.toLocaleDateString(dateLocale(), { weekday: 'long' }), t });
  };

  const tiles = [
    { href: '/app/calendar', k: 'calendar', t: tx('Calendar'), s: c ? (c.today ? tx(c.today === 1 ? '{n} session today' : '{n} sessions today', { n: c.today }) : tx('Nothing planned today')) : '', badge: 0 },
    { href: '/app/athletes', k: 'athletes', t: tx('Athletes'), s: c ? tx(c.athletes === 1 ? '{n} athlete' : '{n} athletes', { n: c.athletes }) : '', badge: 0 },
    { href: '/app/library?tab=programs', k: 'programs', t: tx('Programs'), s: c ? tx(c.programs === 1 ? '{n} program' : '{n} programs', { n: c.programs }) : '', badge: 0 },
    { href: '/app/check-ins', k: 'checkins', t: tx('Check-ins'), s: c ? (c.checkIns ? tx('{n} to review', { n: c.checkIns }) : tx('All reviewed')) : '', badge: c?.checkIns ?? 0 },
    { href: '/app/messages', k: 'messages', t: tx('Messages'), s: c ? (c.unread ? tx('{n} unread', { n: c.unread }) : tx('No new messages')) : '', badge: c?.unread ?? 0 },
    { href: '/app/nutrition', k: 'nutrition', t: tx('Nutrition'), s: tx('Food diary and water'), badge: 0 },
  ];

  return (
    <>
      <title>{tx('Trainbord')}</title>
      <p className="text-muted">{now.toLocaleDateString(dateLocale(), { weekday: 'long', day: 'numeric', month: 'long' })}</p>
      <h1 className="mt-1 text-[clamp(44px,6vw,72px)]">{tx(greeting(now.getHours()))}{c?.name ? `, ${c.name}` : ''}</h1>
      <GettingStarted role="coach" />

      {/* next up: the one thing to know right now */}
      {!(c && !c.athletes) && <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-lg bg-ink px-6 py-5 text-ground">
        {c?.next ? (
          <p className="text-lg"><span className="font-semibold">{tx('Next up:')}</span> {fullName(c.next.athletes)}, {tx(c.next.title)}, {when(c.next.scheduled_at)}</p>
        ) : (
          <p className="text-lg">{c ? (c.athletes ? tx('No sessions coming up. Plan the next one.') : tx('Start by adding your first athlete.')) : tx('Loading your day…')}</p>
        )}
        {c && <Link href={c.athletes ? '/app/calendar' : '/app/athletes'} className="btn btn-volt">{c.athletes ? tx('Open calendar') : tx('Add an athlete')}</Link>}
      </div>}

      {!!c && (c.unread > 0 || c.checkIns > 0) && <p className="mt-4 flex flex-wrap gap-2">
        {c.unread > 0 && <Link href="/app/messages" className="btn btn-quiet min-h-11 px-4 text-sm">{c.unread === 1 ? tx('1 new message') : tx('{n} new messages', { n: c.unread })}</Link>}
        {c.checkIns > 0 && <Link href="/app/check-ins" className="btn btn-quiet min-h-11 px-4 text-sm">{c.checkIns === 1 ? tx('1 check-in to review') : tx('{n} check-ins to review', { n: c.checkIns })}</Link>}
      </p>}

      <CoachOverview>
      <StatRow label={tx('This week')}>
        <Stat label={tx('Active clients')} value={act ? act.figures.active : null} href="/app/athletes" />
        <Stat label={tx('New clients')} value={act ? act.figures.added : null} sub={tx('last 30 days')} href="/app/athletes" />
        <Stat label={tx('Planned this week')} value={act ? act.figures.planned : null} sub={tx('your sessions')} href="/app/calendar" />
        <Stat label={tx('Done this week')} value={act ? act.figures.done : null} sub={tx('by your clients')} />
      </StatRow>
      </CoachOverview>

      <div className="mt-3"><Fold id="activity" inside={['h-activity']} open={fromBadge} label={tx('Recent activity')} sub={tx('What your clients did in the last two weeks.')}>
      <section aria-labelledby="h-activity" className="mt-4">
        <h2 id="h-activity" className="text-[28px]">{tx('Recent activity')}</h2>
        {actError ? <ErrorNote message={tx('The activity could not be loaded. Check your connection.')} retry={() => setAv((x) => x + 1)} />
          : !act ? <Loading rows={3} /> : <ActivityFeed items={act.feed} />}
      </section>
      </Fold></div>
      <div className="mt-3 lg:hidden">{/* on a large screen the menu beside it has all of this */}<Fold id="shortcuts" label={tx('Shortcuts')} sub={tx('Calendar, programs, nutrition and all generators')}>
      <h2 className="mt-4 text-lg font-semibold">{tx('Coaching')}</h2>
      <ul className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        {tiles.map((t) => (
          <li key={t.href}>
            <Link href={t.href} className="relative flex h-full min-h-[128px] sm:min-h-[152px] flex-col justify-between rounded-lg border border-line bg-surface p-5 transition-colors hover:border-muted">
              <ModeIcon k={t.k} size={36} />
              <span>
                <span className="block text-lg font-semibold sm:text-xl">{tx(t.t)}</span>
                <span className="mt-0.5 block min-h-5 text-sm text-muted">{t.s}</span>
              </span>
              {t.badge > 0 && <span className="absolute right-4 top-4 grid min-w-7 place-items-center rounded-full bg-ember px-2 py-0.5 text-sm font-semibold text-surface" aria-label={`${t.badge} new`}>{t.badge}</span>}
            </Link>
          </li>
        ))}
      </ul>

      <h2 className="mt-8 text-lg font-semibold">{tx('Training generator')}</h2>
      <p className="mt-1 text-muted">{tx('Pick what you\'re giving, set space, material and time, and run it with the timer.')}</p>
      {MODE_GROUPS.map((g) => (
        <div key={g.t} className="mt-6">
          <h3 className="text-lg font-semibold">{tx(g.t)}</h3>
          <ul className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-3">
            {g.list.map((m) => (
              <li key={m.k}>
                <Link href={`/app/generator?m=${m.k}`} className="flex h-full min-h-[128px] sm:min-h-[152px] flex-col justify-between rounded-lg border border-line bg-surface p-5 transition-colors hover:border-ember">
                  <ModeIcon k={m.k} size={44} />
                  <span>
                    <span className="block text-lg font-semibold leading-tight sm:text-xl">{tx(m.n).replace(/(?<=\S)(?=generator$)/, '\u00ad')}</span>
                    <span className="mt-0.5 block text-sm text-muted max-sm:hidden">{tx(m.d)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
      </Fold></div>
    </>
  );
}

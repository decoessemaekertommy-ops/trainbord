'use client';
// The first steps for someone new, on their home screen. Each step ticks itself off from what is already in the
// app (nothing to tick by hand), links to the place where it is done, and the card goes away once everything is
// done or when they hide it. The full explanation is on /app/start.
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { CheckIcon } from '@/components/icons';
import { LanguagePicker } from '@/components/language-picker';
import { langChosen, useT } from '@/lib/i18n';
import { inApp } from '@/lib/health';
import { supabase } from '@/lib/supabase';

type Step = { key: string; title: string; text: string; href?: string; action: string; done: boolean; second?: { href: string; label: string } };
const READ = 'tb-guide-read';
const hiddenKey = (uid: string) => `tb-guide-hidden:${uid}`;

/** Read the guide (/app/start) once: a step of its own. */
export function markGuideRead() { try { localStorage.setItem(READ, '1'); } catch {} }
const guideRead = () => { try { return localStorage.getItem(READ) === '1'; } catch { return false; } };

async function athleteSteps(uid: string, athleteId: string): Promise<Step[]> {
  const [screening, programs, coaches, done, push, profile, gyms] = await Promise.all([
    supabase.from('health_screenings').select('athlete_id').eq('athlete_id', athleteId).maybeSingle(),
    supabase.from('plan_assignments').select('id', { count: 'exact', head: true }).eq('athlete_id', athleteId),
    supabase.from('coach_athletes').select('id', { count: 'exact', head: true }).eq('athlete_id', athleteId).neq('status', 'ended'),
    supabase.from('workouts').select('id', { count: 'exact', head: true }).eq('athlete_id', athleteId).eq('status', 'completed'),
    supabase.from('push_subscriptions').select('id', { count: 'exact', head: true }).eq('user_id', uid),
    supabase.from('profiles').select('locale').eq('id', uid).maybeSingle(),
    supabase.from('company_clients').select('company_id').eq('athlete_id', athleteId).neq('status', 'ended'),
  ]);
  const { data: auth } = await supabase.auth.getSession();
  const waiting = !!auth.session?.user.user_metadata?.with_coach && !(coaches.count ?? 0);   // has a coach, not connected yet
  // with a coach the intake is done together with the coach: only someone on their own fills it in here
  const withCoach = waiting || (coaches.count ?? 0) > 0 || (gyms.data?.length ?? 0) > 0;
  return [
    { key: 'lang', title: 'Choose your language', text: 'Nederlands, English or Français. You can change it later in Settings.', action: '', done: langChosen() || (profile.data?.locale ?? 'en') !== 'en' },
    ...(withCoach ? [] : [{ key: 'intake', title: 'Fill in your intake', text: 'Your sport, your goal, the days you can train and a short health check. About 3 minutes.', href: '/app/intake', action: 'Start the intake', done: !!screening.data }]),
    waiting
      ? { key: 'plan', title: 'Connect your coach', text: 'Enter the code of your coach, or open the link they sent you. Your program and your messages then appear here.', href: '/join', action: 'Enter the code', done: false }
      : { key: 'plan', title: 'Choose a program', text: 'Ready-made programs, week by week. Train with a coach after all? Enter their code.', href: '/app/programs', action: 'Choose a program',
        second: { href: '/join', label: 'Enter a code' }, done: (programs.count ?? 0) > 0 || (coaches.count ?? 0) > 0 },
    { key: 'how', title: 'See how a workout works', text: 'Logging a set, the rest timer, swapping an exercise, training without signal. Two minutes of reading.', href: '/app/start', action: 'How it works', done: guideRead() },
    { key: 'first', title: 'Do your first workout', text: withCoach ? 'Your coach guides you through it. Afterwards you see here what you did.' : 'Open today\'s session, tick off your sets and tap Finish workout at the end.', href: '/app/calendar', action: 'Open my calendar', done: (done.count ?? 0) > 0 },
    { key: 'remind', title: 'Turn on reminders', text: 'A notification on training days and for your weekly check-in. On iPhone, first add Trainbord to your home screen.', href: '/app/settings#reminders', action: 'Reminders', done: inApp() || (push.count ?? 0) > 0 },
  ];
}

async function coachSteps(uid: string): Promise<Step[]> {
  const [links, assigned, profile, intakes] = await Promise.all([
    supabase.from('coach_athletes').select('id, athletes(user_id)').eq('coach_id', uid).neq('status', 'ended').limit(200),
    supabase.from('plan_assignments').select('id', { count: 'exact', head: true }).eq('assigned_by', uid),
    supabase.from('profiles').select('locale').eq('id', uid).maybeSingle(),
    supabase.from('coach_assessments').select('id', { count: 'exact', head: true }).eq('coach_id', uid).eq('kind', 'intake'),
  ]);
  const rows = (links.data ?? []) as unknown as { id: string; athletes: { user_id: string | null } | null }[];
  return [
    { key: 'lang', title: 'Choose your language', text: 'Nederlands, English or Français. You can change it later in Settings.', action: '', done: langChosen() || (profile.data?.locale ?? 'en') !== 'en' },
    { key: 'client', title: 'Add your first client', text: 'A name is enough. You can log their sessions straight away, before they have an account.', href: '/app/athletes', action: 'Add a client', done: rows.length > 0 },
    { key: 'invite', title: 'Invite a client to the app', text: 'Send their personal link, or give them your company code. Their history moves into their own account.', href: '/app/athletes', action: 'Invite', done: rows.some((r) => !!r.athletes?.user_id) },
    { key: 'intake', title: 'Do the intake together', text: 'Goal, health, days, time and equipment: it decides what the program looks like.', href: rows.length ? `/app/athletes/assess?id=${rows[0].id}&kind=intake` : '/app/athletes', action: rows.length ? 'Fill in the intake' : 'Add a client', done: (intakes.count ?? 0) > 0 },
    { key: 'program', title: 'Assign a program or plan a session', text: 'Pick a program in the Library and give it a start date, or plan one session in the calendar.', href: '/app/library', action: 'Open the Library',
      second: { href: '/app/calendar', label: 'Open the calendar' }, done: (assigned.count ?? 0) > 0 },
    { key: 'how', title: 'Read the coach guide', text: 'Clients, the intake, programs, the calendar, the generator and follow-up, on one page.', href: '/app/start?for=coach', action: 'How it works', done: guideRead() },
  ];
}

export function GettingStarted({ role, athleteId, fallback = null }: { role: 'athlete' | 'coach'; athleteId?: string; fallback?: React.ReactNode }) {
  const tx = useT();
  const [steps, setSteps] = useState<Step[] | null>(null);
  const [uid, setUid] = useState('');
  const [hidden, setHidden] = useState<boolean | null>(null);   // null: still checking
  const [all, setAll] = useState(false);
  const [open, setOpen] = useState('');   // the step showing its language buttons
  const [v, setV] = useState(0);

  useEffect(() => {
    let live = true;
    (async () => {
      const { data } = await supabase.auth.getSession();
      const id = data.session?.user.id;
      if (!id) return;
      try { if (localStorage.getItem(hiddenKey(id)) === '1') { setHidden(true); return; } } catch {}
      const s = role === 'coach' ? await coachSteps(id) : athleteId ? await athleteSteps(id, athleteId) : null;
      if (!live || !s) return;
      setUid(id); setSteps(s); setHidden(false);
    })().catch(() => { /* no signal: the card simply does not show */ });
    return () => { live = false; };
  }, [role, athleteId, v]);

  if (hidden) return <>{fallback}</>;
  if (hidden === null || !steps) return null;
  const done = steps.filter((s) => s.done).length;
  if (done === steps.length) return null;
  const next = steps.find((s) => !s.done)?.key;
  const hide = () => { try { localStorage.setItem(hiddenKey(uid), '1'); } catch {} setHidden(true); };

  return (
    <section aria-labelledby="h-start" className="mt-6 rounded-lg border border-line bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="h-start" className="text-2xl">{tx('Getting started')}</h2>
        <p className="text-sm text-muted">{tx('{done} of {all} done', { done, all: steps.length })}</p>
      </div>
      <div className="mt-3 h-1.5 rounded-full bg-raised" aria-hidden="true">
        <div className="h-full rounded-full bg-turf transition-[width]" style={{ width: `${(done / steps.length) * 100}%` }} />
      </div>
      <ol className="mt-4 divide-y divide-line">
        {steps.map((s, i) => (role === 'coach' || all || s.key === next) && (
          <li key={s.key} className="grid grid-cols-[2rem_1fr] gap-x-3 py-3">
            <span aria-hidden="true" className={`mt-0.5 flex size-7 items-center justify-center rounded-full border text-sm font-semibold ${s.done ? 'border-turf bg-turf-soft text-turf' : s.key === next ? 'border-ink text-ink' : 'border-line text-muted'}`}>
              {s.done ? <CheckIcon size={15} /> : i + 1}
            </span>
            <div className="min-w-0">
              <p className={`font-semibold ${s.done ? 'text-muted line-through decoration-1' : ''}`}>
                {tx(s.title)}<span className="sr-only">{s.done ? `, ${tx('done')}` : ''}</span>
              </p>
              {!s.done && <p className="mt-0.5 text-sm text-muted">{tx(s.text)}</p>}
              {!s.done && (
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
                  {s.key === 'lang'
                    ? (open === 'lang'
                      ? <div className="w-full"><LanguagePicker /><button onClick={() => { setOpen(''); setV((x) => x + 1); }} className="btn btn-quiet mt-2 min-h-10 px-3 text-sm">{tx('Done')}</button></div>
                      : <button onClick={() => setOpen('lang')} className={`btn min-h-10 px-3 text-sm ${s.key === next ? 'btn-primary' : 'btn-quiet'}`}>{tx('Choose')}</button>)
                    : <Link href={s.href!} className={`btn min-h-10 px-3 text-sm ${s.key === next ? 'btn-primary' : 'btn-quiet'}`}>{tx(s.action)}</Link>}
                  {s.second && <Link href={s.second.href} className="text-sm underline underline-offset-4">{tx(s.second.label)}</Link>}
                </div>
              )}
            </div>
          </li>
        ))}
      </ol>
      <div className="mt-3 flex flex-wrap justify-between gap-3 text-sm">
        {role === 'athlete' && <button onClick={() => setAll(!all)} aria-expanded={all} className="underline underline-offset-4">{all ? tx('Only the next step') : tx('All steps')}</button>}
        <Link href={role === 'coach' ? '/app/start?for=coach' : '/app/start'} className="underline underline-offset-4">{tx('How Trainbord works')}</Link>
        <button onClick={hide} className="text-muted underline underline-offset-4 hover:text-ink">{tx('Hide these steps')}</button>
      </div>
    </section>
  );
}

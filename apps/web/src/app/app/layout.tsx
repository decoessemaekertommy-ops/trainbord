'use client';
import type { Session } from '@supabase/supabase-js';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ConsentGate } from '@/components/consent';
import { GuardianGate, GuardianNote } from '@/components/guardian';
import { type GuardianStatus, guardianStatus } from '@/lib/guardian';
import { HealthSync } from '@/components/health-sync';
import { Logo } from '@/components/logo';
import { PRIVACY_VERSION } from '@/lib/privacy';
import { acceptInvite, pendingCode, pendingInvite, redeemCode } from '@/lib/invite';
import { type Role, RoleContext } from '@/lib/role';
import { readCache, writeCache } from '@/lib/cache';
import { supabase } from '@/lib/supabase';
import { refreshCompanies, useView } from '@/lib/company';
import { CompanySwitcher } from '@/components/company-switcher';
import { Nav, SettingsIcon, TabBar } from './nav';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [session, setSession] = useState<Session | null>(null);
  const [name, setName] = useState('');
  const [accountRole, setRole] = useState<Role>(null);
  const view = useView();
  // a coach who picked "My training" sees the app as an athlete, with their own profile
  const role: Role = accountRole === 'coach' && view === 'athlete' ? 'athlete' : accountRole;
  const [joinError, setJoinError] = useState('');
  const [profileError, setProfileError] = useState(false);
  const [consent, setConsent] = useState<'ok' | 'new' | 'again' | null>(null);
  const [askBirth, setAskBirth] = useState(false);
  const [guardian, setGuardian] = useState<GuardianStatus | null>(null);
  const [gv, setGv] = useState(0);

  useEffect(() => {
    // the confirmation link lands here with the session in the URL; supabase-js reads it before getSession resolves
    supabase.auth.getSession().then(({ data }) => (data.session ? setSession(data.session) : router.replace('/login')));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => (s ? setSession(s) : router.replace('/login')));
    return () => data.subscription.unsubscribe();
  }, [router]);

  useEffect(() => {
    if (!session) return;
    let live = true;
    type P = { name: string; role: Role; consent: 'ok' | 'new' | 'again'; askBirth?: boolean };
    const apply = (p: P) => { setName(p.name); setRole(p.role); setConsent(p.consent); setAskBirth(!!p.askBirth); };
    const had = readCache<P>('profile');
    if (had) apply(had);   // show the app at once; the profile below refreshes it
    (async () => {
      // an invite opened before sign-up is accepted here, once the account exists
      const token = pendingInvite();
      let err = token ? await acceptInvite(token) : '';
      // a company link opened before sign-up (or before confirming the e-mail) is used here, once the account exists
      const code = pendingCode();
      if (code) { const r = await redeemCode(code); if ('error' in r) err = r.error; else refreshCompanies(); }
      const { data } = await supabase.from('profiles').select('first_name, last_name, is_coach, privacy_version, health_consent_at, birth_date').eq('id', session.user.id).single();
      if (!live) return;
      setJoinError(err);
      if (!data) return setProfileError(true);
      const p: P = { name: [data?.first_name, data?.last_name].filter(Boolean).join(' '), role: data?.is_coach ? 'coach' : 'athlete',
        // the birth date is asked once, with the consent (under 18 a parent has to agree to some parts)
        consent: data.privacy_version === PRIVACY_VERSION && data.health_consent_at && data.birth_date ? 'ok' : data.privacy_version ? 'again' : 'new',
        askBirth: !data.birth_date };
      apply(p);
      writeCache('profile', p);
    })();
    return () => { live = false; };
  }, [session]);

  // a minor: may the account be used yet, and may health data be kept? (the database enforces both)
  useEffect(() => {
    if (!session || consent !== 'ok') return;
    let live = true;
    guardianStatus().then((g) => { if (live) setGuardian(g); });
    return () => { live = false; };
  }, [session, consent, gv]);

  return (
    <div className="min-h-dvh bg-ground text-ink lg:grid lg:grid-cols-[240px_1fr] lg:bg-[linear-gradient(to_right,#111111_240px,transparent_240px)]">
      {/* the navy rail: the one dark block of the app; the page itself stays light */}
      {/* behind the phone's status bar (light text): navy, also while scrolling. Zero height in a browser. */}
      <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[env(safe-area-inset-top)] bg-[#111111] print:hidden" />
      <aside data-theme="dark" className={`print:hidden flex flex-col gap-6 bg-surface p-4 ${role ? 'max-lg:sticky max-lg:top-0 max-lg:z-40 max-lg:flex-row max-lg:items-center max-lg:justify-between max-lg:pb-2 max-lg:pt-[calc(env(safe-area-inset-top)+0.5rem)]' : ''} pt-[max(1rem,calc(env(safe-area-inset-top)+0.5rem))] text-ink lg:sticky lg:top-0 lg:h-dvh lg:p-5 lg:pt-[max(1.25rem,calc(env(safe-area-inset-top)+0.5rem))]`}>
        <Link href="/app" aria-label="Trainbord, today"><Logo size={28} /></Link>
        <nav aria-label="App" className="max-lg:hidden"><Nav role={role} /></nav>
        {accountRole === 'coach' && <div className="max-lg:hidden"><CompanySwitcher dark /></div>}
        {role && (
          <Link href="/app/settings" aria-label="Settings" className="flex size-11 items-center justify-center rounded-full text-muted transition-colors hover:text-ink aria-[current=page]:text-gold lg:hidden"
            aria-current={pathname.startsWith('/app/settings') ? 'page' : undefined}><SettingsIcon /></Link>
        )}
        {session && (
          <div className="mt-auto border-t border-line pt-4 text-sm max-lg:hidden">
            <p className="truncate font-semibold">{name || session.user.email}</p>
            <p className="truncate text-muted">{session.user.email}</p>
            <button onClick={() => supabase.auth.signOut()} className="mt-3 text-muted underline underline-offset-4 hover:text-ink">Sign out</button>
          </div>
        )}
      </aside>
      <main className={`mx-auto w-full max-w-[1080px] px-5 py-8 sm:px-8 ${role ? 'max-lg:pb-[calc(6rem+env(safe-area-inset-bottom))]' : 'pb-[max(2rem,env(safe-area-inset-bottom))]'} lg:py-12 lg:pb-[max(3rem,env(safe-area-inset-bottom))]`}>
        {joinError && <p role="alert" className="mb-6 rounded-md border border-danger/40 px-4 py-3 text-sm text-danger">Your coach&apos;s invite could not be accepted: {joinError}</p>}
        {profileError ? <p role="alert" className="text-danger">Your profile could not be loaded. Check your connection and reload the page.</p>
          : session && role && consent && consent !== 'ok' ? <ConsentGate userId={session.user.id} again={consent === 'again'} askBirth={askBirth} onDone={() => { setConsent('ok'); setAskBirth(false); }} />
          : session && role && guardian && !guardian.account_ok ? <GuardianGate status={guardian} onCheck={() => setGv((x) => x + 1)} />
          : session && role ? <RoleContext value={role}>{guardian && <GuardianNote status={guardian} />}{children}</RoleContext> : <p className="text-muted">Loading…</p>}
        {session && consent === 'ok' && <HealthSync />}
      </main>
      {role && <TabBar role={role} />}
    </div>
  );
}

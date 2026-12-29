'use client';
import { HealthFirst } from '@/components/health-first';
import { pendingBuddy } from '@/lib/buddies';
import { forgetBellaLook, loadBellaLook } from '@/lib/bella-look';
import { useT } from '@/lib/i18n';
import type { Session } from '@supabase/supabase-js';
import Link from 'next/link';
import { inApp } from '@/lib/health';
import { watchErrors } from '@/lib/report-error';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ConsentGate } from '@/components/consent';
import { GuardianGate, GuardianNote } from '@/components/guardian';
import { type GuardianStatus, guardianStatus } from '@/lib/guardian';
import { HealthSync } from '@/components/health-sync';
import { Bella, BellaButton } from '@/components/bella';
import { BackButton } from '@/components/back-button';
import { NotificationBell } from '@/components/notifications';
import { BrandLogo } from '@/components/brand-logo';
import { useBrand, useBrandColours } from '@/lib/brand';
import { PRIVACY_VERSION } from '@/lib/privacy';
import { acceptInvite, pendingCode, pendingInvite, redeemCode } from '@/lib/invite';
import { type Role, RoleContext } from '@/lib/role';
import { readCache, readLasting, writeCache, writeLasting } from '@/lib/cache';
import { keepUpcoming } from '@/lib/workout-load';
import { adoptProfileLang, setAppName } from '@/lib/i18n';
import { myAthleteId } from '@/lib/nutrition';
import { OfflineNote, registerOffline } from '@/components/offline-note';
import { supabase } from '@/lib/supabase';
import { refreshCompanies, useView } from '@/lib/company';
import { SettingsIcon, TabBar } from './nav';
import { Sidebar } from './sidebar';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const tx = useT();
  const router = useRouter();
  const pathname = usePathname();
  const [session, setSession] = useState<Session | null>(null);
  const [name, setName] = useState('');
  const [accountRole, setRole] = useState<Role>(null);
  const view = useView();
  const brand = useBrand();
  useBrandColours(brand);
  const own = brand?.only ? brand.name : null;
  useEffect(() => { setAppName(own); return () => setAppName(null); }, [own]);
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
    // someone who never signed in on this device lands on the welcome page first; a returning user goes straight to sign-in
    const SEEN = 'trainbord.signedInBefore';
    const signedIn = (s: Session) => { try { localStorage.setItem(SEEN, '1'); } catch { /* storage blocked: no harm */ } setSession(s); };
    const away = () => { let seen = false; try { seen = localStorage.getItem(SEEN) === '1'; } catch { /* storage blocked */ } router.replace(seen ? '/login' : inApp() || window.matchMedia('(display-mode: standalone)').matches ? '/login?mode=signup' : '/'); };
    supabase.auth.getSession().then(({ data }) => (data.session ? signedIn(data.session) : away()));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => (s ? signedIn(s) : away()));
    return () => data.subscription.unsubscribe();
  }, [router]);

  const inside = !!session;
  useEffect(() => (inside ? watchErrors() : undefined), [inside]);

  useEffect(() => {
    if (!session) return;
    let live = true;
    type P = { name: string; role: Role; consent: 'ok' | 'new' | 'again'; askBirth?: boolean };
    const apply = (p: P) => { setName(p.name); setRole(p.role); setConsent(p.consent); setAskBirth(!!p.askBirth); };
    const had = readCache<P>('profile') ?? readLasting<P>('profile');   // the lasting copy: opened again without signal
    if (had) apply(had);   // show the app at once; the profile below refreshes it
    (async () => {
      // an invite opened before sign-up is accepted here, once the account exists
      const token = pendingInvite();
      let err = token ? await acceptInvite(token) : '';
      // a company link opened before sign-up (or before confirming the e-mail) is used here, once the account exists
      const code = pendingCode();
      if (code) { const r = await redeemCode(code); if ('error' in r) err = r.error; else refreshCompanies(); }
      const { data } = await supabase.from('profiles').select('first_name, last_name, is_coach, privacy_version, health_consent_at, birth_date, locale').eq('id', session.user.id).single();
      if (!live) return;
      setJoinError(err);
      if (!data) { if (!had) setProfileError(true); return; }   // no signal: keep going with the copy
      adoptProfileLang(data.locale);   // a new phone starts in the language of the account
      const p: P = { name: [data?.first_name, data?.last_name].filter(Boolean).join(' '), role: data?.is_coach ? 'coach' : 'athlete',
        // the birth date is asked once, with the consent (under 18 a parent has to agree to some parts)
        consent: data.privacy_version === PRIVACY_VERSION && data.health_consent_at && data.birth_date ? 'ok' : data.privacy_version ? 'again' : 'new',
        askBirth: !data.birth_date };
      apply(p);
      writeCache('profile', p);
      writeLasting('profile', p);
    })();
    return () => { live = false; };
  }, [session]);

  useEffect(() => { if (!session) return; loadBellaLook().catch(() => { /* the copy on this device */ }); return forgetBellaLook; }, [session]);

  // a minor: may the account be used yet, and may health data be kept? (the database enforces both)
  useEffect(() => {
    if (!session || consent !== 'ok') return;
    let live = true;
    guardianStatus().then((g) => { if (live) setGuardian(g); });
    return () => { live = false; };
  }, [session, consent, gv]);

  // came in through a friend's link before there was an account: back to the question whether to train along
  useEffect(() => { const t = consent === 'ok' ? pendingBuddy() : null; if (t) router.replace(`/join?b=${encodeURIComponent(t)}`); }, [consent, router]);

  // use without signal: the app's pages on this device, and this week's own workouts on the phone
  useEffect(() => { registerOffline(); }, []);
  useEffect(() => {
    if (!session || consent !== 'ok' || role !== 'athlete') return;
    const t = setTimeout(() => { myAthleteId().then(keepUpcoming).catch(() => { /* no athlete profile or no signal: try next time */ }); }, 4000);
    return () => clearTimeout(t);
  }, [session, consent, role]);

  return (
    <div className="min-h-dvh bg-ground text-ink md:grid md:grid-cols-[72px_1fr] md:bg-[linear-gradient(to_right,#111111_72px,transparent_72px)] lg:grid-cols-[256px_1fr] lg:bg-[linear-gradient(to_right,#111111_256px,transparent_256px)]">
      {/* the dark rail: the one dark block of the app; the page itself stays light */}
      {/* behind the phone's status bar (light text): dark, also while scrolling. Zero height in a browser. */}
      <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[env(safe-area-inset-top)] bg-[#111111] print:hidden" />
      {/* phones: a slim top bar; the tab bar at the bottom carries the navigation */}
      <header data-theme="dark" className="print:hidden sticky top-0 z-40 flex items-center justify-between bg-surface px-4 pb-2 pt-[calc(env(safe-area-inset-top)+0.5rem)] text-ink md:hidden">
        <div className="flex min-w-0 flex-1 items-center gap-1">{role && <BackButton coach={role === 'coach'} place="bar" />}
        <Link href="/app" aria-label={tx('Trainbord, home')} className="min-w-0"><BrandLogo brand={brand} /></Link></div>
        <div className="flex shrink-0 items-center">
        {role && consent === 'ok' && <BellaButton place="bar" />}
        {role && consent === 'ok' && <NotificationBell coach={role === 'coach'} place="bar" />}
        {role && (
          <Link href="/app/settings" aria-label={tx('Settings')} className="flex size-11 items-center justify-center rounded-full text-muted transition-colors hover:text-ink aria-[current=page]:text-gold"
            aria-current={pathname.startsWith('/app/settings') ? 'page' : undefined}><SettingsIcon /></Link>
        )}
        </div>
      </header>
      {/* tablets and computers: the grouped sidebar (icons only below 1024 px) */}
      <aside data-theme="dark" className="print:hidden bg-surface px-3 pb-4 pt-[max(1.25rem,calc(env(safe-area-inset-top)+0.5rem))] text-ink max-md:hidden md:sticky md:top-0 md:h-dvh lg:px-4">
        {role && session
          ? <Sidebar role={role} accountRole={accountRole} name={name} email={session.user.email ?? ''} brand={brand} onSignOut={() => supabase.auth.signOut()} />
          : <Link href="/app" aria-label={tx('Trainbord, home')} className="flex h-11 items-center max-lg:justify-center lg:px-2"><BrandLogo brand={brand} /></Link>}
      </aside>
      <main className={`mx-auto w-full max-w-[1080px] px-5 py-8 sm:px-8 ${role ? 'max-md:pb-[calc(6rem+env(safe-area-inset-bottom))]' : 'pb-[max(2rem,env(safe-area-inset-bottom))]'} lg:py-12 lg:pb-[max(3rem,env(safe-area-inset-bottom))]`}>
        {role && !pathname.startsWith('/app/workout') && <OfflineNote />}
        {joinError && <p role="alert" className="mb-6 rounded-md border border-danger/40 px-4 py-3 text-sm text-danger">{tx('Your coach\'s invite could not be accepted:')}{' '}{joinError}</p>}
        {profileError ? <p role="alert" className="text-danger">{tx('Your profile could not be loaded. Check your connection and reload the page.')}</p>
          : session && role && consent && consent !== 'ok' ? <ConsentGate userId={session.user.id} again={consent === 'again'} askBirth={askBirth} onDone={() => { setConsent('ok'); setAskBirth(false); }} />
          : session && role && guardian && !guardian.account_ok ? <GuardianGate status={guardian} onCheck={() => setGv((x) => x + 1)} />
          : session && role ? <RoleContext value={role}>{guardian && <GuardianNote status={guardian} />}{children}</RoleContext> : <p className="text-muted">{tx('Loading…')}</p>}
        {session && consent === 'ok' && <HealthSync />}
      </main>
      {role && <TabBar role={role} />}
      {session && role && consent === 'ok' && <RoleContext value={role}><BellaButton place="page" /><Bella /><HealthFirst /></RoleContext>}
    </div>
  );
}

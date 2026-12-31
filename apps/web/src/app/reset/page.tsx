'use client';
import { useT } from '@/lib/i18n';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Logo } from '@/components/logo';
import { pendingInvite } from '@/lib/invite';
import { supabase } from '@/lib/supabase';
import { PasswordInput } from '@/components/password-input';
import { SubmitButton } from '@/components/submit-button';
import { BackToApp } from '@/components/back-to-app';
import { type From, readFrom } from '@/lib/from-app';

// Landing page of the password-reset e-mail: the link signs the person in for this one purpose,
// here they choose a new password and continue (to a pending invite if there is one).

export default function ResetPage() {
  const tx = useT();
  const router = useRouter();
  const [ready, setReady] = useState<boolean | null>(null);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [back, setBack] = useState<From | null>(null);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((e, s) => { if (s || e === 'PASSWORD_RECOVERY') setReady(true); });
    supabase.auth.getSession().then(({ data: d }) => { if (d.session) setReady(true); });
    // the link carries its session in the URL; give the client a moment to read it before calling it expired
    const t = setTimeout(() => setReady((r) => r ?? false), 2500);
    return () => { data.subscription.unsubscribe(); clearTimeout(t); };
  }, []);

  async function save(form: FormData) {
    const pw = String(form.get('password') ?? ''), again = String(form.get('again') ?? '');
    if (pw.length < 10) return setError(tx('Use a password of at least 10 characters.'));
    if (pw !== again) return setError(tx('The two passwords are not the same.'));
    setPending(true); setError('');
    const { error } = await supabase.auth.updateUser({ password: pw });
    setPending(false);
    if (error) return setError(error.code === 'weak_password' ? tx('This password is too easy to guess or appeared in a data breach. Choose another.')
      : error.code === 'same_password' ? tx('Choose a password that differs from your old one.') : tx('The password could not be saved. Open the link from the e-mail again.'));
    const f = readFrom(new URLSearchParams(location.search).get('app'));
    if (f) return setBack(f);   // asked for in the app: the new password is typed there
    const invite = pendingInvite();
    router.replace(invite ? `/join?t=${invite}` : '/app');
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-[400px] flex-col px-6 pb-8 pt-[calc(env(safe-area-inset-top)+2rem)]">
      <Link href="/" aria-label={tx('Trainbord home')}><Logo size={30} /></Link>
      <div className="my-auto py-12">
        {ready === null && <p role="status" className="text-muted">{tx('One moment…')}</p>}
        {ready === false && (
          <div role="alert">
            <h1 className="text-[44px]">{tx('This link has expired')}</h1>
            <p className="mt-4 text-muted">{tx('Reset links work once and for a limited time. Ask for a new one and open the newest e-mail.')}</p>
            <Link href="/login?mode=forgot" className="btn btn-primary mt-8 w-full">{tx('Send a new link')}</Link>
          </div>
        )}
        {back && <div role="status"><h1 className="text-[44px]">{tx('Your new password is saved')}</h1><p className="mt-4 text-muted">{tx('Go back to the Trainbord app and sign in with your new password.')}</p><BackToApp from={back} /></div>}
        {ready && !back && (
          <>
            <h1 className="text-[44px]">{tx('Choose a new password')}</h1>
            <form action={save} className="mt-8 space-y-5">
              <label className="block"><span className="mb-2 block text-sm font-semibold">{tx('New password')}</span>
                <PasswordInput name="password" required minLength={10} autoComplete="new-password" /></label>
              <label className="block"><span className="mb-2 block text-sm font-semibold">{tx('Repeat the new password')}</span>
                <PasswordInput name="again" required minLength={10} autoComplete="new-password" /></label>
              {error && <p role="alert" className="text-sm font-medium text-danger">{error}</p>}
              <SubmitButton className="btn btn-primary w-full" busy={pending}>{pending ? tx('Saving…') : tx('Save and sign in')}</SubmitButton>
            </form>
          </>
        )}
      </div>
    </main>
  );
}

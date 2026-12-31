'use client';
// Where the confirmation mail lands for an account that was made in the app: the browser cannot sign in the app, so it sends people back.
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { BackToApp } from '@/components/back-to-app';
import { Logo } from '@/components/logo';
import { readFrom } from '@/lib/from-app';
import { useT } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';

export function Confirmed() {
  const tx = useT(), from = readFrom(useSearchParams().get('app'));
  const [ok, setOk] = useState<boolean | null>(null);
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_e, s) => { if (s) setOk(true); });
    supabase.auth.getSession().then(({ data: d }) => { if (d.session) setOk(true); });
    const t = setTimeout(() => setOk((x) => x ?? false), 2500);   // the link carries the proof in the address; reading it takes a moment
    return () => { data.subscription.unsubscribe(); clearTimeout(t); };
  }, []);
  return (
    <main className="mx-auto flex min-h-dvh max-w-[400px] flex-col px-6 pb-8 pt-[calc(env(safe-area-inset-top)+2rem)]">
      <Logo size={30} />
      <div className="my-auto py-12" role="status">
        {ok === null ? <p className="text-muted">{tx('One moment…')}</p> : (
          <>
            <h1 className="text-[44px]">{ok ? tx('Your e-mail is confirmed') : tx('This link was already used')}</h1>
            <p className="mt-4 text-muted">{ok ? tx('Go back to the Trainbord app. You are signed in there by itself.') : tx('Links work once and for a limited time. Your address may already be confirmed: go back to the app and sign in with your e-mail address and password.')}</p>
            <BackToApp from={from} />
            <p className="mt-8 text-sm text-muted"><Link href={ok ? '/app' : '/login'} className="underline underline-offset-4 hover:text-ink">{tx('Go on in this browser')}</Link></p>
          </>
        )}
      </div>
    </main>
  );
}

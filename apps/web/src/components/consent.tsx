'use client';
import { TextMorph } from '@/components/motion';
import { useT } from '@/lib/i18n';
import Link from 'next/link';
import { useState } from 'react';
import { ageOn, giveConsent } from '@/lib/privacy';
import { supabase } from '@/lib/supabase';
import { friendly } from '@/lib/errors';

// Shown once (and again after an important change to the privacy statement) before the app opens.
// Health data needs its own, explicit consent (art. 9 GDPR); without it the app cannot coach you.

export function ConsentGate({ userId, again, onDone, askBirth }: { userId: string; again: boolean; onDone: () => void; askBirth: boolean }) {
  const tx = useT();
  const [birth, setBirth] = useState('');
  const [privacy, setPrivacy] = useState(false);
  const [health, setHealth] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const today = new Date().toISOString().slice(0, 10);
  const birthOk = /^\d{4}-\d{2}-\d{2}$/.test(birth) && birth >= '1900-01-01' && birth <= today;

  async function go() {
    setBusy(true); setError('');
    try { await giveConsent(userId, askBirth ? birth : undefined); onDone(); }
    catch (e) { setBusy(false); setError(friendly(e)); }
  }

  return (
    <section aria-labelledby="h-consent" className="mx-auto max-w-[640px]">
      <h1 id="h-consent" className="text-[clamp(32px,4.5vw,48px)]">{again ? tx('Our privacy statement changed') : tx('Before you start')}</h1>
      <p className="mt-3 text-lg text-muted">
        {tx('Trainbord keeps your training, recovery and nutrition so you and your coach can follow your progress. Read what we keep and why, then confirm below.')}
      </p>
      <Link href="/privacy" target="_blank" className="mt-3 inline-block font-semibold underline underline-offset-4">{tx('Read the privacy statement (opens in a new tab)')}</Link>

      <div className="mt-6 space-y-3">
        {askBirth && (
          <label className="block rounded-lg border border-line bg-surface p-4">
            <span className="block font-semibold">{tx('Your date of birth')}</span>
            <span className="block text-sm text-muted">{tx('Under 18, a parent or guardian has to agree to some parts. You enter this once.')}</span>
            <input type="date" required value={birth} max={today} min="1900-01-01" onChange={(e) => setBirth(e.target.value)} className="field mt-2 w-auto" />
            {birth && birthOk && ageOn(birth) < 18 && <span className="mt-2 block text-sm">{tx('You are')}{' '}{ageOn(birth)}{tx('. After this step you can send a parent a link to agree')}{ageOn(birth) < 13 ? tx('; until then the app waits') : ''}.</span>}
          </label>
        )}
        <label className="flex cursor-pointer gap-3 rounded-lg border border-line bg-surface p-4 has-checked:border-ink">
          <input type="checkbox" checked={privacy} onChange={(e) => setPrivacy(e.target.checked)} className="mt-1 size-5 shrink-0 accent-[var(--ember)]" />
          <span>{tx('I have read the privacy statement and agree to it.')}</span>
        </label>
        <label className="flex cursor-pointer gap-3 rounded-lg border border-line bg-surface p-4 has-checked:border-ink">
          <input type="checkbox" checked={health} onChange={(e) => setHealth(e.target.checked)} className="mt-1 size-5 shrink-0 accent-[var(--ember)]" />
          <span>
            {tx('I explicitly agree that Trainbord stores my')}{' '}<b>{tx('health data')}</b>{' '}{tx('(sleep, how I feel, soreness, stress, food, body weight and measurements) and shares it with the coach I connect to, to guide my training.')}
            <span className="mt-1 block text-sm text-muted">{tx('You can withdraw this at any time by deleting your account in Settings; everything is then removed.')}</span>
          </span>
        </label>
      </div>
      {error && <p role="alert" className="mt-3 text-sm text-danger">{tx(error)}</p>}
      <div className="mt-6 flex flex-wrap gap-3">
        <button onClick={go} disabled={!privacy || !health || busy || (askBirth && !birthOk)} className="btn btn-primary"><TextMorph>{busy ? tx('Saving…') : tx('Agree and continue')}</TextMorph></button>
        <button onClick={() => supabase.auth.signOut()} className="btn btn-quiet">{tx('Not now, sign out')}</button>
      </div>
      <p className="mt-3 text-sm text-muted">{tx('Both are needed to use Trainbord: without your health data the app cannot coach you.')}</p>
    </section>
  );
}

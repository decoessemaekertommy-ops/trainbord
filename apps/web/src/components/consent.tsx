'use client';
import Link from 'next/link';
import { useState } from 'react';
import { giveConsent } from '@/lib/privacy';
import { supabase } from '@/lib/supabase';

// Shown once (and again after an important change to the privacy statement) before the app opens.
// Health data needs its own, explicit consent (art. 9 GDPR); without it the app cannot coach you.

export function ConsentGate({ userId, again, onDone }: { userId: string; again: boolean; onDone: () => void }) {
  const [privacy, setPrivacy] = useState(false);
  const [health, setHealth] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function go() {
    setBusy(true); setError('');
    try { await giveConsent(userId); onDone(); }
    catch (e) { setBusy(false); setError((e as Error).message); }
  }

  return (
    <section aria-labelledby="h-consent" className="mx-auto max-w-[640px]">
      <h1 id="h-consent" className="text-[clamp(32px,4.5vw,48px)]">{again ? 'Our privacy statement changed' : 'Before you start'}</h1>
      <p className="mt-3 text-lg text-muted">
        Trainbord keeps your training, recovery and nutrition so you and your coach can follow your progress. Read what we keep and why, then confirm below.
      </p>
      <Link href="/privacy" target="_blank" className="mt-3 inline-block font-semibold underline underline-offset-4">Read the privacy statement (opens in a new tab)</Link>

      <div className="mt-6 space-y-3">
        <label className="flex cursor-pointer gap-3 rounded-lg border border-line bg-surface p-4 has-checked:border-ink">
          <input type="checkbox" checked={privacy} onChange={(e) => setPrivacy(e.target.checked)} className="mt-1 size-5 shrink-0 accent-[var(--ember)]" />
          <span>I have read the privacy statement and agree to it.</span>
        </label>
        <label className="flex cursor-pointer gap-3 rounded-lg border border-line bg-surface p-4 has-checked:border-ink">
          <input type="checkbox" checked={health} onChange={(e) => setHealth(e.target.checked)} className="mt-1 size-5 shrink-0 accent-[var(--ember)]" />
          <span>
            I explicitly agree that Trainbord stores my <b>health data</b> (sleep, how I feel, soreness, stress, food, body weight and measurements)
            and shares it with the coach I connect to, to guide my training.
            <span className="mt-1 block text-sm text-muted">You can withdraw this at any time by deleting your account in Settings; everything is then removed.</span>
          </span>
        </label>
      </div>
      {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
      <div className="mt-6 flex flex-wrap gap-3">
        <button onClick={go} disabled={!privacy || !health || busy} className="btn btn-primary">{busy ? 'Saving…' : 'Agree and continue'}</button>
        <button onClick={() => supabase.auth.signOut()} className="btn btn-quiet">Not now, sign out</button>
      </div>
      <p className="mt-3 text-sm text-muted">Both are needed to use Trainbord: without your health data the app cannot coach you.</p>
    </section>
  );
}

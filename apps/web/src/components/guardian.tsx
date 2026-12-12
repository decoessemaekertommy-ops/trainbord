'use client';
// For someone under 18: ask a parent or guardian to agree, through a link they share.
// Under 13 the app waits (GuardianGate); from 13 to 17 the app works, without health data, until a parent agrees.
import Link from 'next/link';
import { useState } from 'react';
import { shareLink } from '@/lib/invite';
import { type GuardianStatus, makeParentLink } from '@/lib/guardian';
import { supabase } from '@/lib/supabase';

const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });

export function ParentLink({ status, onCheck }: { status: GuardianStatus; onCheck: () => void }) {
  const [url, setUrl] = useState('');
  const [msg, setMsg] = useState('');
  async function make() {
    const r = await makeParentLink();
    if ('error' in r) return setMsg(r.error);
    setUrl(r.url); setMsg('');
  }
  return (
    <div>
      {url ? (
        <>
          <p>Send this link to your mother, father or guardian. They do not need an account. It works for 14 days and is shown only now.</p>
          <p className="mt-2 break-all rounded-md border border-line bg-raised px-3 py-2 font-semibold">{url}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button onClick={async () => { const r = await shareLink(url, 'Can you agree to my Trainbord account?'); setMsg(r === 'copied' ? 'Link copied.' : r === 'shared' ? '' : 'Could not copy. Select the link and copy it yourself.'); }} className="btn btn-primary">Copy or share</button>
            <button onClick={onCheck} className="btn btn-quiet">My parent agreed, check again</button>
          </div>
        </>
      ) : (
        <div className="flex flex-wrap gap-2">
          <button onClick={make} className="btn btn-primary">{status.pending ? 'Make a new link' : 'Make a link for my parent'}</button>
          {status.pending && <button onClick={onCheck} className="btn btn-quiet">Check again</button>}
        </div>
      )}
      {status.pending && !url && <p className="mt-2 text-sm text-muted">A link ending in …{status.pending.hint} is waiting, until {day(status.pending.expires_at)}. A new link replaces it.</p>}
      {msg && <p role="status" className="mt-2 text-sm">{msg}</p>}
    </div>
  );
}

/** Under 13 without a parent's agreement: the app waits. */
export function GuardianGate({ status, onCheck }: { status: GuardianStatus; onCheck: () => void }) {
  return (
    <section aria-labelledby="h-parent" className="mx-auto max-w-[640px]">
      <h1 id="h-parent" className="text-[clamp(32px,4.5vw,48px)]">First, ask a parent</h1>
      <p className="mt-3 text-lg text-muted">You are younger than 13. The law says a parent or guardian has to agree before you use Trainbord. Make a link and send it to them: they read what Trainbord keeps and agree on their phone.</p>
      <div className="mt-6"><ParentLink status={status} onCheck={onCheck} /></div>
      <button onClick={() => supabase.auth.signOut()} className="mt-8 text-sm text-muted underline underline-offset-4">Sign out</button>
    </section>
  );
}

/** From 13 to 17 without agreement: a quiet note at the top of the app. */
export function GuardianNote({ status }: { status: GuardianStatus }) {
  if (!status.minor || status.health_ok) return null;
  return (
    <p className="mb-6 rounded-md border border-line bg-surface px-4 py-3 text-sm">
      You are under 18, so a parent has to agree before Trainbord keeps your sleep, recovery and other health data. Until then those parts stay off.{' '}
      <Link href="/app/settings#parent" className="font-semibold underline underline-offset-4">Ask a parent</Link>
    </p>
  );
}

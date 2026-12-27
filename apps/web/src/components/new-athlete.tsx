'use client';
import { useT } from '@/lib/i18n';
// One place to get a new athlete in: add them yourself (no account needed), or invite them to make their own account.
import { useState } from 'react';
import { AddAthlete } from '@/app/app/athletes/add-form';
import { InviteClients } from '@/components/invite-clients';

const WAYS = [
  { k: 'add', t: 'Add yourself', d: 'Enter a name and start planning and logging right away. No account needed; you can invite them later.' },
  { k: 'invite', t: 'Invite to sign up', d: 'Send a link or a code. They make their own account and join you. You do the intake together.' },
] as const;

export function NewAthlete({ onAdded }: { onAdded: () => void }) {
  const tx = useT();
  const [way, setWay] = useState<'add' | 'invite'>('add');
  return (
    <section aria-labelledby="h-new-athlete" className="rounded-lg border border-line bg-surface">
      <h2 id="h-new-athlete" className="px-5 pt-5 text-[24px]">{tx('Add a client')}</h2>
      <div role="tablist" aria-label={tx('How to add an athlete')} className="mt-4 grid gap-2 px-5 sm:grid-cols-2">
        {WAYS.map((w) => (
          <button key={w.k} role="tab" id={`tab-${w.k}`} aria-selected={way === w.k} aria-controls={`panel-${w.k}`} onClick={() => setWay(w.k)}
            className={`rounded-md border p-4 text-left transition-colors ${way === w.k ? 'border-ember bg-raised' : 'border-line hover:border-muted'}`}>
            <span className="flex items-center gap-2 font-semibold">
              <span aria-hidden="true" className={`grid size-5 place-items-center rounded-full border-2 ${way === w.k ? 'border-ember' : 'border-line'}`}>
                {way === w.k && <span className="size-2 rounded-full bg-ember" />}
              </span>
              {tx(w.t)}
            </span>
            <span className="mt-1 block text-sm text-muted">{tx(w.d)}</span>
          </button>
        ))}
      </div>
      <div className="mt-2 border-t border-line p-5" role="tabpanel" id={`panel-${way}`} aria-labelledby={`tab-${way}`}>
        {way === 'add' ? <AddAthlete bare onAdded={onAdded} /> : <InviteClients bare />}
      </div>
    </section>
  );
}

'use client';
// Bella before a training: when the watch says the body has not recovered, or after six training days in a row, she advises rest.
// It is advice. Nothing moves until the person taps the button, and "I feel fine" puts her away for the day.
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { restAdvice, type WatchReadiness } from '@trainbord/core/recovery';
import { BellaFigure } from '@/components/bella-figure';
import { leaveDraft } from '@/components/thread';
import { friendly } from '@/lib/errors';
import { useT } from '@/lib/i18n';

const KEY = 'tb-bella-rest';
const put = (day: string) => { try { localStorage.setItem(KEY, day); } catch { /* storage blocked: she asks again */ } };
const away = (day: string) => { try { return localStorage.getItem(KEY) === day; } catch { return false; } };

export function BellaRest({ r, streak, day, own, moveTo, onMove, coach }: {
  r: WatchReadiness | null; streak: number; day: string;
  own: boolean;                    // an own training is still open today
  moveTo: string; onMove: () => Promise<void>;
  coach?: string;                  // today's training is with this coach
}) {
  const tx = useT(), router = useRouter();
  const [gone, setGone] = useState(() => away(day));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const a = restAdvice(r, streak);
  if (!a || gone) return null;
  const rest = a.kind === 'rest' && !coach;   // with a coach, the coach decides: she only says to take it easy
  const quiet = 'btn min-h-11 border border-ground/30 text-ground hover:bg-ground/10';
  return (
    <div role="status" className="mt-4 rounded-md bg-ground/10 p-4">
      <div className="flex items-start gap-4">
        <BellaFigure size={76} className="-ml-1" />
        <div className="min-w-0 flex-1">
          <p className="font-display text-[22px] leading-tight">{rest ? tx('Bella says: better rest today') : tx('Bella says: keep it easy today')}</p>
          <p className="mt-1 text-sm text-ground/80">{a.why.map((w) => tx(w, { n: streak })).join(' ')} {rest ? tx('Rest makes you stronger too. Your Bella loses nothing by it.') : coach ? '' : tx('Take a bit less weight or a slower pace.')}</p>
          {coach && <p className="mt-1 text-sm text-ground/80">{tx('Tell {n} how you feel, so the training can be adapted.', { n: coach })}</p>}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {coach && <button type="button" className="btn btn-volt min-h-11 max-w-full whitespace-normal py-2 leading-snug" onClick={() => { leaveDraft(tx('I have not recovered well today. Can we take it easier?')); router.push('/app/messages'); }}>{tx('Tell my coach')}</button>}
        {rest && own && (
          <button type="button" disabled={busy} className="btn btn-volt min-h-11 max-w-full whitespace-normal py-2 leading-snug" onClick={async () => {
            setBusy(true); setError('');
            try { await onMove(); put(day); setGone(true); } catch (e) { setError(friendly(e)); }
            setBusy(false);
          }}>{tx('Move my training to {d}', { d: moveTo })}</button>
        )}
        <a href="#recovery" className={quiet}>{tx('Recovery routines')}</a>
        <button type="button" className={quiet} onClick={() => { put(day); setGone(true); }}>{tx('I feel fine')}</button>
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-volt">{tx(error)}</p>}
      <p className="mt-3 text-xs text-ground/60">{tx('This is advice, not a diagnosis. Feeling ill or in pain? Then do not train and ask a doctor when in doubt.')}</p>
    </div>
  );
}

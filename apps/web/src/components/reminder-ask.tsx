'use client';
// One question on the home screen, once there is a training coming: a reminder on your training days? One tap, and it is gone.
import { useEffect, useState } from 'react';
import { toast } from '@/lib/toast';
import { friendly } from '@/lib/errors';
import { useT } from '@/lib/i18n';
import { pushState, turnOn } from '@/lib/push';

const KEY = 'tb-remind-asked';
export function ReminderAsk() {
  const tx = useT(), [show, setShow] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState('');
  useEffect(() => {
    try { if (localStorage.getItem(KEY) === '1') return; } catch { /* storage blocked: ask */ }
    let live = true; pushState().then((s) => { if (live && s === 'off') setShow(true); }).catch(() => {});
    return () => { live = false; };
  }, []);
  if (!show) return null;
  const close = () => { try { localStorage.setItem(KEY, '1'); } catch { /* storage blocked */ } setShow(false); };
  async function yes() {
    setBusy(true); setError('');
    try { await turnOn(); close(); toast(tx('You get a reminder on your training days.')); } catch (e) { setError(friendly(e)); }
    setBusy(false);
  }
  return (
    <section aria-labelledby="h-remind" className="mt-4 rounded-lg border border-gold bg-surface p-5">
      <h2 id="h-remind" className="text-[24px] leading-tight">{tx('A reminder on your training days?')}</h2>
      <p className="mt-1 text-sm text-muted">{tx('In the morning you see what is planned. Nothing else. You choose the hour in Settings.')}</p>
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2"><button type="button" onClick={yes} disabled={busy} className="btn btn-primary max-sm:w-full">{busy ? tx('Turning on…') : tx('Yes, remind me')}</button><button type="button" onClick={close} className="min-h-11 text-sm text-muted underline underline-offset-4 hover:text-ink">{tx('Not now')}</button></div>
      {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
    </section>
  );
}

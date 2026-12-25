'use client';
import { dateLocale, useT } from '@/lib/i18n';
// Settings → Watch & health. In the phone app: connect Apple Health / Health Connect, sync now, disconnect.
// In a browser: what the app does and where to get it.
import { useState, useSyncExternalStore } from 'react';
import { connectHealth, disconnectHealth, healthState, inApp, providerName, syncHealth } from '@/lib/health';

const noop = () => () => {};

/** `compact`: just the button and a status line, for the Recovery card. */
export function HealthConnect({ compact = false }: { compact?: boolean }) {
  const tx = useT();
  const app = useSyncExternalStore(noop, inApp, () => false);
  const [state, setState] = useState(() => (typeof window === 'undefined' ? { connected: false } : healthState()));
  const [busy, setBusy] = useState<'connect' | 'sync' | 'off' | null>(null);
  const [msg, setMsg] = useState('');

  if (!app && compact) return (
    <p className="text-sm text-muted">{tx('Connect your watch in the Trainbord app for iPhone or Android: Apple Health or Health Connect, with Apple Watch, Garmin, Polar, Coros, Fitbit and more.')}</p>
  );
  if (!app) {
    return (
      <div className="space-y-2">
        <p>{tx('In the Trainbord app for iPhone and Android, your watch data comes in by itself: through Apple Health on iPhone and Health Connect on Android. That works with Apple Watch, Garmin, Polar, Coros, Suunto, Fitbit and other watches that share with those apps.')}</p>
        <p className="text-sm text-muted">{tx('Sleep, resting heart rate and HRV give you a readiness score every morning, and a workout from your watch ticks off the session planned that day.')}</p>
      </div>
    );
  }

  async function run(what: 'connect' | 'sync' | 'off') {
    setBusy(what); setMsg('');
    try {
      if (what === 'connect') {
        const err = await connectHealth();
        if (err) setMsg(err);
        else setMsg((await syncHealth(true, 30)) ?? '');
      } else if (what === 'sync') {
        setMsg((await syncHealth(true, 7)) ?? '');
      } else {
        if (!confirm(tx('Stop syncing with {a} and remove the data it sent to Trainbord? Sessions it ticked off stay done.', { a: providerName() }))) return;
        setMsg((await disconnectHealth()) ?? tx('Disconnected. To revoke access completely, turn Trainbord off in {a} too.', { a: providerName() }));
      }
    } catch {
      setMsg(tx('{a} did not respond. Try again.', { a: providerName() }));
    } finally {
      setState(healthState()); setBusy(null);
    }
  }

  if (compact) return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      {state.connected ? (
        <>
          <span className="text-sm"><span className="font-semibold text-turf">{providerName()} {tx('connected')}</span>{state.last ? <span className="text-muted"> {tx('· synced')}{' '}{new Date(state.last).toLocaleTimeString(dateLocale(), { hour: '2-digit', minute: '2-digit' })}</span> : null}</span>
          <button className="btn btn-quiet min-h-10 px-3 text-sm" disabled={!!busy} onClick={() => run('sync')}>{busy === 'sync' ? tx('Syncing…') : tx('Sync now')}</button>
        </>
      ) : (
        <button className="btn btn-primary" disabled={!!busy} onClick={() => run('connect')}>{busy === 'connect' ? tx('Connecting…') : tx('Connect {a}', { a: providerName() })}</button>
      )}
      {msg && <p role="status" className="w-full text-sm">{msg}</p>}
    </div>
  );

  return (
    <div className="space-y-4">
      {state.connected ? (
        <>
          <p><span className="font-semibold text-turf">{tx('Connected to')}{' '}{providerName()}.</span> {tx('Trainbord reads sleep, resting heart rate, HRV, steps, active calories and workouts each time you open the app.')}</p>
          {state.last ? <p className="text-sm text-muted">{tx('Last sync')}{' '}{new Date(state.last).toLocaleString(dateLocale(), { weekday: 'short', hour: '2-digit', minute: '2-digit' })}{state.result ? `: ${state.result}` : ''}</p> : null}
          <div className="flex flex-wrap gap-3">
            <button className="btn btn-primary" disabled={!!busy} onClick={() => run('sync')}>{busy === 'sync' ? tx('Syncing…') : tx('Sync now')}</button>
            <button className="btn btn-quiet" disabled={!!busy} onClick={() => run('off')}>{busy === 'off' ? tx('Disconnecting…') : tx('Disconnect')}</button>
          </div>
        </>
      ) : (
        <>
          <p>{tx('Connect')}{' '}{providerName()} {tx('so your watch data comes in by itself. Trainbord only reads: sleep, resting heart rate, HRV, steps, active calories and workouts. Your coach sees them next to your check-ins.')}</p>
          <button className="btn btn-primary" disabled={!!busy} onClick={() => run('connect')}>{busy === 'connect' ? tx('Connecting…') : tx('Connect {a}', { a: providerName() })}</button>
        </>
      )}
      {msg && <p role="status" className="text-sm">{msg}</p>}
    </div>
  );
}

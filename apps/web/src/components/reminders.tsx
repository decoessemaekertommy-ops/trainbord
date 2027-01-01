'use client';
import { useT } from '@/lib/i18n';
import { useEffect, useState } from 'react';
import { pushState, sendTest, turnOff, turnOn, type PushState } from '@/lib/push';
import { supabase, userId } from '@/lib/supabase';
import { friendly } from '@/lib/errors';
import { syncReminders } from '@/lib/training-reminders';

// Reminder settings for an athlete: push on this device, the weekly check-in reminder and the workout-day reminder.

type Settings = { checkin_on: boolean; checkin_dow: number; checkin_hour: number; workout_on: boolean; workout_hour: number };
const DEFAULTS: Settings = { checkin_on: true, checkin_dow: 7, checkin_hour: 18, workout_on: true, workout_hour: 8 };
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const hour = (h: number) => `${String(h).padStart(2, '0')}:00`;

export function Reminders() {
  const tx = useT();
  const [state, setState] = useState<PushState | null>(null);
  const [s, setS] = useState<Settings | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    let live = true;
    (async () => {
      const [st, { data }] = await Promise.all([
        pushState().catch(() => 'unsupported' as const),
        supabase.from('reminder_settings').select('checkin_on, checkin_dow, checkin_hour, workout_on, workout_hour').eq('user_id', await userId()).maybeSingle(),
      ]);
      if (live) { setState(st); setS(data ?? DEFAULTS); }
    })();
    return () => { live = false; };
  }, []);

  async function save(patch: Partial<Settings>) {
    const next = { ...(s ?? DEFAULTS), ...patch };
    setS(next); setMsg(null);
    const { error } = await supabase.from('reminder_settings').upsert({ ...next, tz: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Brussels' }, { onConflict: 'user_id' });
    if (error) return setMsg({ ok: false, text: tx('Your reminder times were not saved. Try again.') });
    syncReminders();
  }

  async function act(f: () => Promise<unknown>, after: PushState, done?: string) {
    setBusy(true); setMsg(null);
    try { await f(); setState(after); if (done) setMsg({ ok: true, text: done }); }
    catch (e) { setMsg({ ok: false, text: friendly(e) }); setState(await pushState().catch(() => 'unsupported' as const)); }
    setBusy(false);
  }

  async function test() {
    setBusy(true); setMsg(null);
    const err = await sendTest();
    setMsg(err ? { ok: false, text: err } : { ok: true, text: tx('Test sent. It should appear within a few seconds.') });
    setBusy(false);
  }

  if (!state || !s) return <p className="text-muted">{tx('Loading…')}</p>;
  return (
    <div className="space-y-6">
      <div>
        <p className="font-semibold">{tx('Notifications on this device')}</p>
        {state === 'on' && (
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <span className="text-sm">{tx('On')}</span>
            <button className="btn btn-quiet" disabled={busy} onClick={test}>{tx('Send a test')}</button>
            <button className="btn btn-quiet" disabled={busy} onClick={() => act(turnOff, 'off', tx('Notifications are off on this device.'))}>{tx('Turn off')}</button>
          </div>
        )}
        {state === 'off' && (
          <div className="mt-2">
            <p className="text-sm text-muted">{tx('Turn them on separately on every phone or computer you use.')}</p>
            <button className="btn btn-primary mt-3" disabled={busy} onClick={() => act(turnOn, 'on', tx('Notifications are on. Send a test to check.'))}>
              {busy ? tx('Turning on…') : tx('Turn on notifications')}
            </button>
          </div>
        )}
        {state === 'install-first' && (
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">
            <li>{tx('On iPhone, notifications only work from the home screen app. Tap the Share button in Safari.')}</li>
            <li>{tx('Choose')}{' '}<span className="font-semibold">{tx('Add to Home Screen')}</span>.</li>
            <li>{tx('Open Trainbord from your home screen, sign in and come back to this page.')}</li>
          </ol>
        )}
        {state === 'blocked' && <p className="mt-2 text-sm">{tx('Notifications are blocked for this site. Allow them in your browser or phone settings, then reload this page.')}</p>}
        {state === 'unsupported' && <p className="mt-2 text-sm text-muted">{tx('This browser cannot show notifications. Try Chrome, Edge, Firefox or Safari (on iPhone from the home screen).')}</p>}
        {msg && <p role={msg.ok ? 'status' : 'alert'} className={`mt-3 text-sm ${msg.ok ? '' : 'text-danger'}`}>{tx(msg.text)}</p>}
      </div>

      <div className="border-t border-line pt-5">
        <label className="flex items-center gap-2 font-semibold">
          <input type="checkbox" checked={s.checkin_on} onChange={(e) => save({ checkin_on: e.target.checked })} />
          {tx('Weekly check-in reminder')}
        </label>
        <p className="mt-1 text-sm text-muted">{tx('Only when you have a coach and have not sent this week\'s check-in yet.')}</p>
        {s.checkin_on && (
          <div className="mt-3 flex flex-wrap gap-3">
            <label className="block"><span className="block text-xs text-muted">{tx('Check-in day')}</span>
              <select className="field mt-1 w-40" value={s.checkin_dow} onChange={(e) => save({ checkin_dow: Number(e.target.value) })}>
                {DAYS.map((d, i) => <option key={d} value={i + 1}>{tx(d)}</option>)}
              </select></label>
            <label className="block"><span className="block text-xs text-muted">{tx('Time')}</span>
              <select className="field mt-1 w-28" value={s.checkin_hour} onChange={(e) => save({ checkin_hour: Number(e.target.value) })}>
                {Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{hour(h)}</option>)}
              </select></label>
          </div>
        )}
      </div>

      <div className="border-t border-line pt-5">
        <label className="flex items-center gap-2 font-semibold">
          <input type="checkbox" checked={s.workout_on} onChange={(e) => save({ workout_on: e.target.checked })} />
          {tx('Reminder on training days')}
        </label>
        <p className="mt-1 text-sm text-muted">{tx('Tells you which session is planned that day and at what time.')}</p>
        {s.workout_on && (
          <label className="mt-3 block"><span className="block text-xs text-muted">{tx('Time')}</span>
            <select className="field mt-1 w-28" value={s.workout_hour} onChange={(e) => save({ workout_hour: Number(e.target.value) })}>
              {Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{hour(h)}</option>)}
            </select></label>
        )}
      </div>
    </div>
  );
}

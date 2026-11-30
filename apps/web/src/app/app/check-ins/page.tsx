'use client';
import type { Database } from '@trainbord/db';
import { useEffect, useState } from 'react';
import { fullName } from '@/lib/data';
import { supabase, userId } from '@/lib/supabase';

type CheckIn = Database['public']['Tables']['check_ins']['Row'] & { athletes: { first_name: string; last_name: string } | null };

const scores = [
  ['sleep_quality', 'Sleep'], ['energy', 'Energy'], ['stress', 'Stress'], ['soreness', 'Soreness'],
  ['motivation', 'Motivation'], ['nutrition_adherence', 'Nutrition'], ['training_adherence', 'Training'],
] as const;
// stress and soreness: a high score is bad
const tone = (k: string, v: number) => ((k === 'stress' || k === 'soreness') ? 6 - v : v) <= 2 ? 'text-danger' : '';

export default function CheckInsPage() {
  const [list, setList] = useState<CheckIn[] | null>(null);
  const [show, setShow] = useState<'open' | 'all'>('open');
  const [error, setError] = useState('');

  const [v, setV] = useState(0);
  useEffect(() => {
    let live = true;
    (async () => {
    let q = supabase.from('check_ins').select('*, athletes(first_name, last_name), coach_athletes!inner(coach_id)')
      .eq('coach_athletes.coach_id', await userId()).not('submitted_at', 'is', null)
      .order('week_start', { ascending: false }).limit(100);
    if (show === 'open') q = q.is('reviewed_at', null);
    const { data, error } = await q;
    if (!live) return;
    if (error) setError('Check-ins could not be loaded. Reload the page to try again.');
    setList((data as CheckIn[] | null) ?? []);
    })();
    return () => { live = false; };
  }, [show, v]);

  return (
    <>
      <title>Check-ins · Trainbord</title>
      <h1 className="text-[clamp(40px,5vw,56px)]">Check-ins</h1>
      <p className="mt-2 max-w-[60ch] text-muted">Every week your athletes rate sleep, energy, stress and more. Read them here and reply; they see your reply in their app.</p>
      <div role="tablist" aria-label="Which check-ins" className="mt-6 inline-flex rounded-md border border-line p-1">
        {(['open', 'all'] as const).map((v) => (
          <button key={v} role="tab" aria-selected={show === v} onClick={() => setShow(v)}
            className={`min-h-9 rounded px-4 text-sm ${show === v ? 'bg-raised font-semibold' : 'text-muted'}`}>{v === 'open' ? 'To review' : 'All'}</button>
        ))}
      </div>
      {error && <p role="alert" className="mt-4 text-danger">{error}</p>}
      {!list ? <p className="mt-8 text-muted">Loading check-ins…</p> : !list.length ? (
        <p className="mt-8 text-muted">{show === 'open' ? 'Nothing to review. New check-ins appear here as soon as an athlete sends one.' : 'No check-ins yet.'}</p>
      ) : (
        <ul className="mt-6 space-y-4">{list.map((c) => <Card key={c.id} c={c} onSaved={() => setV((x) => x + 1)} />)}</ul>
      )}
    </>
  );
}

function Card({ c, onSaved }: { c: CheckIn; onSaved: () => void }) {
  const [reply, setReply] = useState(c.coach_response);
  const [state, setState] = useState('');
  async function send() {
    setState('Saving…');
    const { error } = await supabase.from('check_ins').update({ coach_response: reply.trim(), reviewed_at: new Date().toISOString() }).eq('id', c.id);
    setState(error ? 'Not saved. Try again.' : 'Reply sent');
    if (!error) onSaved();
  }
  const week = new Date(c.week_start).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  return (
    <li className="rounded-lg border border-line bg-surface p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-lg font-semibold">{fullName(c.athletes)}</p>
        <p className="text-sm text-muted">Week of {week}{c.reviewed_at ? ' · replied' : ''}</p>
      </div>
      <dl className="mt-4 grid grid-cols-4 gap-px overflow-hidden rounded-md bg-line sm:grid-cols-8">
        {scores.map(([k, l]) => (
          <div key={k} className="bg-raised px-3 py-2.5">
            <dt className="text-xs text-muted">{l}</dt>
            <dd className={`figure mt-1 text-3xl ${c[k] != null ? tone(k, c[k]!) : ''}`}>{c[k] ?? '–'}<span className="text-sm text-muted">/5</span></dd>
          </div>
        ))}
        <div className="bg-raised px-3 py-2.5">
          <dt className="text-xs text-muted">Weight</dt>
          <dd className="figure mt-1 text-3xl">{c.bodyweight_kg ?? '–'}<span className="text-sm text-muted"> kg</span></dd>
        </div>
      </dl>
      {[['Wins', c.wins], ['Struggles', c.struggles], ['Questions', c.questions]].filter(([, t]) => t).map(([l, t]) => (
        <p key={l} className="mt-3 max-w-[70ch]"><span className="font-semibold">{l}: </span><span className="text-muted">{t}</span></p>
      ))}
      <label className="mt-4 block">
        <span className="mb-1.5 block text-sm font-semibold">Your reply</span>
        <textarea value={reply} onChange={(e) => setReply(e.target.value)} rows={2} maxLength={4000} className="field py-2.5" placeholder="What stood out, what to change next week" />
      </label>
      <div className="mt-3 flex items-center gap-3">
        <button onClick={send} disabled={!reply.trim()} className="btn btn-primary">{c.reviewed_at ? 'Update reply' : 'Send reply'}</button>
        <span aria-live="polite" className="text-sm text-muted">{state}</span>
      </div>
    </li>
  );
}

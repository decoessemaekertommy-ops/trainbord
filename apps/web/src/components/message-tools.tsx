'use client';
// Two things a coach does for all clients at once: write one message to several of them (each gets it in their own
// conversation), and write the greeting that a new client gets by itself when they connect.
import { TextMorph } from '@/components/motion';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { workingCompany } from '@/lib/company';
import { useT } from '@/lib/i18n';
import { supabase, userId } from '@/lib/supabase';
import { toast } from '@/lib/toast';

type Client = { link: string; first: string; name: string; account: boolean };
const NAME = '{naam}';
const example = (text: string, first: string) => text.replaceAll(NAME, first);

export function MessageTools({ onSent }: { onSent: () => void }) {
  const tx = useT();
  const [open, setOpen] = useState<'' | 'many' | 'welcome'>('');
  const [clients, setClients] = useState<Client[] | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    (async () => {
      const [me, co] = await Promise.all([userId(), workingCompany()]);
      let q = supabase.from('coach_athletes').select('id, athletes(first_name, last_name, user_id)').eq('coach_id', me).in('status', ['active', 'paused']);
      if (co) q = q.eq('company_id', co);
      const [c, w] = await Promise.all([q.order('created_at'), supabase.from('trainer_profiles').select('welcome_message').eq('trainer_id', me).maybeSingle()]);
      if (!live) return;
      if (c.error || w.error) return setFailed(true);
      setClients(c.data.filter((r) => r.athletes?.user_id !== me).map((r) => ({ link: r.id, first: r.athletes?.first_name ?? '', name: `${r.athletes?.first_name ?? ''} ${r.athletes?.last_name ?? ''}`.trim(), account: !!r.athletes?.user_id })));
      setSaved(w.data?.welcome_message ?? '');
    })();
    return () => { live = false; };
  }, []);

  if (failed) return <p role="alert" className="mt-6 text-sm text-danger">{tx('Your clients could not be loaded. Reload the page.')}</p>;
  if (!clients || saved === null) return null;
  const toggle = (k: 'many' | 'welcome') => setOpen((x) => (x === k ? '' : k));
  return (
    <div className="mt-6">
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => toggle('many')} aria-expanded={open === 'many'} className="btn btn-quiet">{tx('Message several clients')}</button>
        <button type="button" onClick={() => toggle('welcome')} aria-expanded={open === 'welcome'} className="btn btn-quiet">{saved ? tx('Welcome message: on') : tx('Welcome message: off')}</button>
      </div>
      {open === 'many' && <Many clients={clients} onDone={() => { setOpen(''); onSent(); }} />}
      {open === 'welcome' && <Welcome saved={saved} onSaved={(t) => { setSaved(t); setOpen(''); }} />}
    </div>
  );
}

/** A text box with a button that puts the client's first name where the cursor is. */
function Text({ value, onChange, label, max }: { value: string; onChange: (v: string) => void; label: string; max: number }) {
  const tx = useT();
  const box = useRef<HTMLTextAreaElement>(null);
  function name() {
    const el = box.current, a = el?.selectionStart ?? value.length, b = el?.selectionEnd ?? a;
    if (value.length + NAME.length > max) return;
    onChange(value.slice(0, a) + NAME + value.slice(b));
    requestAnimationFrame(() => { el?.focus(); el?.setSelectionRange(a + NAME.length, a + NAME.length); });
  }
  return (
    <div>
      <label className="block"><span className="mb-1 block text-sm font-semibold">{label}</span>
        <textarea ref={box} value={value} onChange={(e) => onChange(e.target.value)} rows={7} maxLength={max} className="field w-full py-2.5" /></label>
      <button type="button" onClick={name} className="mt-2 text-sm font-semibold underline underline-offset-4">{tx('Insert first name')}</button>
      <p className="mt-1 text-xs text-muted">{tx('{x} becomes the first name of each client.', { x: NAME })}</p>
    </div>
  );
}

function Preview({ text, first }: { text: string; first: string }) {
  const tx = useT();
  if (!text.trim()) return null;
  return (
    <div className="mt-4">
      <p className="text-sm text-muted">{tx('This is what {n} sees', { n: first })}</p>
      <p className="mt-1 max-w-[60ch] whitespace-pre-wrap break-words rounded-lg bg-raised px-4 py-2.5">{example(text.trim(), first)}</p>
    </div>
  );
}

function Many({ clients, onDone }: { clients: Client[]; onDone: () => void }) {
  const tx = useT();
  const ready = clients.filter((c) => c.account), without = clients.filter((c) => !c.account);
  const [picked, setPicked] = useState<string[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const all = ready.length > 0 && picked.length === ready.length;

  async function send() {
    setBusy(true); setError('');
    const { data, error } = await supabase.rpc('broadcast_message', { p_links: picked, p_body: text.trim() });
    setBusy(false);
    if (error) return setError(tx('Not sent. Try again.'));
    const left = picked.filter((l) => !data.includes(l));
    if (left.length) {   // keep the ones that did not get it ticked
      setPicked(left); onlyToast(data.length);
      return setError(tx('Not sent to: {n}. Try again.', { n: ready.filter((c) => left.includes(c.link)).map((c) => c.name).join(', ') }));
    }
    onlyToast(data.length); onDone();
  }
  const onlyToast = (n: number) => { if (n) toast(n === 1 ? tx('Sent to 1 client.') : tx('Sent to {n} clients.', { n })); };

  if (!ready.length) return (
    <div className="mt-4 rounded-lg border border-line bg-surface p-5">
      <p>{tx('None of your clients has an account yet, so nobody can read a message. Invite them first.')}</p>
      <Link href="/app/athletes" className="btn btn-primary mt-4">{tx('Go to athletes')}</Link>
    </div>
  );
  return (
    <div className="mt-4 rounded-lg border border-line bg-surface p-5">
      <p className="text-sm text-muted">{tx('Everyone gets it in their own conversation. They do not see who else got it.')}</p>
      <fieldset className="mt-4">
        <legend className="text-sm font-semibold">{tx('To whom?')}</legend>
        <button type="button" onClick={() => setPicked(all ? [] : ready.map((c) => c.link))} className="mt-2 text-sm font-semibold underline underline-offset-4">{all ? tx('Select nobody') : tx('Select everyone ({n})', { n: ready.length })}</button>
        <ul className="mt-2 grid max-h-72 gap-x-6 overflow-y-auto sm:grid-cols-2">
          {ready.map((c) => (
            <li key={c.link}><label className="flex min-h-11 cursor-pointer items-center gap-3">
              <input type="checkbox" checked={picked.includes(c.link)} onChange={(e) => setPicked((x) => (e.target.checked ? [...x, c.link] : x.filter((l) => l !== c.link)))} className="size-5 shrink-0 accent-ink" />
              <span className="min-w-0 truncate">{c.name}</span>
            </label></li>
          ))}
        </ul>
        {!!without.length && <p className="mt-2 text-sm text-muted">{tx('No account yet, so not in the list: {n}.', { n: without.map((c) => c.name).join(', ') })}</p>}
      </fieldset>
      <div className="mt-5"><Text value={text} onChange={setText} label={tx('Message')} max={3000} /></div>
      {picked.length > 0 && <Preview text={text} first={ready.find((c) => c.link === picked[0])?.first ?? ''} />}
      {error && <p role="alert" className="mt-4 text-sm text-danger">{error}</p>}
      <button type="button" onClick={send} disabled={busy || !picked.length || !text.trim()} className="btn btn-primary mt-5">
        {busy ? tx('Sending…') : !picked.length ? tx('Choose who gets it') : picked.length === 1 ? tx('Send to 1 client') : tx('Send to {n} clients', { n: picked.length })}
      </button>
    </div>
  );
}

function Welcome({ saved, onSaved }: { saved: string; onSaved: (t: string) => void }) {
  const tx = useT();
  const [text, setText] = useState(() => saved || tx('Hi {naam}, welcome!\n\nThis is how you start:\n1. We do the intake together, you do not have to fill in anything yourself.\n2. Your training is on your start screen. Tap Start and tick off your sets.\n3. A question, or does something hurt? Send me a message here.\n\nGood luck!'));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function save(t: string) {
    setBusy(true); setError('');
    const { error } = await supabase.from('trainer_profiles').upsert({ trainer_id: await userId(), welcome_message: t }, { onConflict: 'trainer_id' });
    setBusy(false);
    if (error) return setError(tx('Not saved. Check your connection and try again.'));
    toast(t ? tx('The welcome message is on.') : tx('The welcome message is off.')); onSaved(t);
  }
  return (
    <div className="mt-4 rounded-lg border border-line bg-surface p-5">
      <p className="max-w-[65ch] text-sm text-muted">{tx('A new client gets this message from you by itself, once, as soon as they connect to you with their account. Clients who are already connected do not get it.')}</p>
      {!saved && <p className="mt-2 max-w-[65ch] text-sm font-semibold">{tx('It is off now. Read the text, change what you like and turn it on.')}</p>}
      <div className="mt-4"><Text value={text} onChange={setText} label={tx('Welcome message')} max={2000} /></div>
      <Preview text={text} first="Emma" />
      {error && <p role="alert" className="mt-4 text-sm text-danger">{error}</p>}
      <div className="mt-5 flex flex-wrap gap-2">
        <button type="button" onClick={() => save(text.trim())} disabled={busy || !text.trim() || text.trim() === saved} className="btn btn-primary"><TextMorph>{busy ? tx('Saving…') : saved ? tx('Save') : tx('Turn on')}</TextMorph></button>
        {saved && <button type="button" onClick={() => save('')} disabled={busy} className="btn btn-quiet">{tx('Turn off')}</button>}
      </div>
    </div>
  );
}

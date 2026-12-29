'use client';
// After a training: a short word from the coach. It is the first thing the client reads on their home screen.
import { TextMorph } from '@/components/motion';
import { useState } from 'react';
import { GiveHomework } from '@/components/homework';
import { toast } from '@/lib/toast';
import { savePatch } from '@/lib/offline-sets';
import { useT } from '@/lib/i18n';

const IDEAS = ['Strong work today!', 'Your technique is getting better every week.', 'Next time a bit heavier.', 'Rest well, you earned it.'];

export function CoachMessage({ id, athleteId, name, initial }: { id: string; athleteId: string; name: string; initial: string }) {
  const tx = useT();
  const [text, setText] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [state, setState] = useState('');
  const [busy, setBusy] = useState(false);
  const [homework, setHomework] = useState(false);
  async function send() {
    setBusy(true); setState('');
    const res = await savePatch('workouts', id, { coach_message: text.trim() });
    setBusy(false);
    if (res !== 'saved' && res !== 'waiting') return setState(tx('Not saved. Try again.'));
    setSaved(text.trim()); setText(text.trim());
    setState(res === 'waiting' ? tx('Saved on this phone. It is sent as soon as you are online.') : text.trim() ? tx('Sent. {n} sees it on the home screen.', { n: name }) : tx('Removed.'));
  }
  return (
    <section aria-labelledby="h-word" className="mt-10 rounded-lg border border-gold bg-surface p-5 print:hidden">
      <h2 id="h-word" className="text-xl">{tx('A word for {n}', { n: name })}</h2>
      <div className="mt-3 flex flex-wrap gap-2">{IDEAS.map((k) => <button key={k} type="button" onClick={() => { const add = tx(k); setText((t) => (t.includes(add) ? t : `${t.trim()} ${add}`.trim()).slice(0, 500)); setState(''); }} className="min-h-10 rounded-md border border-line px-3 text-left text-sm hover:border-ink">{tx(k)}</button>)}</div>
      <textarea value={text} onChange={(e) => { setText(e.target.value); setState(''); }} maxLength={500} rows={2} aria-labelledby="h-word" className="mt-3 w-full rounded-md border border-line bg-ground p-3" />
      <div className="mt-3 flex flex-wrap items-center gap-4">
        <button type="button" onClick={send} disabled={busy || text.trim() === saved} className="btn btn-primary"><TextMorph>{busy ? tx('Saving…') : saved ? tx('Save the change') : tx('Send')}</TextMorph></button>
        <button type="button" onClick={() => setHomework(true)} className="btn btn-quiet">{tx('Give homework')}</button>
        {state && <p role="status" className="text-sm text-muted">{state}</p>}
      </div>
      {homework && <GiveHomework athleteId={athleteId} name={name} onClose={() => setHomework(false)} onDone={() => { setHomework(false); toast(tx('Given. {n} sees it on the home screen.', { n: name })); }} />}
    </section>
  );
}

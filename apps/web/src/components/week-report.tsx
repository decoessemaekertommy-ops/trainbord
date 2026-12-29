'use client';
// The coach's Monday report: who trained well, who went quiet and who reported pain in the last seven days, each with a
// first version of a message. The coach always reads it and sends it.
import Link from 'next/link';
import { useState } from 'react';
import { leaveDraft } from '@/components/thread';
import { Modal } from '@/components/modal';
import { friendly } from '@/lib/errors';
import { useT } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';

export type Reported = { link: string; name: string; done: number; prs: string[]; pain: { area: string; level: number } | null; quiet: boolean; away: string | null };

export function WeekReport({ rows }: { rows: Reported[] }) {
  const tx = useT(), [all, setAll] = useState(false), [sent, setSent] = useState('');
  const pain = rows.filter((r) => r.pain), hurts = new Set(pain.map((r) => r.link));
  const good = rows.filter((r) => r.done >= 2 && !hurts.has(r.link)).sort((a, b) => b.done - a.done), quiet = rows.filter((r) => r.quiet && !r.away && !hurts.has(r.link)), away = rows.filter((r) => r.away);
  const first = (r: Reported) => r.name.split(' ')[0];
  const wellDone = (r: Reported) => (r.prs.length ? tx('Hi {n}, great week! {a} trainings and a new record on {p}. Keep it up!', { n: first(r), a: r.done, p: r.prs[0] }) : tx('Hi {n}, great week! {a} trainings done. Keep it up!', { n: first(r), a: r.done }));
  const part = (title: string, tone: string, list: Reported[], what: (r: Reported) => string, word: (r: Reported) => string, none: string) => (
    <div className="p-4 sm:p-5">
      <h3 className="flex items-center gap-2 font-sans text-base font-semibold"><span aria-hidden="true" className={`size-2.5 rounded-full ${tone}`} />{title} <span className="text-muted">{list.length}</span></h3>
      {!list.length ? <p className="mt-2 text-sm text-muted">{none}</p> : <ul className="mt-2 space-y-3">{list.slice(0, 8).map((r) => (
        <li key={r.link} className="flex items-center justify-between gap-3"><span className="min-w-0"><Link href={`/app/athletes/view?id=${r.link}`} className="block truncate font-medium underline-offset-4 hover:underline">{r.name}</Link><span className="block text-sm text-muted">{what(r)}</span></span>
          <Link href={`/app/messages?c=${r.link}`} onClick={() => leaveDraft(word(r))} className="btn btn-quiet min-h-10 shrink-0 px-3 text-sm">{tx('Message')}</Link></li>))}
        {list.length > 8 && <li className="text-sm text-muted">{tx('and {n} more', { n: list.length - 8 })}</li>}</ul>}
    </div>
  );
  return (
    <section id="week" aria-labelledby="h-week" className="mt-12 scroll-mt-20">
      <div className="flex flex-wrap items-end justify-between gap-3"><h2 id="h-week" className="text-[28px]">{tx('Your week in one view')}</h2>
        {good.length > 1 && !sent && <button type="button" onClick={() => setAll(true)} className="text-sm font-semibold underline underline-offset-4">{tx('Compliment all {n}', { n: good.length })}</button>}</div>
      <p className="text-sm text-muted">{tx('The last 7 days. Every message is ready for you to read, change and send.')}</p>
      {sent && <p role="status" className="mt-2 text-sm text-turf">{sent}</p>}
      <div className="mt-3 grid divide-line overflow-hidden rounded-lg border border-line bg-surface max-lg:divide-y lg:grid-cols-3 lg:divide-x">
        {part(tx('Trained well'), 'bg-turf', good, (r) => `${tx(r.done === 1 ? '1 training' : '{n} trainings', { n: r.done })}${r.prs.length ? ` · ${tx('new record')}` : ''}`, wellDone, tx('Nobody trained twice or more yet.'))}
        {part(tx('Went quiet'), 'bg-lane', quiet, () => tx('No training for a week'), (r) => tx('Hi {n}, I did not see you train this week. Everything all right? Tell me what fits, then we make a start together.', { n: first(r) }), tx('Nobody. Everybody trained.'))}
        {part(tx('Reported pain'), 'bg-danger', pain, (r) => `${r.pain!.area} ${r.pain!.level}/10`, (r) => tx('Hi {n}, I saw that you had pain ({a}). How is it now? Then I adapt your next training.', { n: first(r), a: r.pain!.area }), tx('Nobody reported pain.'))}
      </div>
      {away.length > 0 && <p className="mt-2 text-sm text-muted">{tx('On a break:')} {away.map((r) => `${r.name} (${tx('back on {d}', { d: r.away! })})`).join(', ')}</p>}
      {all && <Compliment list={good} onClose={(n) => { setAll(false); if (n) setSent(tx('Sent to {n} clients.', { n })); }} />}
    </section>
  );
}

function Compliment({ list, onClose }: { list: Reported[]; onClose: (sent: number) => void }) {
  const tx = useT(), [text, setText] = useState(tx('Hi {naam}, great week! I saw how well you trained. Keep it up!')), [busy, setBusy] = useState(false), [error, setError] = useState('');
  async function send() {
    setBusy(true); setError('');
    const { data, error } = await supabase.rpc('broadcast_message', { p_links: list.map((r) => r.link), p_body: text.trim() });
    setBusy(false);
    if (error) return setError(friendly(error));
    onClose(data?.length ?? 0);
  }
  return (
    <Modal title={tx('Compliment all {n}', { n: list.length })} onClose={() => onClose(0)}>
      <p className="text-sm text-muted">{list.map((r) => r.name).join(', ')}</p>
      <label className="mt-3 block"><span className="mb-1 block font-semibold">{tx('Message')}</span><textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} maxLength={3000} className="field w-full py-2" /></label>
      <p className="mt-1 text-sm text-muted">{tx('{naam} becomes the first name of each client. Everybody gets a message of their own.')}</p>
      <button type="button" onClick={send} disabled={busy || !text.trim()} className="btn btn-primary mt-4 w-full">{busy ? tx('Sending…') : tx('Send')}</button>
      {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
    </Modal>
  );
}

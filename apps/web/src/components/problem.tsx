'use client';
// "Something is not right?" at the bottom of every page: a few words are enough, the page and the kind of phone go along.
import { useState } from 'react';
import { Modal } from '@/components/modal';
import { friendly } from '@/lib/errors';
import { useT } from '@/lib/i18n';
import { device, pageNow } from '@/lib/report-error';
import { supabase } from '@/lib/supabase';

export function ProblemButton() {
  const tx = useT(), [open, setOpen] = useState(false), [text, setText] = useState(''), [state, setState] = useState<'' | 'busy' | 'sent'>(''), [error, setError] = useState('');
  async function send(e: React.FormEvent) {
    e.preventDefault(); setError('');
    if (text.trim().length < 3) return setError(tx('Write in a few words what is not right.'));
    setState('busy');
    const { error } = await supabase.rpc('report_problem', { p_message: text.trim(), p_page: pageNow(), p_device: device() });
    if (error) { setState(''); return setError(friendly(error)); }
    setState('sent'); setText('');
  }
  return (
    <>
      <p className="mt-16 text-center print:hidden"><button type="button" onClick={() => { setState(''); setError(''); setOpen(true); }} className="min-h-11 text-sm text-muted underline underline-offset-4 hover:text-ink">{tx('Something is not right?')}</button></p>
      {open && (
        <Modal title={tx('Something is not right?')} onClose={() => setOpen(false)}>
          {state === 'sent' ? <div role="status"><p className="text-lg">{tx('Thank you! Your message has arrived. We look at it as soon as possible.')}</p><button type="button" onClick={() => setOpen(false)} className="btn btn-primary mt-4 w-full">{tx('Close')}</button></div> : (
            <form onSubmit={send}>
              <label className="block"><span className="mb-1.5 block">{tx('What did you want to do, and what happened?')}</span>
                <textarea value={text} onChange={(e) => { setText(e.target.value); setError(''); }} rows={5} maxLength={1000} className="field w-full py-2" placeholder={tx('For example: I tapped Finish workout, but nothing happened.')} /></label>
              <p className="mt-2 text-sm text-muted">{tx('Your name, this page and the kind of device are sent along, so we can find it and answer you. Do not write anything about your health here.')}</p>
              {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
              <button disabled={state === 'busy'} className="btn btn-primary mt-4 w-full">{state === 'busy' ? tx('Sending…') : tx('Send')}</button>
            </form>)}
        </Modal>)}
    </>
  );
}

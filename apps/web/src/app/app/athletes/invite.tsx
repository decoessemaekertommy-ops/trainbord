'use client';
import { CheckIcon, CopyIcon } from '@/components/icons';
import { IconSwap, TextMorph } from '@/components/motion';
import { t as tr, useT } from '@/lib/i18n';
import { useEffect, useState } from 'react';
import { Modal } from '@/components/modal';
import { waNumber } from '@/lib/data';
import { inviteUrl } from '@/lib/invite';
import { supabase } from '@/lib/supabase';

/** Makes a fresh invite link for one athlete (the previous unused link stops working) and offers ways to send it. */
export function InviteDialog({ link, name, email, phone, onClose }: { link: string; name: string; email: string; phone: string; onClose: () => void }) {
  const tx = useT();
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let live = true;
    (async () => {
      const { data, error } = await supabase.rpc('create_coach_invite', { p_link: link, p_email: email });
      if (!live) return;
      if (error || !data) setError(tr('The invite link could not be made. Try again in a moment.'));
      else setUrl(inviteUrl(data));
    })();
    return () => { live = false; };
  }, [link, email]);

  const first = name.split(' ')[0];
  const text = tx('Hi {a}, I plan your training in Trainbord. Open this link to create your account and connect with me: {b}', { a: first, b: url });
  const wa = waNumber(phone);

  async function copy() {
    try { await navigator.clipboard.writeText(url); setCopied(true); } catch { setError(tx('Copying did not work. Select the link and copy it yourself.')); }
  }

  return (
    <Modal title={tx('Invite {a}', { a: first })} onClose={onClose}>
      {error ? <p role="alert" className="text-danger">{error}</p> : !url ? <p className="text-muted">{tx('Making the link…')}</p> : (
        <>
          <p className="text-muted">{tx('Send')}{' '}{first} {tx('this link. When')}{' '}{first} {tx('opens it and creates an account (or signs in), you are connected and everything you already planned moves to that account.')}</p>
          <label className="mt-5 block">
            <span className="mb-2 block text-sm font-semibold">{tx('Invite link')}</span>
            <input readOnly value={url} onFocus={(e) => e.currentTarget.select()} className="field font-mono text-sm" />
          </label>
          <div className="mt-4 flex flex-wrap gap-2">
            <button onClick={copy} className="btn btn-primary"><IconSwap on={copied} a={<CopyIcon size={18} />} b={<CheckIcon size={18} />} /><TextMorph>{copied ? tx('Link copied') : tx('Copy link')}</TextMorph></button>
            <a className="btn btn-quiet" target="_blank" rel="noopener" href={`https://wa.me/${wa}?text=${encodeURIComponent(text)}`}>{tx('WhatsApp')}</a>
            <a className="btn btn-quiet" href={`mailto:${email}?subject=${encodeURIComponent('Your Trainbord invite')}&body=${encodeURIComponent(text)}`}>{tx('E-mail')}</a>
          </div>
          <p className="mt-5 text-sm text-muted">{tx('The link works for 14 days and for one account. Making a new link cancels this one.')}</p>
        </>
      )}
    </Modal>
  );
}

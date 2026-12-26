'use client';
import { t as tr, useT, dateLocale } from '@/lib/i18n';
// How a coach brings clients in: their own link (always the same, to put in a bio or on a poster), and invite links
// for one person or a campaign, with an end date and a number of uses. Whoever opens one signs up or signs in and
// joins the company with this coach as their coach. Codes typed by hand work the same.
import { useEffect, useState } from 'react';
import { useCompanies } from '@/lib/company';
import { codeUrl, shareLink } from '@/lib/invite';
import { supabase, userId } from '@/lib/supabase';
import { SubmitButton } from '@/components/submit-button';

type Me = { company_id: string; coach_code: string | null; company: string };
type Invite = { id: string; hint: string; label: string; max_uses: number | null; uses: number; expires_at: string | null; revoked_at: string | null; created_at: string };

const day = (iso: string) => new Date(iso).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short', year: 'numeric' });

export function InviteClients({ bare = false }: { bare?: boolean } = {}) {
  const tx = useT();
  const { current } = useCompanies();
  const companyId = current?.company_id;
  const [me, setMe] = useState<Me | null | undefined>(undefined);
  const [list, setList] = useState<Invite[]>([]);
  const [v, setV] = useState(0);
  const [msg, setMsg] = useState('');
  const [made, setMade] = useState<{ url: string; label: string } | null>(null);
  const [form, setForm] = useState(false);

  useEffect(() => {
    let live = true;
    (async () => {
      if (companyId === undefined) return;
      const { data } = await supabase.from('company_members').select('company_id, coach_code, companies(name)')
        .eq('user_id', await userId()).eq('status', 'active').eq('is_coach', true).eq('company_id', companyId ?? '00000000-0000-0000-0000-000000000000').maybeSingle();
      if (!live) return;
      if (!data) return setMe(null);
      const m: Me = { company_id: data.company_id, coach_code: data.coach_code, company: (data.companies as unknown as { name: string } | null)?.name ?? '' };
      setMe(m);
      const { data: inv } = await supabase.from('invite_codes').select('id, hint, label, max_uses, uses, expires_at, revoked_at, created_at')
        .eq('company_id', m.company_id).eq('role', 'client').is('revoked_at', null).order('created_at', { ascending: false }).limit(30);
      if (live) setList((inv ?? []) as Invite[]);
    })();
    return () => { live = false; };
  }, [v, companyId]);

  if (me === undefined) return null;
  if (me === null) return <p className="text-sm text-muted">{tx('You are not a coach in a company yet. Add your first athlete and your company is made for you.')}</p>;

  async function share(url: string) {   // the toast says whether it was copied
    await shareLink(url, tr('Train with me on Trainbord ({c})', { c: me!.company }));
  }
  async function renew() {
    if (!confirm(tx('Make a new code? Your current link and code stop working at once; people who already joined stay.'))) return;
    const { error } = await supabase.rpc('renew_coach_code', { p_company: me!.company_id });
    setMsg(error ? tx('A new code could not be made. Try again.') : tx('New link made. The old one no longer works.'));
    setV((x) => x + 1);
  }
  async function create(f: FormData) {
    const days = String(f.get('days')), uses = String(f.get('uses'));
    const label = String(f.get('label') ?? '').trim();
    const { data, error } = await supabase.rpc('create_invite_code', {
      p_company: me!.company_id, p_label: label, p_days: (days === 'none' ? null : Number(days)) as number, p_uses: (uses === 'none' ? null : Number(uses)) as number,   // null = no end / no limit
    });
    if (error || !data) return setMsg(tx('The invite link could not be made. Try again.'));
    setMade({ url: codeUrl((data as { code: string }).code), label });
    setForm(false); setMsg(''); setV((x) => x + 1);
  }
  async function withdraw(i: Invite) {
    if (!confirm(i.label ? tr('Withdraw the invite "{l}"? The link stops working; people who already joined stay.', { l: i.label }) : tr('Withdraw the invite? The link stops working; people who already joined stay.'))) return;
    const { error } = await supabase.from('invite_codes').update({ revoked_at: new Date().toISOString() }).eq('id', i.id);
    setMsg(error ? tx('The code could not be withdrawn. Try again.') : '');
    setV((x) => x + 1);
  }

  const mine = me.coach_code ? codeUrl(me.coach_code) : '';
  return (
    <section aria-labelledby={bare ? undefined : 'h-invite'} aria-label={bare ? tx('Invite athletes') : undefined} className={bare ? '' : 'rounded-lg border border-line bg-surface p-5'}>
      {!bare && <h2 id="h-invite" className="text-[24px]">{tx('Invite clients')}</h2>}
      <p className={`${bare ? '' : 'mt-1 '}text-sm text-muted`}>{tx('Whoever opens a link signs up or signs in, joins')}{' '}{me.company} {tx('with you as their coach. You do the intake together. One account per person, whatever gym they also train at.')}</p>

      {mine && (
        <div className="mt-5">
          <p className="font-semibold">{tx('Your link')}</p>
          <p className="text-sm text-muted">{tx('Always the same: for your bio, a poster or a QR code. Code to type:')}{' '}<b className="font-mono text-ink">{me.coach_code}</b></p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <input readOnly value={mine} onFocus={(e) => e.currentTarget.select()} aria-label={tx('Your link')} className="field min-w-0 flex-1 text-sm" />
            <button onClick={() => share(mine)} className="btn btn-primary">{tx('Share link')}</button>
            <button onClick={renew} className="btn btn-quiet text-sm">{tx('New link')}</button>
          </div>
        </div>
      )}

      <div className="mt-6">
        <p className="font-semibold">{tx('Invite links')}</p>
        <p className="text-sm text-muted">{tx('For one person or one campaign, with an end date and a maximum number of people. You see the link once; withdraw it any time.')}</p>
        {made && (
          <div role="status" className="mt-3 rounded-md border border-turf bg-turf-soft p-3">
            <p className="text-sm font-semibold">{tx('Invite link')}{made.label ? ` for ${tx(made.label)}` : ''} {tx('ready. Copy or share it now: it is only shown this once.')}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <input readOnly value={made.url} onFocus={(e) => e.currentTarget.select()} aria-label={tx('Invite link')} className="field min-w-0 flex-1 text-sm" />
              <button onClick={() => share(made.url)} className="btn btn-primary">{tx('Share')}</button>
              <button onClick={() => setMade(null)} className="btn btn-quiet text-sm">{tx('Done')}</button>
            </div>
          </div>
        )}
        {form ? (
          <form action={create} className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto_auto_auto] sm:items-end">
            <label className="text-sm"><span className="mb-1 block font-semibold">{tx('For (optional)')}</span>
              <input name="label" maxLength={80} placeholder={tx('Lisa, or: January campaign')} className="field w-full" /></label>
            <label className="text-sm"><span className="mb-1 block font-semibold">{tx('Valid')}</span>
              <select name="days" defaultValue="30" className="field"><option value="7">{tx('7 days')}</option><option value="30">{tx('30 days')}</option><option value="90">{tx('90 days')}</option><option value="none">{tx('No end')}</option></select></label>
            <label className="text-sm"><span className="mb-1 block font-semibold">{tx('People')}</span>
              <select name="uses" defaultValue="1" className="field"><option value="1">1</option><option value="10">10</option><option value="50">50</option><option value="none">{tx('No limit')}</option></select></label>
            <SubmitButton className="btn btn-primary">{tx('Make link')}</SubmitButton>
          </form>
        ) : <button onClick={() => { setForm(true); setMade(null); }} className="btn btn-quiet mt-3">{tx('New invite link')}</button>}
        {list.length > 0 && (
          <ul className="mt-4 divide-y divide-line rounded-md border border-line">
            {list.map((i) => {
              const over = (i.expires_at && new Date(i.expires_at) < new Date()) || (i.max_uses != null && i.uses >= i.max_uses);
              return (
                <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm">
                  <span><b>{i.label || tx('Invite')}</b> <span className="font-mono text-muted">…{tx(i.hint)}</span>
                    <span className="block text-muted">{i.uses}{i.max_uses != null ? ` of ${i.max_uses}` : ''} {tx('joined ·')}{' '}{i.expires_at ? `${over ? 'ended' : 'until'} ${day(i.expires_at)}` : tx('no end date')}{over ? tx(' · no longer works') : ''}</span></span>
                  <button onClick={() => withdraw(i)} className="text-muted underline underline-offset-4 hover:text-danger">{tx('Withdraw')}</button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      {msg && <p role="status" className="mt-3 text-sm">{msg}</p>}
    </section>
  );
}

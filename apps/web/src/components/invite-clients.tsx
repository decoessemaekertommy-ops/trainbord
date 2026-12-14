'use client';
// How a coach brings clients in: their own link (always the same, to put in a bio or on a poster), and invite links
// for one person or a campaign, with an end date and a number of uses. Whoever opens one signs up or signs in and
// joins the company with this coach as their coach. Codes typed by hand work the same.
import { useEffect, useState } from 'react';
import { useCompanies } from '@/lib/company';
import { codeUrl, shareLink } from '@/lib/invite';
import { supabase, userId } from '@/lib/supabase';

type Me = { company_id: string; coach_code: string | null; company: string };
type Invite = { id: string; hint: string; label: string; max_uses: number | null; uses: number; expires_at: string | null; revoked_at: string | null; created_at: string };

const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

export function InviteClients({ bare = false }: { bare?: boolean } = {}) {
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
  if (me === null) return <p className="text-sm text-muted">You are not a coach in a company yet. Add your first athlete and your company is made for you.</p>;

  async function share(url: string, what: string) {
    const r = await shareLink(url, `Train with me on Trainbord (${me!.company})`);
    setMsg(r === 'copied' ? `${what} copied. Paste it in a message, your bio or an e-mail.` : r === 'shared' ? '' : 'Could not copy. Select the link and copy it yourself.');
  }
  async function renew() {
    if (!confirm('Make a new code? Your current link and code stop working at once; people who already joined stay.')) return;
    const { error } = await supabase.rpc('renew_coach_code', { p_company: me!.company_id });
    setMsg(error ? 'A new code could not be made. Try again.' : 'New link made. The old one no longer works.');
    setV((x) => x + 1);
  }
  async function create(f: FormData) {
    const days = String(f.get('days')), uses = String(f.get('uses'));
    const label = String(f.get('label') ?? '').trim();
    const { data, error } = await supabase.rpc('create_invite_code', {
      p_company: me!.company_id, p_label: label, p_days: (days === 'none' ? null : Number(days)) as number, p_uses: (uses === 'none' ? null : Number(uses)) as number,   // null = no end / no limit
    });
    if (error || !data) return setMsg('The invite link could not be made. Try again.');
    setMade({ url: codeUrl((data as { code: string }).code), label });
    setForm(false); setMsg(''); setV((x) => x + 1);
  }
  async function withdraw(i: Invite) {
    if (!confirm(`Withdraw the invite${i.label ? ` "${i.label}"` : ''}? The link stops working; people who already joined stay.`)) return;
    await supabase.from('invite_codes').update({ revoked_at: new Date().toISOString() }).eq('id', i.id);
    setV((x) => x + 1);
  }

  const mine = me.coach_code ? codeUrl(me.coach_code) : '';
  return (
    <section aria-labelledby={bare ? undefined : 'h-invite'} aria-label={bare ? 'Invite athletes' : undefined} className={bare ? '' : 'rounded-lg border border-line bg-surface p-5'}>
      {!bare && <h2 id="h-invite" className="text-[24px]">Invite clients</h2>}
      <p className={`${bare ? '' : 'mt-1 '}text-sm text-muted`}>Whoever opens a link signs up or signs in, joins {me.company} with you as their coach, and starts the intake. One account per person, whatever gym they also train at.</p>

      {mine && (
        <div className="mt-5">
          <p className="font-semibold">Your link</p>
          <p className="text-sm text-muted">Always the same: for your bio, a poster or a QR code. Code to type: <b className="font-mono text-ink">{me.coach_code}</b></p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <input readOnly value={mine} onFocus={(e) => e.currentTarget.select()} aria-label="Your link" className="field min-w-0 flex-1 text-sm" />
            <button onClick={() => share(mine, 'Your link')} className="btn btn-primary">Share link</button>
            <button onClick={renew} className="btn btn-quiet text-sm">New link</button>
          </div>
        </div>
      )}

      <div className="mt-6">
        <p className="font-semibold">Invite links</p>
        <p className="text-sm text-muted">For one person or one campaign, with an end date and a maximum number of people. You see the link once; withdraw it any time.</p>
        {made && (
          <div role="status" className="mt-3 rounded-md border border-turf bg-turf-soft p-3">
            <p className="text-sm font-semibold">Invite link{made.label ? ` for ${made.label}` : ''} ready. Copy or share it now: it is only shown this once.</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <input readOnly value={made.url} onFocus={(e) => e.currentTarget.select()} aria-label="Invite link" className="field min-w-0 flex-1 text-sm" />
              <button onClick={() => share(made.url, 'Invite link')} className="btn btn-primary">Share</button>
              <button onClick={() => setMade(null)} className="btn btn-quiet text-sm">Done</button>
            </div>
          </div>
        )}
        {form ? (
          <form action={create} className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto_auto_auto] sm:items-end">
            <label className="text-sm"><span className="mb-1 block font-semibold">For (optional)</span>
              <input name="label" maxLength={80} placeholder="Lisa, or: January campaign" className="field w-full" /></label>
            <label className="text-sm"><span className="mb-1 block font-semibold">Valid</span>
              <select name="days" defaultValue="30" className="field"><option value="7">7 days</option><option value="30">30 days</option><option value="90">90 days</option><option value="none">No end</option></select></label>
            <label className="text-sm"><span className="mb-1 block font-semibold">People</span>
              <select name="uses" defaultValue="1" className="field"><option value="1">1</option><option value="10">10</option><option value="50">50</option><option value="none">No limit</option></select></label>
            <button className="btn btn-primary">Make link</button>
          </form>
        ) : <button onClick={() => { setForm(true); setMade(null); }} className="btn btn-quiet mt-3">New invite link</button>}
        {list.length > 0 && (
          <ul className="mt-4 divide-y divide-line rounded-md border border-line">
            {list.map((i) => {
              const over = (i.expires_at && new Date(i.expires_at) < new Date()) || (i.max_uses != null && i.uses >= i.max_uses);
              return (
                <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm">
                  <span><b>{i.label || 'Invite'}</b> <span className="font-mono text-muted">…{i.hint}</span>
                    <span className="block text-muted">{i.uses}{i.max_uses != null ? ` of ${i.max_uses}` : ''} joined · {i.expires_at ? `${over ? 'ended' : 'until'} ${day(i.expires_at)}` : 'no end date'}{over ? ' · no longer works' : ''}</span></span>
                  <button onClick={() => withdraw(i)} className="text-muted underline underline-offset-4 hover:text-danger">Withdraw</button>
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

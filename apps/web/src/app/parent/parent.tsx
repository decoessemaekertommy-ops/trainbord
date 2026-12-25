'use client';
import { dateLocale, useT } from '@/lib/i18n';
// A parent or guardian opens the link their child shared. No account is needed: the link itself is the key,
// valid for 14 days and only once per request. The database records who agreed, when, and to what.
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { SubmitButton } from '@/components/submit-button';

type Info = { first_name: string; age: number | null; companies: string[]; granted_at: string | null; health: boolean; guardian_name: string | null };

export function Parent() {
  const tx = useT();
  const token = useSearchParams().get('t') ?? '';
  const [info, setInfo] = useState<Info | { error: string } | null>(null);
  const [name, setName] = useState('');
  const [relation, setRelation] = useState<'parent' | 'guardian' | ''>('');
  const [sure, setSure] = useState(false);
  const [health, setHealth] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [v, setV] = useState(0);

  useEffect(() => {
    let live = true;
    (async () => {
      if (!token) { if (live) setInfo({ error: tx('This page needs the link your child sent you.') }); return; }
      const { data, error } = await supabase.rpc('guardian_request_info', { p_token: token });
      if (live) setInfo(error || !data ? { error: tx('The link could not be checked. Check your connection and reload the page.') } : (data as unknown as Info | { error: string }));
    })();
    return () => { live = false; };
  }, [token, v]);

  if (!info) return <p className="text-muted">{tx('Checking the link…')}</p>;
  if ('error' in info) return (
    <div role="alert">
      <h1 className="text-[40px]">{tx('This link does not work')}</h1>
      <p className="mt-3 text-muted">{info.error} {tx('Your child makes a new link in Trainbord under Settings.')}</p>
    </div>
  );

  const kid = info.first_name;

  async function agree() {
    setBusy(true); setMsg('');
    const { data, error } = await supabase.rpc('give_guardian_consent', { p_token: token, p_name: name.trim(), p_relation: relation, p_health: health });
    setBusy(false);
    const r = data as { ok?: boolean; error?: string } | null;
    if (error || !r?.ok) return setMsg(r?.error ?? tx('Your answer could not be saved. Try again.'));
    setV((x) => x + 1);
  }
  async function withdraw() {
    if (!confirm(tx('Withdraw your agreement? {a} can no longer use the parts that need it. What was kept so far stays until the account is deleted.', { a: kid }))) return;
    const { data } = await supabase.rpc('withdraw_guardian_consent', { p_token: token });
    const r = data as { ok?: boolean; error?: string } | null;
    if (!r?.ok) return setMsg(r?.error ?? tx('That did not work. Try again.'));
    setMsg(tx('Your agreement is withdrawn.'));
    setV((x) => x + 1);
  }

  if (info.granted_at) return (
    <div role="status">
      <h1 className="text-[40px]">{tx('Thank you')}{info.guardian_name ? `, ${info.guardian_name.split(' ')[0]}` : ''}</h1>
      <p className="mt-3 text-lg">{tx('You agreed on')}{' '}{new Date(info.granted_at).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'long', year: 'numeric' })}. {kid} {tx('can use Trainbord')}{info.health ? tx(', with their health data') : tx(', without health data')}.</p>
      <p className="mt-6 text-muted">{tx('You can withdraw this at any time with this same link. To have everything deleted,')}{' '}{kid} {tx('deletes the account in Settings, or you mail decoessemaekertommy@gmail.com.')}</p>
      <button onClick={withdraw} className="btn btn-quiet mt-6">{tx('Withdraw my agreement')}</button>
      {msg && <p role="status" className="mt-3 text-sm">{msg}</p>}
    </div>
  );

  return (
    <div>
      <h1 className="text-[clamp(32px,5vw,44px)]">{kid} {tx('asks you to agree')}</h1>
      <p className="mt-3 text-lg">{kid}{info.age != null ? `, ${info.age},` : ''} {tx('uses Trainbord, an app to plan and log training')}{info.companies.length ? ` with ${info.companies.join(' and ')}` : ''}{tx('. Because')}{' '}{kid} {tx('is under 18, the law asks a parent or guardian to agree.')}</p>

      <h2 className="mt-8 text-[24px]">{tx('What Trainbord keeps')}</h2>
      <ul className="mt-2 list-disc space-y-1 pl-5">
        <li>{tx('Name, e-mail and the training {k} plans and does.', { k: kid })}</li>
        <li>{tx('Only with your agreement for health data below: sleep, heart rate and recovery from a phone or watch, how {k} feels, pain, body weight, food, and answers to health questions.', { k: kid })}</li>
        <li>{tx('The coaches of {g} where {k} trains see this, to coach. No one else does, and nothing is sold or used for ads.', { g: info.companies.length ? info.companies.join(` ${tx('and')} `) : tx('a gym'), k: kid })}</li>
        <li>{tx('Everything is stored in the EU and deleted when the account is deleted.')}</li>
      </ul>
      <Link href="/privacy" target="_blank" className="mt-3 inline-block font-semibold underline underline-offset-4">{tx('Read the full privacy statement (opens in a new tab)')}</Link>

      <form className="mt-8 grid gap-4" onSubmit={(e) => { e.preventDefault(); agree(); }}>
        <label className="block"><span className="mb-1 block font-semibold">{tx('Your full name')}</span>
          <input value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={120} autoComplete="name" className="field" /></label>
        <fieldset>
          <legend className="mb-1 font-semibold">{tx('You are')}{' '}{kid}&apos;s</legend>
          <div className="flex gap-4">
            {(['parent', 'guardian'] as const).map((r) => (
              <label key={r} className="flex items-center gap-2"><input type="radio" name="relation" checked={relation === r} onChange={() => setRelation(r)} className="size-4" /> {r === 'parent' ? tx('Parent') : tx('Legal guardian')}</label>
            ))}
          </div>
        </fieldset>
        <label className="flex cursor-pointer gap-3 rounded-lg border border-line bg-surface p-4">
          <input type="checkbox" checked={sure} onChange={(e) => setSure(e.target.checked)} className="mt-1 size-5 shrink-0" />
          <span>{tx('I am the parent or legal guardian of {k}, and I agree that {k} uses Trainbord.', { k: kid })}</span>
        </label>
        <label className="flex cursor-pointer gap-3 rounded-lg border border-line bg-surface p-4">
          <input type="checkbox" checked={health} onChange={(e) => setHealth(e.target.checked)} className="mt-1 size-5 shrink-0" />
          <span>{tx('I also explicitly agree that Trainbord keeps the health data of {k}, as above.', { k: kid })}{' '}<span className="block text-sm text-muted">{tx('Optional. Without it, those parts of the app stay off.')}</span></span>
        </label>
        {msg && <p role="alert" className="text-sm text-danger">{msg}</p>}
        <SubmitButton busy={busy} disabled={!sure || !relation || name.trim().length < 2} className="btn btn-primary w-full sm:w-auto">{busy ? tx('Saving…') : tx('Agree')}</SubmitButton>
      </form>
    </div>
  );
}

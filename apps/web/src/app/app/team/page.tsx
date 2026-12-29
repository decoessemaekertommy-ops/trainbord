'use client';
import { t as tr, useT, dateLocale } from '@/lib/i18n';
// The team of the company you work in, and all its clients with their coaches.
// Every coach sees the team and the clients; admins invite colleagues, change roles and assign clients.
// Every change goes through a database function that checks the rights again.
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { codeUrl, shareLink } from '@/lib/invite';
import { refreshCompanies, useCompanies } from '@/lib/company';
import { supabase } from '@/lib/supabase';
import { SubmitButton } from '@/components/submit-button';
import { toast } from '@/lib/toast';
import { BrandForm } from '@/components/brand-form';
import { XIcon } from '@/components/icons';

type Member = { user_id: string; name: string; email: string | null; is_admin: boolean; is_coach: boolean; status: string; coach_code: string | null; joined_at: string; clients: number };
type Coach = { link_id: string; coach_id: string; name: string };
type Client = { athlete_id: string; name: string; status: string; started_on: string; coaches: Coach[] };
type Invite = { id: string; hint: string; label: string; role: string; uses: number; max_uses: number | null; expires_at: string | null };

const day = (iso: string) => new Date(iso).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short', year: 'numeric' });
const fail = (e: { message?: string } | null, fallback: string) => {
  const m = e?.message ?? '';
  return /admin first|admin, coach|another company|not a client|does not coach/.test(m) ? m : fallback;
};

export default function TeamPage() {
  const tx = useT();
  const { current, loading } = useCompanies();
  const [me, setMe] = useState('');
  const [team, setTeam] = useState<Member[] | null>(null);
  const [clients, setClients] = useState<Client[] | null>(null);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [v, setV] = useState(0);
  const [msg, setMsg] = useState('');
  const [made, setMade] = useState<{ url: string; role: string } | null>(null);
  const [q, setQ] = useState('');
  const [onlyFree, setOnlyFree] = useState(false);

  const company = current?.company_id;
  const admin = !!current?.is_admin;

  useEffect(() => {
    if (!company) return;
    let live = true;
    (async () => {
      const [u, t, c, i] = await Promise.all([
        supabase.auth.getUser(),
        supabase.rpc('company_team', { p_company: company }),
        supabase.rpc('company_client_list', { p_company: company }),
        supabase.from('invite_codes').select('id, hint, label, role, uses, max_uses, expires_at').eq('company_id', company).neq('role', 'client').is('revoked_at', null).order('created_at', { ascending: false }),
      ]);
      if (!live) return;
      setMe(u.data.user?.id ?? '');
      setTeam((t.data ?? []) as Member[]);
      setClients((c.data ?? []) as unknown as Client[]);
      const now = Date.now();
      setInvites(((i.data ?? []) as Invite[]).filter((x) => (!x.expires_at || new Date(x.expires_at).getTime() > now) && (x.max_uses == null || x.uses < x.max_uses)));
    })();
    return () => { live = false; };
  }, [company, v]);

  if (loading) return <p className="text-muted">{tx('Loading…')}</p>;
  if (!current) return <p className="text-muted">{tx('You do not work in a company yet.')}</p>;

  // successes go in a toast, failures stay on the page until the next action
  const reload = (m = '', ok = true) => { if (ok && m) { toast(m); setMsg(''); } else setMsg(m); setV((x) => x + 1); };

  async function change(m: Member, next: { admin?: boolean; coach?: boolean; active?: boolean }, done: string) {
    const active = next.active ?? m.status === 'active';
    if (!active && !confirm(tr('Remove {n} from the team? Their clients stay with {c}; only the link to {n} ends. Their history stays.', { n: m.name, c: current!.name }))) return;
    const { data, error } = await supabase.rpc('set_member', { p_company: company!, p_user: m.user_id, p_admin: next.admin ?? m.is_admin, p_coach: next.coach ?? m.is_coach, p_active: active });
    if (error) return setMsg(fail(error, tr('That could not be changed. Try again.')));
    reload(data ? `${done} ${tr(data === 1 ? '{n} client went back to the company.' : '{n} clients went back to the company.', { n: data })}` : done);
  }
  async function invite(f: FormData) {
    const role = String(f.get('role'));
    const { data, error } = await supabase.rpc('create_team_invite', { p_company: company!, p_role: role, p_label: String(f.get('label') ?? '').trim(), p_days: 7 });
    if (error || !data) return setMsg(tx('The invite could not be made. Try again.'));
    setMade({ url: codeUrl((data as { code: string }).code), role });
    reload();
  }
  async function withdraw(id: string) {
    const { error } = await supabase.from('invite_codes').update({ revoked_at: new Date().toISOString() }).eq('id', id);
    reload(error ? tx('The invite could not be withdrawn.') : tx('Invite withdrawn.'), !error);
  }
  async function rename(name: string) {
    if (!name.trim() || name.trim() === current!.name) return;
    const { error } = await supabase.from('companies').update({ name: name.trim() }).eq('id', company!);
    if (error) return setMsg(tx('The name could not be saved.'));
    refreshCompanies();
    toast(tx('Name saved.'));
  }
  async function assign(c: Client, coach?: string) {
    const { error } = await supabase.rpc('assign_client', { p_company: company!, p_athlete: c.athlete_id, ...(coach ? { p_coach: coach } : {}) });
    reload(error ? fail(error, tx('The client could not be linked. Try again.')) : coach && coach !== me ? tx('{a} is assigned.', { a: c.name }) : tx('{a} is now also your client.', { a: c.name }), !error);
  }
  async function letGo(c: Client, k: Coach) {
    const self = k.coach_id === me;
    if (!confirm(self ? tr('Stop coaching {c}? {c} stays a client of {co}.', { c: c.name, co: current!.name }) : tr('End the link between {k} and {c}? {c} stays a client of {co}.', { k: k.name, c: c.name, co: current!.name }))) return;
    const { error } = await supabase.rpc('unassign_client', { p_link: k.link_id });
    reload(error ? tx('That could not be changed. Try again.') : tx('Done.'), !error);
  }

  const coaches = (team ?? []).filter((m) => m.status === 'active' && m.is_coach);
  const shown = (clients ?? []).filter((c) => (!onlyFree || !c.coaches.length) && (!q.trim() || c.name.toLowerCase().includes(q.trim().toLowerCase())));
  const free = (clients ?? []).filter((c) => !c.coaches.length).length;

  return (
    <article className="pb-24">
      <title>{tx('Team · Trainbord')}</title>
      {admin ? (
        <label className="block">
          <span className="sr-only">{tx('Company name')}</span>
          <input key={current.name} defaultValue={current.name} maxLength={120} onBlur={(e) => rename(e.target.value)}
            className="w-full max-w-[720px] border-b border-transparent bg-transparent text-[clamp(36px,5vw,52px)] font-[inherit] leading-tight hover:border-line focus:border-gold focus:outline-none" />
        </label>
      ) : <h1 className="text-[clamp(36px,5vw,52px)]">{current.name}</h1>}
      <p className="mt-2 max-w-[65ch] text-muted">{admin ? tx('You are an admin here: you invite colleagues, choose who is admin and assign clients. ') : ''}{tx('Every coach of the team sees all clients of the company and what was planned for them.')}</p>
      {msg && <p role="status" className="mt-4 rounded-md border border-line bg-surface px-4 py-3 text-sm">{msg}</p>}

      {admin && <BrandForm key={current.company_id} company={current.company_id} name={current.name} />}

      <section className="mt-10" aria-labelledby="h-team">
        <h2 id="h-team" className="text-[28px]">{tx('Team')}</h2>
        {!team ? <p className="mt-3 text-muted">{tx('Loading the team…')}</p> : (
          <ul className="mt-3 divide-y divide-line rounded-lg border border-line bg-surface">
            {team.map((m) => {
              const gone = m.status !== 'active';
              return (
                <li key={m.user_id} className={`flex flex-wrap items-start justify-between gap-3 px-4 py-3 ${gone ? 'opacity-60' : ''}`}>
                  <span className="min-w-0">
                    <span className="block font-semibold">{m.name}{m.user_id === me ? tx(' (you)') : ''}</span>
                    <span className="block text-sm text-muted">
                      {gone ? tx('Left the team') : [m.is_admin && tr('Admin'), m.is_coach && tr(m.clients === 1 ? tx('Coach of {n} client') : tx('Coach of {n} clients'), { n: m.clients })].filter(Boolean).join(', ')}
                      {m.email ? `. ${m.email}` : ''}
                    </span>
                  </span>
                  {admin && (
                    <span className="flex flex-wrap gap-x-4 text-sm">
                      {gone ? <button onClick={() => change(m, { active: true, coach: true }, tx('{a} is back in the team.', { a: m.name }))} className="underline underline-offset-4">{tx('Add back')}</button> : <>
                        <button onClick={() => change(m, { admin: !m.is_admin }, m.is_admin ? tr('{n} is no longer admin.', { n: m.name }) : tr('{n} is now admin.', { n: m.name }))} className="underline underline-offset-4">{m.is_admin ? tx('Remove as admin') : tx('Make admin')}</button>
                        {m.is_admin && <button onClick={() => change(m, { coach: !m.is_coach }, m.is_coach ? tr('{n} no longer coaches.', { n: m.name }) : tr('{n} coaches again.', { n: m.name }))} className="underline underline-offset-4">{m.is_coach ? tx('Stop coaching') : tx('Coach again')}</button>}
                        <button onClick={() => change(m, { active: false }, tr('{n} left the team.', { n: m.name }))} className="text-danger underline underline-offset-4">{tx('Remove')}</button>
                      </>}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        {admin && (
          <div className="mt-6 rounded-lg border border-line bg-surface p-4">
            <h3 className="font-semibold">{tx('Invite a colleague')}</h3>
            <p className="mt-1 text-sm text-muted">{tx('A link for one person, valid for 7 days. They sign in or make an account and join the team.')}</p>
            {made ? (
              <div className="mt-3">
                <p className="text-sm">{tx('Send this link to your colleague. It is shown only now.')}</p>
                <p className="mt-2 break-all rounded-md border border-line bg-raised px-3 py-2 font-semibold">{made.url}</p>
                <div className="mt-3 flex gap-2">
                  <button onClick={async () => { await shareLink(made.url, tr('Join the team of {c} on Trainbord', { c: current.name })); }} className="btn btn-primary">{tx('Copy or share')}</button>
                  <button onClick={() => setMade(null)} className="btn btn-quiet">{tx('Done')}</button>
                </div>
              </div>
            ) : (
              <form action={invite} className="mt-3 flex flex-wrap items-end gap-3">
                <label className="text-sm"><span className="mb-1 block font-semibold">{tx('Name (for you)')}</span><input name="label" maxLength={80} className="field" placeholder={tx('Sara')} /></label>
                <label className="text-sm"><span className="mb-1 block font-semibold">{tx('As')}</span>
                  <select name="role" className="field"><option value="coach">{tx('Coach')}</option><option value="admin">{tx('Admin and coach')}</option></select></label>
                <SubmitButton className="btn btn-primary">{tx('Make invite link')}</SubmitButton>
              </form>
            )}
            {invites.length > 0 && (
              <ul className="mt-4 divide-y divide-line border-t border-line text-sm">
                {invites.map((i) => (
                  <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <span>{i.label || tx('Invite')} {tx('as')}{' '}{i.role === 'admin' ? 'admin' : 'coach'}{tx(', ending …')}{tx(i.hint)}{i.expires_at ? `, ${tr('valid until {d}', { d: day(i.expires_at) })}` : ''}</span>
                    <button onClick={() => withdraw(i.id)} className="underline underline-offset-4">{tx('Withdraw')}</button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>

      <section className="mt-12" aria-labelledby="h-clients">
        <h2 id="h-clients" className="text-[28px]">{tx('Clients')}</h2>
        <p className="mt-1 text-sm text-muted">{clients ? `${tr(clients.length === 1 ? tx('{n} client') : tx('{n} clients'), { n: clients.length })}${free ? `, ${tr('{n} without coach', { n: free })}` : ''}.` : ''} {tx('A client can have more than one coach.')}</p>
        <div className="mt-3 flex flex-wrap items-center gap-4">
          <label className="block w-full max-w-sm"><span className="sr-only">{tx('Search clients')}</span>
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tx('Search by name')} className="field" /></label>
          {free > 0 && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={onlyFree} onChange={(e) => setOnlyFree(e.target.checked)} className="size-4" /> {tx('Only without coach')}</label>}
        </div>
        {!clients ? <p className="mt-3 text-muted">{tx('Loading clients…')}</p> : !shown.length ? <p className="mt-3 text-muted">{clients.length ? tx('No client matches.') : tx('No clients yet. Share your link on the Athletes page.')}</p> : (
          <ul className="mt-3 divide-y divide-line rounded-lg border border-line bg-surface">
            {shown.map((c) => {
              const mine = c.coaches.find((k) => k.coach_id === me);
              const open = mine ?? c.coaches[0];
              const others = coaches.filter((k) => !c.coaches.some((x) => x.coach_id === k.user_id));
              return (
                <li key={c.athlete_id} className="flex flex-wrap items-start justify-between gap-3 px-4 py-3">
                  <span className="min-w-0">
                    {open ? <Link href={`/app/athletes/view?id=${open.link_id}`} className="font-semibold underline-offset-4 hover:underline">{c.name}</Link> : <span className="font-semibold">{c.name}</span>}
                    <span className="mt-1 flex flex-wrap gap-1.5 text-sm">
                      {c.coaches.length ? c.coaches.map((k) => (
                        <span key={k.link_id} className="inline-flex items-center gap-1 rounded-full border border-line px-2.5 py-0.5">
                          {k.coach_id === me ? tx('You') : k.name}
                          {(admin || k.coach_id === me) && <button onClick={() => letGo(c, k)} aria-label={tr('End the link between {k} and {c}', { k: k.name, c: c.name })} className="-mr-1 grid size-6 place-items-center rounded-full text-muted hover:text-ink"><XIcon size={14} /></button>}
                        </span>
                      )) : <span className="font-semibold text-danger">{tx('No coach yet')}</span>}
                      {c.status !== 'active' && <span className="text-muted">{c.status === 'paused' ? tx('Paused') : tx('Invited')}</span>}
                    </span>
                  </span>
                  <span className="flex flex-wrap items-center gap-3 text-sm">
                    {!mine && current.is_coach && <button onClick={() => assign(c)} className="btn btn-quiet">{tx('Link to me')}</button>}
                    {admin && others.filter((k) => k.user_id !== me).length > 0 && (
                      <label><span className="sr-only">{tx('Assign')}{' '}{c.name} {tx('to a coach')}</span>
                        <select value="" onChange={(e) => e.target.value && assign(c, e.target.value)} className="field py-2">
                          <option value="">{tx('Assign to…')}</option>
                          {others.filter((k) => k.user_id !== me).map((k) => <option key={k.user_id} value={k.user_id}>{k.name}</option>)}
                        </select>
                      </label>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </article>
  );
}

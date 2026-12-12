'use client';
// For platform admins: every company on Trainbord with its counts. Never the clients or their files.
// New companies start empty with a link for their first admin; deactivating closes a company without deleting anything.
import { useEffect, useState } from 'react';
import { codeUrl, shareLink } from '@/lib/invite';
import { useCompanies } from '@/lib/company';
import { supabase } from '@/lib/supabase';

type Co = { id: string; name: string; status: string; created_at: string; admins: string[]; coaches: number; clients: number; open_invites: number };
type Admin = { user_id: string; name: string; email: string; since: string };

const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

export default function PlatformPage() {
  const { platformAdmin, loading } = useCompanies();
  const [cos, setCos] = useState<Co[] | null>(null);
  const [admins, setAdmins] = useState<Admin[]>([]);
  const [v, setV] = useState(0);
  const [msg, setMsg] = useState('');
  const [made, setMade] = useState<{ name: string; url: string } | null>(null);
  const [q, setQ] = useState('');

  useEffect(() => {
    if (!platformAdmin) return;
    let live = true;
    (async () => {
      const [c, a] = await Promise.all([supabase.rpc('admin_companies'), supabase.rpc('admin_platform_admins')]);
      if (!live) return;
      if (c.error) return setMsg('The companies could not be loaded. Reload the page.');
      setCos((c.data ?? []) as Co[]);
      setAdmins((a.data ?? []) as Admin[]);
    })();
    return () => { live = false; };
  }, [platformAdmin, v]);

  if (loading) return <p className="text-muted">Loading…</p>;
  if (!platformAdmin) return <p className="text-muted">This page is for platform admins.</p>;

  async function create(f: FormData) {
    const name = String(f.get('name') ?? '').trim();
    const { data, error } = await supabase.rpc('admin_create_company', { p_name: name });
    if (error || !data) return setMsg(error?.message.includes('name') ? error.message : 'The company could not be made. Try again.');
    setMade({ name, url: codeUrl((data as { code: string }).code) });
    setMsg(''); setV((x) => x + 1);
  }
  async function status(c: Co) {
    const off = c.status === 'active';
    if (off && !confirm(`Deactivate ${c.name}? Its ${c.coaches} coach${c.coaches === 1 ? '' : 'es'} lose access to its clients and codes stop working. Nothing is deleted; you can activate it again.`)) return;
    const { error } = await supabase.rpc('admin_set_company_status', { p_company: c.id, p_status: off ? 'inactive' : 'active' });
    setMsg(error ? 'That could not be changed. Try again.' : off ? `${c.name} is deactivated.` : `${c.name} is active again.`);
    setV((x) => x + 1);
  }
  async function setAdmin(email: string, on: boolean) {
    const { error } = await supabase.rpc('admin_set_platform_admin', { p_email: email, p_on: on });
    setMsg(error ? (/account|always/.test(error.message) ? error.message : 'That could not be changed. Try again.') : on ? `${email} is now platform admin.` : `${email} is no longer platform admin.`);
    setV((x) => x + 1);
  }

  const shown = (cos ?? []).filter((c) => !q.trim() || c.name.toLowerCase().includes(q.trim().toLowerCase()));
  const total = (cos ?? []).filter((c) => c.status === 'active');

  return (
    <article className="pb-24">
      <title>Platform · Trainbord</title>
      <h1 className="text-[clamp(36px,5vw,52px)]">Platform</h1>
      <p className="mt-2 max-w-[65ch] text-muted">Every company on Trainbord. You see counts and admins, never the clients or what their coaches wrote.</p>
      {cos && <p className="mt-4 text-lg"><strong>{total.length}</strong> active compan{total.length === 1 ? 'y' : 'ies'}, <strong>{total.reduce((s, c) => s + c.coaches, 0)}</strong> coaches, <strong>{total.reduce((s, c) => s + c.clients, 0)}</strong> clients.</p>}
      {msg && <p role="status" className="mt-4 rounded-md border border-line bg-surface px-4 py-3 text-sm">{msg}</p>}

      <section className="mt-10" aria-labelledby="h-new">
        <h2 id="h-new" className="text-[28px]">New company</h2>
        {made ? (
          <div className="mt-3 rounded-lg border border-line bg-surface p-4">
            <p>{made.name} is made. Send this link to the person who will run it: they become its first admin. Valid for 14 days, shown only now.</p>
            <p className="mt-2 break-all rounded-md border border-line bg-raised px-3 py-2 font-semibold">{made.url}</p>
            <div className="mt-3 flex gap-2">
              <button onClick={async () => { const r = await shareLink(made.url, `Your company ${made.name} on Trainbord`); setMsg(r === 'copied' ? 'Link copied.' : r === 'shared' ? '' : 'Could not copy. Select the link and copy it yourself.'); }} className="btn btn-primary">Copy or share</button>
              <button onClick={() => setMade(null)} className="btn btn-quiet">Done</button>
            </div>
          </div>
        ) : (
          <form action={create} className="mt-3 flex flex-wrap items-end gap-3">
            <label className="text-sm"><span className="mb-1 block font-semibold">Name</span><input name="name" required maxLength={120} className="field w-72" placeholder="Gym or trainer name" /></label>
            <button className="btn btn-primary">Make company</button>
          </form>
        )}
      </section>

      <section className="mt-12" aria-labelledby="h-cos">
        <h2 id="h-cos" className="text-[28px]">Companies</h2>
        <label className="mt-3 block max-w-sm"><span className="sr-only">Search companies</span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name" className="field" /></label>
        {!cos ? <p className="mt-3 text-muted">Loading…</p> : (
          <div className="mt-3 overflow-x-auto rounded-lg border border-line">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-line bg-surface text-muted">
                <tr><th className="px-4 py-3 font-medium">Company</th><th className="px-4 py-3 font-medium">Admins</th><th className="px-4 py-3 text-right font-medium">Coaches</th><th className="px-4 py-3 text-right font-medium">Clients</th><th className="px-4 py-3 text-right font-medium">Open invites</th><th className="px-4 py-3 font-medium">Since</th><th className="px-4 py-3"><span className="sr-only">Status</span></th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {shown.map((c) => (
                  <tr key={c.id} className={c.status === 'active' ? '' : 'text-muted'}>
                    <td className="px-4 py-3 font-semibold">{c.name}{c.status !== 'active' && <span className="block font-normal">Deactivated</span>}</td>
                    <td className="px-4 py-3">{c.admins.length ? c.admins.join(', ') : <span className="text-danger">No admin yet</span>}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{c.coaches}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{c.clients}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{c.open_invites}</td>
                    <td className="px-4 py-3">{day(c.created_at)}</td>
                    <td className="px-4 py-3 text-right"><button onClick={() => status(c)} className={`underline underline-offset-4 ${c.status === 'active' ? 'text-danger' : ''}`}>{c.status === 'active' ? 'Deactivate' : 'Activate'}</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="mt-12" aria-labelledby="h-admins">
        <h2 id="h-admins" className="text-[28px]">Platform admins</h2>
        <ul className="mt-3 divide-y divide-line rounded-lg border border-line bg-surface">
          {admins.map((a) => (
            <li key={a.user_id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
              <span><span className="block font-semibold">{a.name || a.email}</span><span className="text-muted">{a.email}, since {day(a.since)}</span></span>
              {admins.length > 1 && <button onClick={() => confirm(`Remove ${a.email} as platform admin?`) && setAdmin(a.email, false)} className="underline underline-offset-4">Remove</button>}
            </li>
          ))}
        </ul>
        <form action={(f) => setAdmin(String(f.get('email') ?? '').trim(), true)} className="mt-3 flex flex-wrap items-end gap-3">
          <label className="text-sm"><span className="mb-1 block font-semibold">E-mail of their Trainbord account</span><input name="email" type="email" required className="field w-72" /></label>
          <button className="btn btn-quiet">Add platform admin</button>
        </form>
      </section>
    </article>
  );
}

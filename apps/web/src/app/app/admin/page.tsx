'use client';
// For platform admins: every company on Trainbord with its counts. Never the clients or their files.
// New companies start empty with a link for their first admin; deactivating closes a company without deleting anything.
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { dateLocale, useT } from '@/lib/i18n';
import { codeUrl, shareLink } from '@/lib/invite';
import { useCompanies } from '@/lib/company';
import { supabase } from '@/lib/supabase';
import { SubmitButton } from '@/components/submit-button';

type Co = { id: string; name: string; status: string; created_at: string; admins: string[]; coaches: number; clients: number; open_invites: number };
type Admin = { user_id: string; name: string; email: string; since: string };

const day = (iso: string) => new Date(iso).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short', year: 'numeric' });

type Missed = { question: string; answer: string | null; lang: string; who: string; times: number; last_day: string };
type Problem = { id: string; at: string; who: string; email: string; message: string; page: string; device: string; done_at: string | null };
type Fault = { message: string; page: string; place: string; device: string; times: number; people: number; last_at: string };

export default function PlatformPage() {
  const tx = useT();
  const [wanted, setWanted] = useState<number | null>(null);
  useEffect(() => { supabase.rpc('admin_premium_interest').then(({ data, error }) => { if (!error) setWanted(data); }); }, []);
  const [faults, setFaults] = useState<Fault[] | 'failed' | null>(null);
  const [problems, setProblems] = useState<Problem[] | 'failed' | null>(null);
  const [missed, setMissed] = useState<Missed[] | 'failed' | null>(null);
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
      const [c, a, e, b, r] = await Promise.all([supabase.rpc('admin_companies'), supabase.rpc('admin_platform_admins'), supabase.rpc('admin_app_errors'), supabase.rpc('admin_bella_questions'), supabase.rpc('admin_problem_reports')]);
      if (!live) return;
      setProblems(r.error ? 'failed' : (r.data ?? []));
      setFaults(e.error ? 'failed' : (e.data ?? []));
      setMissed(b.error ? 'failed' : (b.data ?? []));
      if (c.error) return setMsg(tx('The companies could not be loaded. Reload the page.'));
      setCos((c.data ?? []) as Co[]);
      setAdmins((a.data ?? []) as Admin[]);
    })();
    return () => { live = false; };
  }, [platformAdmin, v]);

  if (loading) return <p className="text-muted">{tx('Loading…')}</p>;
  if (!platformAdmin) return <p className="text-muted">{tx('This page is for platform admins.')}</p>;

  async function create(f: FormData) {
    const name = String(f.get('name') ?? '').trim();
    const { data, error } = await supabase.rpc('admin_create_company', { p_name: name });
    if (error || !data) return setMsg(error?.message.includes('name') ? error.message : tx('The company could not be made. Try again.'));
    setMade({ name, url: codeUrl((data as { code: string }).code) });
    setMsg(''); setV((x) => x + 1);
  }
  async function status(c: Co) {
    const off = c.status === 'active';
    if (off && !confirm(tx('Deactivate {name}? Its coaches ({n}) lose access to its clients and codes stop working. Nothing is deleted; you can activate it again.', { name: c.name, n: c.coaches }))) return;
    const { error } = await supabase.rpc('admin_set_company_status', { p_company: c.id, p_status: off ? 'inactive' : 'active' });
    setMsg(error ? tx('That could not be changed. Try again.') : off ? tx('{name} is deactivated.', { name: c.name }) : tx('{name} is active again.', { name: c.name }));
    setV((x) => x + 1);
  }
  async function setAdmin(email: string, on: boolean) {
    const { error } = await supabase.rpc('admin_set_platform_admin', { p_email: email, p_on: on });
    setMsg(error ? (/account|always/.test(error.message) ? error.message : tx('That could not be changed. Try again.')) : on ? tx('{name} is now platform admin.', { name: email }) : tx('{name} is no longer platform admin.', { name: email }));
    setV((x) => x + 1);
  }

  async function tick(p: Problem) {
    const { error } = await supabase.rpc('admin_problem_done', { p_id: p.id, p_done: !p.done_at });
    if (error) return setMsg(tx('That could not be changed. Try again.'));
    setV((x) => x + 1);
  }
  const shown = (cos ?? []).filter((c) => !q.trim() || c.name.toLowerCase().includes(q.trim().toLowerCase()));
  const total = (cos ?? []).filter((c) => c.status === 'active');

  return (
    <article className="pb-24">
      <title>Platform · Trainbord</title>
      <h1 className="text-[clamp(36px,5vw,52px)]">{tx('Platform')}</h1>
      <p className="mt-2 max-w-[65ch] text-muted">{tx('Every company on Trainbord. You see counts and admins, never the clients or what their coaches wrote.')}</p>
      {cos && <p className="mt-4 text-lg">{tx('Active companies: {a}. Coaches: {b}. Clients: {c}.', { a: total.length, b: total.reduce((s, c) => s + c.coaches, 0), c: total.reduce((s, c) => s + c.clients, 0) })}</p>}
      {wanted != null && <p className="mt-1 text-lg">{tx('Want to hear when Premium is here: {n}.', { n: wanted })}</p>}
      {msg && <p role="status" className="mt-4 rounded-md border border-line bg-surface px-4 py-3 text-sm">{msg}</p>}

      <Link href="/app/admin/videos" className="mt-6 flex items-center justify-between gap-4 rounded-lg border border-line bg-surface px-5 py-4 hover:border-muted">
        <span><span className="block font-display text-[22px] leading-tight">{tx('Exercise videos')}</span><span className="block text-sm text-muted">{tx('Film the exercises with your phone')}</span></span><span aria-hidden="true" className="text-xl text-muted">›</span></Link>

      <section id="problems" className="mt-10 scroll-mt-20" aria-labelledby="h-problems">
        <h2 id="h-problems" className="text-[28px]">{tx('What people report')}</h2>
        <p className="mt-1 max-w-[65ch] text-sm text-muted">{tx('Sent with the button at the bottom of every page. Kept for 180 days.')}</p>
        {problems === null ? <p className="mt-3 text-muted">{tx('Loading…')}</p> : problems === 'failed' ? <p className="mt-3 text-sm text-danger">{tx('The reports could not be loaded. Reload the page.')}</p>
          : !problems.length ? <p className="mt-3 rounded-lg border border-line bg-surface px-4 py-3 text-sm">{tx('No reports yet.')}</p> : (
          <ul className="mt-3 divide-y divide-line rounded-lg border border-line bg-surface">{problems.map((p) => (
            <li key={p.id} className={`px-4 py-3 text-sm ${p.done_at ? 'text-muted' : ''}`}>
              <p className="whitespace-pre-wrap break-words font-semibold">{p.message}</p>
              <p className="mt-1 text-muted">{p.who} · <a href={`mailto:${p.email}`} className="underline underline-offset-4">{p.email}</a> · {day(p.at)}</p>
              <p className="mt-1 text-muted">{p.page} · {p.device}</p>
              <button type="button" onClick={() => tick(p)} className="mt-1 min-h-10 underline underline-offset-4">{p.done_at ? tx('Open again') : tx('Solved')}</button>
            </li>))}</ul>)}
      </section>

      <section className="mt-10" aria-labelledby="h-new">
        <h2 id="h-new" className="text-[28px]">{tx('New company')}</h2>
        {made ? (
          <div className="mt-3 rounded-lg border border-line bg-surface p-4">
            <p>{tx('{name} is made. Send this link to the person who will run it: they become its first admin. Valid for 14 days, shown only now.', { name: made.name })}</p>
            <p className="mt-2 break-all rounded-md border border-line bg-raised px-3 py-2 font-semibold">{made.url}</p>
            <div className="mt-3 flex gap-2">
              <button onClick={async () => { await shareLink(made.url, tx('Your company {name} on Trainbord', { name: made.name })); }} className="btn btn-primary">{tx('Copy or share')}</button>
              <button onClick={() => setMade(null)} className="btn btn-quiet">{tx('Done')}</button>
            </div>
          </div>
        ) : (
          <form action={create} className="mt-3 flex flex-wrap items-end gap-3">
            <label className="text-sm"><span className="mb-1 block font-semibold">{tx('Name')}</span><input name="name" required maxLength={120} className="field w-72" placeholder={tx('Gym or trainer name')} /></label>
            <SubmitButton className="btn btn-primary">{tx('Make company')}</SubmitButton>
          </form>
        )}
      </section>

      <section className="mt-12" aria-labelledby="h-faults">
        <h2 id="h-faults" className="text-[28px]">{tx('Faults in the app')}</h2>
        <p className="mt-1 max-w-[65ch] text-sm text-muted">{tx('When the app breaks for someone, it is listed here for 30 days and you get a notice the first time. Without names and without what they typed.')}</p>
        {faults === null ? <p className="mt-3 text-muted">{tx('Loading…')}</p> : faults === 'failed' ? <p className="mt-3 text-sm text-danger">{tx('The faults could not be loaded. Reload the page.')}</p>
          : !faults.length ? <p className="mt-3 rounded-lg border border-line bg-surface px-4 py-3 text-sm">{tx('No faults in the last 30 days.')}</p> : (
          <ul className="mt-3 divide-y divide-line rounded-lg border border-line bg-surface">
            {faults.map((f) => (
              <li key={f.message} className="px-4 py-3 text-sm">
                <p className="break-words font-semibold">{f.message}</p>
                <p className="mt-1 text-muted">{f.page} · {f.device}</p>
                <p className="mt-1 text-muted">{tx('{n} times, {p} people, last on {d}', { n: f.times, p: f.people, d: day(f.last_at) })}</p>
                {f.place && <details className="mt-1"><summary className="cursor-pointer underline underline-offset-4">{tx('Technical details')}</summary><pre className="mt-2 overflow-x-auto whitespace-pre-wrap break-all text-xs">{f.place}</pre></details>}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-12" aria-labelledby="h-bella">
        <h2 id="h-bella" className="text-[28px]">{tx('Questions Bella could not answer')}</h2>
        <p className="mt-1 max-w-[65ch] text-sm text-muted">{tx('Without a name, for 90 days. The questions asked most are on top. Questions about pain or health are never kept.')}</p>
        {missed === null ? <p className="mt-3 text-muted">{tx('Loading…')}</p> : missed === 'failed' ? <p className="mt-3 text-sm text-danger">{tx('The questions could not be loaded. Reload the page.')}</p>
          : !missed.length ? <p className="mt-3 rounded-lg border border-line bg-surface px-4 py-3 text-sm">{tx('No open questions.')}</p> : (
          <ul className="mt-3 divide-y divide-line rounded-lg border border-line bg-surface">
            {missed.map((m) => (
              <li key={`${m.question}${m.answer}${m.lang}${m.who}`} className="px-4 py-3 text-sm">
                <p className="break-words font-semibold">{m.question}</p>
                <p className="mt-1 text-muted">{m.who === 'c' ? tx('coach') : m.who === 'a' ? tx('athlete with a coach') : tx('athlete on their own')} · {m.lang.toUpperCase()} · {m.times}× · {day(m.last_day)}{m.answer ? ` · ${tx('the answer did not help')}` : ''}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-12" aria-labelledby="h-cos">
        <h2 id="h-cos" className="text-[28px]">{tx('Companies')}</h2>
        <label className="mt-3 block max-w-sm"><span className="sr-only">{tx('Search companies')}</span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tx('Search by name')} className="field" /></label>
        {!cos ? <p className="mt-3 text-muted">{tx('Loading…')}</p> : (
          <div className="relative mt-3 overflow-x-auto rounded-lg border border-line">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-line bg-surface text-muted">
                <tr><th className="px-4 py-3 font-medium">{tx('Company')}</th><th className="px-4 py-3 font-medium">{tx('Admins')}</th><th className="px-4 py-3 text-right font-medium">{tx('Coaches')}</th><th className="px-4 py-3 text-right font-medium">{tx('Clients')}</th><th className="px-4 py-3 text-right font-medium">{tx('Open invites')}</th><th className="px-4 py-3 font-medium">{tx('Since')}</th><th className="px-4 py-3"><span className="sr-only">{tx('Status')}</span></th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {shown.map((c) => (
                  <tr key={c.id} className={c.status === 'active' ? '' : 'text-muted'}>
                    <td className="px-4 py-3 font-semibold">{c.name}{c.status !== 'active' && <span className="block font-normal">{tx('Deactivated')}</span>}</td>
                    <td className="px-4 py-3">{c.admins.length ? c.admins.join(', ') : <span className="text-danger">{tx('No admin yet')}</span>}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{c.coaches}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{c.clients}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{c.open_invites}</td>
                    <td className="px-4 py-3">{day(c.created_at)}</td>
                    <td className="px-4 py-3 text-right"><button onClick={() => status(c)} className={`underline underline-offset-4 ${c.status === 'active' ? 'text-danger' : ''}`}>{c.status === 'active' ? tx('Deactivate') : tx('Activate')}</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="mt-12" aria-labelledby="h-admins">
        <h2 id="h-admins" className="text-[28px]">{tx('Platform admins')}</h2>
        <ul className="mt-3 divide-y divide-line rounded-lg border border-line bg-surface">
          {admins.map((a) => (
            <li key={a.user_id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
              <span><span className="block font-semibold">{a.name || a.email}</span><span className="text-muted">{a.email}, {tx('since {d}', { d: day(a.since) })}</span></span>
              {admins.length > 1 && <button onClick={() => confirm(tx('Remove {name} as platform admin?', { name: a.email })) && setAdmin(a.email, false)} className="underline underline-offset-4">{tx('Remove')}</button>}
            </li>
          ))}
        </ul>
        <form action={(f) => setAdmin(String(f.get('email') ?? '').trim(), true)} className="mt-3 flex flex-wrap items-end gap-3">
          <label className="text-sm"><span className="mb-1 block font-semibold">{tx('E-mail of their Trainbord account')}</span><input name="email" type="email" required className="field w-72" /></label>
          <SubmitButton className="btn btn-quiet">{tx('Add platform admin')}</SubmitButton>
        </form>
      </section>
    </article>
  );
}

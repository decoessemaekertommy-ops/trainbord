'use client';
import { useT } from '@/lib/i18n';
// The intake of the company, for its coaches. Admins manage the base questions every client answers; every coach can
// add their own questions, which go to the clients they follow. Questions are switched off, never deleted, so the
// answers already given stay readable.
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useCompanies } from '@/lib/company';
import { supabase, userId } from '@/lib/supabase';
import { SubmitButton } from '@/components/submit-button';
import { toast } from '@/lib/toast';

type Q = { id: string; section: string; label: string; hint: string; kind: string; options: string[]; required: boolean; sensitive: boolean; position: number; active: boolean; coach_id: string | null };
type Ctx = { me: string; company: string; name: string; admin: boolean; template: string; intro: string };

const KINDS: [string, string][] = [['text', 'Short answer'], ['long', 'Long answer'], ['choice', 'Choice'], ['yesno', 'Yes / no'], ['scale', 'Scale 1–5'], ['number', 'Number']];
const kindLabel = (k: string) => KINDS.find(([v]) => v === k)?.[1] ?? k;

export default function IntakeQuestions() {
  const tx = useT();
  const [c, setC] = useState<Ctx | null | undefined>(undefined);
  const [qs, setQs] = useState<Q[]>([]);
  const [v, setV] = useState(0);
  const [msg, setMsg] = useState('');
  const { current, loading } = useCompanies();

  useEffect(() => {
    let live = true;
    (async () => {
      if (loading) return;
      const me = await userId();
      const m = current ? { company_id: current.company_id, is_admin: current.is_admin, companies: { name: current.name } } : null;
      if (!m) { if (live) setC(null); return; }
      const [t, q] = await Promise.all([
        supabase.from('intake_templates').select('id, intro').eq('company_id', m.company_id).single(),
        supabase.from('intake_questions').select('id, section, label, hint, kind, options, required, sensitive, position, active, coach_id').eq('company_id', m.company_id).order('position'),
      ]);
      if (!live) return;
      setC({ me, company: m.company_id, name: (m.companies as unknown as { name: string } | null)?.name ?? '', admin: m.is_admin, template: t.data?.id ?? '', intro: t.data?.intro ?? '' });
      setQs((q.data ?? []) as unknown as Q[]);
    })();
    return () => { live = false; };
  }, [v, current, loading]);

  if (c === undefined) return <p className="text-muted">{tx('Loading…')}</p>;
  if (c === null) return <p className="text-muted">{tx('You do not work in a company yet.')}</p>;
  const base = qs.filter((q) => !q.coach_id);
  const mine = qs.filter((q) => q.coach_id === c.me);

  async function save(q: Partial<Q> & { id?: string }) {
    const { error } = q.id ? await supabase.from('intake_questions').update(q).eq('id', q.id)
      : await supabase.from('intake_questions').insert({ ...q, template_id: c!.template, company_id: c!.company } as never);
    if (error) setMsg(tx('That could not be saved. Try again.')); else { setMsg(''); toast(tx('Saved.')); }
    setV((x) => x + 1);
  }
  async function move(list: Q[], i: number, d: -1 | 1) {
    const a = list.at(i), b = list.at(i + d);
    if (!a || !b) return;
    await Promise.all([supabase.from('intake_questions').update({ position: b.position }).eq('id', a.id), supabase.from('intake_questions').update({ position: a.position }).eq('id', b.id)]);
    setV((x) => x + 1);
  }
  async function saveIntro(intro: string) {
    const { error } = await supabase.from('intake_templates').update({ intro }).eq('id', c!.template);
    if (error) setMsg(tx('The introduction could not be saved. Try again.')); else { setMsg(''); toast(tx('Introduction saved.')); }
  }

  const list = (rows: Q[], editable: boolean) => (
    <ol className="mt-3 divide-y divide-line rounded-lg border border-line bg-surface">
      {rows.map((q, i) => (
        <li key={q.id} className={`flex flex-wrap items-start justify-between gap-3 px-4 py-3 ${q.active ? '' : 'opacity-60'}`}>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">{tx(q.label)}{q.required && <span className="font-normal text-muted"> {tx('· needed')}</span>}</span>
            <span className="block text-sm text-muted">{q.section || tx('No section')} · {kindLabel(q.kind)}{q.kind === 'choice' ? `: ${q.options.join(', ')}` : ''}{q.sensitive ? tx(' · health') : ''}{q.active ? '' : tx(' · switched off')}</span>
          </span>
          {editable && (
            <span className="flex flex-wrap gap-x-3 text-sm">
              <button onClick={() => move(rows, i, -1)} disabled={i === 0} aria-label={tx('Move up')} className="underline underline-offset-4 disabled:opacity-40">{tx('Up')}</button>
              <button onClick={() => move(rows, i, 1)} disabled={i === rows.length - 1} aria-label={tx('Move down')} className="underline underline-offset-4 disabled:opacity-40">{tx('Down')}</button>
              <button onClick={() => save({ id: q.id, required: !q.required })} className="underline underline-offset-4">{q.required ? tx('Make optional') : tx('Make needed')}</button>
              <button onClick={() => save({ id: q.id, active: !q.active })} className="underline underline-offset-4">{q.active ? tx('Switch off') : tx('Switch on')}</button>
            </span>
          )}
        </li>
      ))}
    </ol>
  );

  return (
    <article className="max-w-[860px] pb-24">
      <title>{tx('Intake questions · Trainbord')}</title>
      <Link href="/app/athletes" className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline">{tx('← Athletes')}</Link>
      <h1 className="mt-4 text-[clamp(36px,5vw,52px)]">{tx('Intake questions')}</h1>
      <p className="mt-2 max-w-[65ch] text-muted">{tx('A new client of')}{' '}{c.name} {tx('answers these after joining, together with their sport profile. What is answered is never asked again; a question you add later is asked as soon as they open the app. Switching a question off keeps the answers already given.')}</p>

      <section className="mt-10" aria-labelledby="h-base">
        <h2 id="h-base" className="text-[28px]">{tx('Questions of')}{' '}{c.name}</h2>
        <p className="mt-1 text-sm text-muted">{c.admin ? tx('Every client answers these. You manage them as admin of the company.') : tx('Every client answers these. The admins of the company manage them.')}</p>
        {c.admin && (
          <label className="mt-3 block text-sm"><span className="mb-1 block font-semibold">{tx('Introduction the client reads first')}</span>
            <textarea defaultValue={c.intro} onBlur={(e) => e.target.value !== c.intro && saveIntro(e.target.value)} maxLength={600} rows={2} className="w-full rounded-md border border-line bg-surface p-3" /></label>
        )}
        {list(base, c.admin)}
        {c.admin && <NewQuestion onAdd={(q) => save({ ...q, coach_id: null, position: (base.at(-1)?.position ?? 0) + 10 })} />}
      </section>

      <section className="mt-12" aria-labelledby="h-mine">
        <h2 id="h-mine" className="text-[28px]">{tx('Your extra questions')}</h2>
        <p className="mt-1 text-sm text-muted">{tx('Only the clients you follow get these, after the questions of the company. Other coaches see the answers too.')}</p>
        {mine.length ? list(mine, true) : <p className="mt-3 text-muted">{tx('No extra questions yet.')}</p>}
        <NewQuestion onAdd={(q) => save({ ...q, coach_id: c.me, section: q.section || tx('More questions'), position: 1000 + (mine.at(-1)?.position ?? 0) + 10 })} />
      </section>
      {msg && <p role="status" className="mt-4 text-sm">{msg}</p>}
    </article>
  );
}

function NewQuestion({ onAdd }: { onAdd: (q: Partial<Q>) => void }) {
  const tx = useT();
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState('text');
  if (!open) return <button onClick={() => setOpen(true)} className="btn btn-quiet mt-3">{tx('Add a question')}</button>;
  return (
    <form className="mt-3 grid gap-3 rounded-lg border border-line bg-surface p-4 sm:grid-cols-2" action={(f) => {
      const label = String(f.get('label') ?? '').trim();
      if (!label) return;
      const options = kind === 'choice' ? String(f.get('options') ?? '').split(',').map((x) => x.trim()).filter(Boolean).slice(0, 20)
        : kind === 'scale' ? [String(f.get('low') || tx('Low')), String(f.get('high') || tx('High'))] : [];
      onAdd({ label, hint: String(f.get('hint') ?? '').trim(), section: String(f.get('section') ?? '').trim(), kind, options, required: f.get('required') === 'on', sensitive: f.get('sensitive') === 'on' });
      setOpen(false);
    }}>
      <label className="text-sm sm:col-span-2"><span className="mb-1 block font-semibold">{tx('Question')}</span><input name="label" required maxLength={300} className="field w-full" /></label>
      <label className="text-sm sm:col-span-2"><span className="mb-1 block font-semibold">{tx('Help text (optional)')}</span><input name="hint" maxLength={300} className="field w-full" /></label>
      <label className="text-sm"><span className="mb-1 block font-semibold">{tx('Section')}</span><input name="section" maxLength={60} placeholder={tx('Your goal, Health check…')} className="field w-full" /></label>
      <label className="text-sm"><span className="mb-1 block font-semibold">{tx('Answer')}</span>
        <select value={kind} onChange={(e) => setKind(e.target.value)} className="field w-full">{KINDS.map(([v, l]) => <option key={v} value={v}>{tx(l)}</option>)}</select></label>
      {kind === 'choice' && <label className="text-sm sm:col-span-2"><span className="mb-1 block font-semibold">{tx('Options, separated by commas')}</span><input name="options" required className="field w-full" placeholder={tx('Morning, Afternoon, Evening')} /></label>}
      {kind === 'scale' && <>
        <label className="text-sm"><span className="mb-1 block font-semibold">{tx('Word at 1')}</span><input name="low" maxLength={20} placeholder={tx('Low')} className="field w-full" /></label>
        <label className="text-sm"><span className="mb-1 block font-semibold">{tx('Word at 5')}</span><input name="high" maxLength={20} placeholder={tx('High')} className="field w-full" /></label>
      </>}
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="required" className="size-4" /> {tx('Needed to finish the intake')}</label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="sensitive" className="size-4" /> {tx('Health question')}</label>
      <div className="flex gap-2 sm:col-span-2"><SubmitButton className="btn btn-primary">{tx('Add')}</SubmitButton><button type="button" onClick={() => setOpen(false)} className="btn btn-quiet">{tx('Cancel')}</button></div>
    </form>
  );
}

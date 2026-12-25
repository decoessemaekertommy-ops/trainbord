'use client';
import { t as tr, useT } from '@/lib/i18n';
// On a client's page, for the coaches of the company: what the client answered in this company's intake.
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { CompanyIntake } from '@/components/company-intake';

type Q = { id: string; section: string; label: string; kind: string; options: string[]; required: boolean; sensitive: boolean; position: number; active: boolean; coach_id: string | null };

const show = (q: Q, v: unknown) => q.kind === 'yesno' ? (v ? tr('Yes') : tr('No'))
  : q.kind === 'scale' ? `${v}/5${q.options[0] ? ` (1 = ${q.options[0].toLowerCase()}, 5 = ${String(q.options[1] ?? '').toLowerCase()})` : ''}` : String(v);

export function IntakeAnswers({ link, athleteId, name }: { link: string; athleteId: string; name: string }) {
  const tx = useT();
  const [d, setD] = useState<{ company: string; qs: Q[]; a: Record<string, unknown>; left: number } | null>(null);
  const [open, setOpen] = useState(false);
  const [filling, setFilling] = useState(false);
  const [v, setV] = useState(0);   // reload after filling in
  useEffect(() => {
    let live = true;
    (async () => {
      const { data: l } = await supabase.from('coach_athletes').select('company_id').eq('id', link).maybeSingle();
      const company = l?.company_id;
      if (!company) return;
      const [q, r, st] = await Promise.all([
        supabase.from('intake_questions').select('id, section, label, kind, options, required, sensitive, position, active, coach_id').eq('company_id', company).order('position'),
        supabase.from('intake_responses').select('question_id, value').eq('company_id', company).eq('athlete_id', athleteId),
        supabase.rpc('intake_status', { p_company: company, p_athlete: athleteId }),
      ]);
      if (!live) return;
      const a = Object.fromEntries((r.data ?? []).map((x) => [x.question_id, x.value]));
      // switched-off questions only when they were answered
      const qs = ((q.data ?? []) as unknown as Q[]).filter((x) => x.active || x.id in a);
      setD({ company, qs, a, left: Number((st.data as { required_left?: number } | null)?.required_left ?? 0) });
    })();
    return () => { live = false; };
  }, [link, athleteId, v]);
  if (!d) return null;
  const answered = d.qs.filter((q) => q.id in d.a);
  const yes = d.qs.filter((q) => q.kind === 'yesno' && q.sensitive && d.a[q.id] === true);
  const sections = [...new Set(answered.map((q) => q.section || tx('Questions')))];

  return (
    <section aria-labelledby="h-intake-a">
      <h2 id="h-intake-a" className="text-[28px]">{tx('Intake answers')}</h2>
      <p className="mt-1 text-sm text-muted">
        {answered.length ? tr('{a} of {b} answered', { a: answered.length, b: d.qs.filter((q) => q.active).length }) : tr('{n} has not started the intake yet', { n: name })}
        {d.left ? ` · ${tr(d.left === 1 ? tx('{n} needed question open') : tx('{n} needed questions open'), { n: d.left })}` : answered.length ? tx(' · complete') : ''}
        {' · '}<Link href="/app/intake-questions" className="underline underline-offset-4">{tx('Questions')}</Link>
      </p>
      {yes.length > 0 && <p className="mt-2 font-semibold text-danger">{tx('Health check: yes on')}{' '}{yes.length} {tx('question')}{yes.length === 1 ? '' : 's'}{tx('. Ask whether a doctor gave the OK.')}</p>}
      <div className="mt-3">
        {filling ? (
          <div className="rounded-lg border border-line bg-surface p-4">
            <p className="mb-3 text-sm text-muted">{tx('Fill in the questions together with {n}. Every answer saves as you give it; {n} can change them later in the app.', { n: name })}</p>
            <CompanyIntake companyId={d.company} athleteId={athleteId} />
            <button type="button" onClick={() => { setFilling(false); setV((x) => x + 1); }} className="btn btn-primary mt-4">{tx('Done')}</button>
          </div>
        ) : (
          <button type="button" onClick={() => setFilling(true)} className="btn btn-quiet min-h-10">{answered.length ? tx('Change together') : tx('Fill in together')}</button>
        )}
      </div>
      {answered.length > 0 && !filling && (
        <>
          <button onClick={() => setOpen((x) => !x)} aria-expanded={open} className="mt-2 text-sm underline underline-offset-4">{open ? tx('Hide answers') : tx('Show answers')}</button>
          {open && sections.map((s) => (
            <div key={s} className="mt-4">
              <h3 className="font-semibold">{s}</h3>
              <dl className="mt-1 divide-y divide-line rounded-md border border-line bg-surface">
                {answered.filter((q) => (q.section || tx('Questions')) === s).map((q) => (
                  <div key={q.id} className="px-3 py-2 text-sm">
                    <dt className="text-muted">{tx(q.label)}</dt>
                    <dd className={`whitespace-pre-wrap ${q.sensitive && d.a[q.id] === true ? 'font-semibold text-danger' : ''}`}>{show(q, d.a[q.id])}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </>
      )}
    </section>
  );
}

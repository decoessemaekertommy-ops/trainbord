'use client';
import { useT } from '@/lib/i18n';
// The intake of one company, for the client: the company's questions plus those of the coaches who follow them.
// Every answer saves as it is given; what is answered is never asked again (the client can still change it).
import { needsParent } from '@/lib/guardian';
import { useEffect, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';

export type Q = { id: string; section: string; label: string; hint: string; kind: 'text' | 'long' | 'choice' | 'yesno' | 'scale' | 'number';
  options: string[]; required: boolean; sensitive: boolean; position: number; coach_id: string | null };
type V = string | number | boolean;

/** only: show just this group of questions (the intake goes step by step); onGroups tells how many there are. */
export function CompanyIntake({ companyId, athleteId, onProgress, only, onGroups }: { companyId: string; athleteId: string; onProgress?: (left: number) => void; only?: number; onGroups?: (n: number) => void }) {
  const tx = useT();
  const [qs, setQs] = useState<Q[] | null>(null);
  const [intro, setIntro] = useState('');
  const [a, setA] = useState<Record<string, V>>({});
  const [saved, setSaved] = useState<Record<string, 'saving' | 'saved' | 'error' | 'parent'>>({});
  const timers = useRef<Record<string, number>>({});

  useEffect(() => {
    let live = true;
    (async () => {
      const [t, q, r] = await Promise.all([
        supabase.from('intake_templates').select('intro').eq('company_id', companyId).maybeSingle(),
        supabase.from('intake_questions').select('id, section, label, hint, kind, options, required, sensitive, position, coach_id').eq('company_id', companyId).eq('active', true).order('position'),
        supabase.from('intake_responses').select('question_id, value').eq('company_id', companyId).eq('athlete_id', athleteId),
      ]);
      if (!live) return;
      setIntro(t.data?.intro ?? '');
      setQs(((q.data ?? []) as unknown as Q[]).sort((x, y) => Number(!!x.coach_id) - Number(!!y.coach_id) || x.position - y.position));
      setA(Object.fromEntries((r.data ?? []).map((x) => [x.question_id, x.value as V])));
    })();
    return () => { live = false; };
  }, [companyId, athleteId]);

  const left = (qs ?? []).filter((q) => q.required && (a[q.id] === undefined || a[q.id] === '')).length;
  useEffect(() => { if (qs) onProgress?.(left); }, [left, qs, onProgress]);

  const groups = qs ? new Set(qs.map((q) => q.section || 'Questions')).size : null;
  useEffect(() => { if (groups != null) onGroups?.(groups); }, [groups, onGroups]);

  function set(q: Q, v: V, wait = 0) {
    setA((x) => ({ ...x, [q.id]: v }));
    window.clearTimeout(timers.current[q.id]);
    timers.current[q.id] = window.setTimeout(async () => {
      setSaved((x) => ({ ...x, [q.id]: 'saving' }));
      const { error } = await supabase.from('intake_responses').upsert(
        { company_id: companyId, athlete_id: athleteId, question_id: q.id, value: v }, { onConflict: 'company_id,athlete_id,question_id' });
      setSaved((x) => ({ ...x, [q.id]: error ? (needsParent(error) ? 'parent' : 'error') : 'saved' }));
    }, wait);
  }

  if (!qs) return <p className="text-muted">{tx('Loading the questions…')}</p>;
  if (!qs.length) return <p className="text-muted">{tx('No questions from this gym yet.')}</p>;
  const sections = [...new Set(qs.map((q) => q.section || 'Questions'))];
  const answered = qs.filter((q) => a[q.id] !== undefined && a[q.id] !== '').length;

  return (
    <div>
      {intro && !only && <p className="max-w-[65ch] text-muted">{intro}</p>}
      <p className="mt-2 text-sm"><b>{answered} {tx('of')}{' '}{qs.length}</b> {tx('answered')}{left ? tx(' · {a} still needed', { a: left }) : tx(' · all needed questions done')}{tx('. Answers save as you go.')}</p>
      {sections.map((s, n) => {
        if (only != null && n !== only) return null;
        const list = qs.filter((q) => (q.section || 'Questions') === s);
        const health = list.some((q) => q.sensitive);
        return (
          <section key={s} className="mt-8" aria-labelledby={`is-${s}`}>
            <h3 id={`is-${s}`} className="text-[22px]">{s === 'Questions' ? tx('Questions') : s}</h3>
            {health && <p className="mt-1 max-w-[65ch] text-sm text-muted">{tx('Answer honestly. A yes does not mean you cannot train: it means you check with your doctor first. Only the coaches of this gym see these answers.')}</p>}
            <div className="mt-4 space-y-5">
              {list.map((q) => <Field key={q.id} q={q} v={a[q.id]} state={saved[q.id]} onChange={(v, wait) => set(q, v, wait)} />)}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function Field({ q, v, state, onChange }: { q: Q; v: V | undefined; state?: 'saving' | 'saved' | 'error' | 'parent'; onChange: (v: V, wait?: number) => void }) {
  const tx = useT();
  const id = `iq-${q.id}`;
  const label = <>{tx(q.label)}{q.required && <span className="text-muted"> *</span>}</>;
  const note = state === 'parent' ? <span role="alert" className="ml-2 text-sm text-danger">{tx('A parent has to agree first (Settings)')}</span> : state === 'error' ? <span role="alert" className="ml-2 text-sm text-danger">{tx('Not saved, try again')}</span> : state === 'saving' ? <span className="ml-2 text-sm text-muted">{tx('Saving…')}</span> : null;
  const chip = 'btn btn-quiet min-h-10 px-3 text-sm aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface';
  if (q.kind === 'text' || q.kind === 'long' || q.kind === 'number') return (
    <div>
      <label htmlFor={id} className="block font-semibold">{label}{note}</label>
      {q.hint && <p className="text-sm text-muted">{tx(q.hint)}</p>}
      {q.kind === 'long'
        ? <textarea id={id} value={String(v ?? '')} onChange={(e) => onChange(e.target.value, 700)} rows={3} maxLength={2000} className="mt-1 w-full rounded-md border border-line bg-surface p-3" />
        : <input id={id} type={q.kind === 'number' ? 'number' : 'text'} value={String(v ?? '')} onChange={(e) => onChange(q.kind === 'number' ? Number(e.target.value) : e.target.value, 700)} maxLength={300} className="field mt-1 w-full" />}
    </div>
  );
  const opts = q.kind === 'yesno' ? [[tx('Yes'), true], [tx('No'), false]] as [string, V][]
    : q.kind === 'scale' ? [1, 2, 3, 4, 5].map((n) => [String(n), n] as [string, V])
    : q.options.map((o) => [o, o] as [string, V]);
  return (
    <fieldset>
      <legend className="font-semibold">{label}{note}</legend>
      {q.hint && <p className="text-sm text-muted">{tx(q.hint)}</p>}
      <div className="mt-1.5 flex flex-wrap items-center gap-2">
        {q.kind === 'scale' && q.options[0] && <span className="text-sm text-muted">{q.options[0]}</span>}
        {opts.map(([l, val]) => <button key={l} type="button" aria-pressed={v === val} onClick={() => onChange(val)} className={`${chip} ${q.kind === 'scale' ? 'w-11 px-0' : ''}`}>{tx(l)}</button>)}
        {q.kind === 'scale' && q.options[1] && <span className="text-sm text-muted">{q.options[1]}</span>}
      </div>
    </fieldset>
  );
}

'use client';
import { t as tr, useT, dateLocale } from '@/lib/i18n';
import { DateField } from '@/components/date-field';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { programProgress, programWeek } from '@trainbord/core/progress';
import { workoutLabel } from '@/lib/plan-label';
import { Modal } from '@/components/modal';
import { type AthleteOption, type Format, type Kind, formatLabel, formats, kinds } from '@/lib/data';
import { workingCompany } from '@/lib/company';
import { TALK } from '@/lib/talks';
import { supabase, userId } from '@/lib/supabase';
import { SubmitButton } from '@/components/submit-button';
import { toast } from '@/lib/toast';
import { SAVED, Programs } from './shared';

import { Duration, clampMin } from './own-plan-dialog';

export function PlanDialog({ at, athletes, programs, saved = '', onClose, onDone, onClass }: { at: string; athletes: AthleteOption[]; programs: Programs; saved?: string; onClose: () => void; onDone: () => void; onClass: () => void }) {
  const tx = useT();
  const { plans, templates, assigns, links } = programs;
  const [date, time] = at.split('T');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [minutes, setMinutes] = useState(60);
  const [format, setFormat] = useState<Format>('pt');
  const [purpose, setPurpose] = useState<'' | 'intake' | 'review' | 'nutrition'>('');   // a PT slot can be an intake or a review talk
  const [picked, setPicked] = useState<string[]>([]);
  const [day, setDay] = useState(date);
  const many = format !== 'pt';
  // who gives it: you or a colleague coach of the company you work in (the session lands in their calendar)
  const [team, setTeam] = useState<{ id: string; name: string }[]>([]);
  const [company, setCompany] = useState<string | null>(null);
  const [me, setMe] = useState('');
  const [giver, setGiver] = useState('');
  useEffect(() => {
    let live = true;
    (async () => {
      const [uid, { data: mine }] = await Promise.all([userId(), supabase.from('company_members').select('company_id').eq('status', 'active').eq('is_coach', true)]);
      const co = (await workingCompany()) ?? mine?.[0]?.company_id ?? null;
      if (!live) return;
      setMe(uid); setGiver(uid); setCompany(co);
      if (!co) return;
      const { data } = await supabase.rpc('company_team', { p_company: co });
      if (live) setTeam((data ?? []).filter((m) => m.status === 'active' && m.is_coach).map((m) => ({ id: m.user_id, name: m.user_id === uid ? `${m.name || tx('Me')} (me)` : m.name || m.email || tx('Coach') })));
    })();
    return () => { live = false; };
  }, []);

  const tplsOf = (planId: string) => (planId === SAVED ? templates.filter((t) => t.plan_id === null && t.saved !== false) : templates.filter((t) => t.plan_id === planId));
  const savedList = tplsOf(SAVED);
  const assignsOf = (athleteId: string) => assigns.filter((a) => a.athlete_id === athleteId && plans.some((p) => p.id === a.plan_id));
  const progressOf = (athleteId: string, planId: string) => programProgress(tplsOf(planId), links.filter((l) => l.athlete_id === athleteId));
  // suggestion for one athlete: their (first) active program and the next workout in it
  const suggest = (athleteId: string | undefined) => {
    const a = athleteId ? assignsOf(athleteId)[0] : undefined;
    return a ? { plan: a.plan_id, tpl: progressOf(athleteId!, a.plan_id).next?.id ?? '' } : { plan: '', tpl: '' };
  };
  const [athlete, setAthlete] = useState(athletes[0]?.athlete ?? '');
  const [planId, setPlanId] = useState(() => (saved ? SAVED : suggest(athletes[0]?.athlete).plan));
  const [tplId, setTplId] = useState(() => (saved ? saved : suggest(athletes[0]?.athlete).tpl));
  const lead = many ? picked[0] : athlete;   // whose progress marks the workout list
  const leadState = lead && planId ? progressOf(lead, planId).state : null;

  function pickTpl(id: string) {
    setTplId(id);
    const t = templates.find((x) => x.id === id);
    if (t?.est_minutes) setMinutes(t.est_minutes);
  }
  function follow(athleteId: string | undefined) {   // move program + workout along with the chosen athlete
    if (planId === SAVED) return;   // a saved workout was picked on purpose: keep it
    const s = suggest(athleteId);
    setPlanId(s.plan); pickTpl(s.tpl);
  }

  async function plan(form: FormData) {
    const ids = many ? picked : [athlete].filter(Boolean);
    if (!ids.length) return setError(many ? tx('Tick at least one athlete.') : tx('Choose an athlete.'));
    if (format === 'duo' && ids.length !== 2) return setError(tx('A duo training has exactly two athletes.'));
    const when = new Date(`${day}T${form.get('time') || '09:00'}`);
    const talk = format === 'pt' && purpose ? purpose : null;
    const tpl = talk ? undefined : templates.find((t) => t.id === tplId);
    const title = String(form.get('title') ?? '').trim() || (talk ? TALK[talk].title : '') || tpl?.title || formatLabel(format);
    const group = many ? crypto.randomUUID() : null;
    const by = giver || me || await userId();
    setPending(true); setError('');
    const { data: wos, error } = await supabase.from('workouts').insert(ids.map((id) => ({
      athlete_id: id, coach_id: by, ...(by !== me && company ? { company_id: company } : {}), title, kind: talk ? 'other' : (form.get('kind') as Kind) || tpl?.kind || 'strength', format, group_id: group, purpose: talk,
      scheduled_at: when.toISOString(), plan_workout_id: tpl?.id ?? null, source: 'coach', planned_minutes: clampMin(minutes),
      assignment_id: tpl ? assigns.find((a) => a.athlete_id === id && a.plan_id === tpl.plan_id)?.id ?? null : null,
    }))).select('id');
    if (!error && wos?.length && tpl) {
      // copy the program's exercises to every participant; the prescription becomes the target they log against
      const { data: items } = await supabase.from('plan_items').select('*').eq('plan_workout_id', tpl.id).order('position');
      if (items?.length) await supabase.from('workout_exercises').insert(wos.flatMap((wo) => items.map((it) => ({
        workout_id: wo.id, position: it.position, exercise_id: it.exercise_id, exercise_name: it.exercise_name, group_label: it.group_label, notes: it.notes,
        target: Object.fromEntries(Object.entries({ sets: it.sets, reps_min: it.reps_min, reps_max: it.reps_max, load_kg: it.load_kg, load_pct_1rm: it.load_pct_1rm, rpe: it.rpe, rest_s: it.rest_s, duration_s: it.duration_s, distance_m: it.distance_m, pace_s_per_km: it.pace_s_per_km }).filter(([, x]) => x != null)),
      }))));
    }
    setPending(false);
    if (error) return setError(by !== me ? tx('The session could not be planned for this coach. Check that the athlete is a client of your company.') : tx('The session could not be planned. Try again.'));
    if (by !== me) toast(tr('Planned for {n}: it is in their calendar.', { n: team.find((t) => t.id === by)?.name ?? tr('your colleague') }));
    onDone();
  }

  /** "Hyrox in 12 weken · week 3 of 12 · 7/48 done · next: Week 3 · Thu · Kracht B" for each active program. */
  function programStatus(id: string, compact = false) {
    const list = assignsOf(id);
    if (!list.length) return <span className="text-muted">{tx('No program assigned')}</span>;
    return (
      <>
        {list.map((a) => {
          const p = plans.find((x) => x.id === a.plan_id)!, pr = progressOf(id, a.plan_id), wk = programWeek(a.start_date, day, p.duration_weeks);
          const when = wk === 0 ? 'starts ' + new Date(`${a.start_date}T12:00`).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short' })
            : p.duration_weeks && wk > p.duration_weeks ? tr('past the last week') : p.duration_weeks ? tr('week {w} of {n}', { w: wk, n: p.duration_weeks }) : tr('week {w}', { w: wk });
          return (
            <span key={a.id} className="block">
              <span className="font-semibold">{tx(p.title)}</span> · {when} · {pr.done}/{pr.total} {tx('done')}{pr.planned ? `, ${tr('{n} planned', { n: pr.planned })}` : ''}
              {!compact && <span className="block text-muted">{pr.next ? tr('Next: {w}', { w: workoutLabel(pr.next) }) : tx('All workouts are done or planned.')}</span>}
              {compact && pr.next && <span className="text-muted"> {tx('· next:')}{' '}{workoutLabel(pr.next)}</span>}
            </span>
          );
        })}
      </>
    );
  }

  function toggle(id: string) {
    const nx = picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id];
    if (nx[0] !== picked[0]) follow(nx[0]);
    setPicked(nx);
  }
  const mark = (id: string) => { const st = leadState?.get(id); return st === 'done' ? ' · done' : st === 'planned' ? ' · planned' : st === 'skipped' ? ' · skipped' : ''; };
  return (
    <Modal title={tx('Plan a session')} onClose={onClose}>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-md border border-line bg-raised px-4 py-3">
        <p className="text-sm">{tx('A class athletes book themselves: group training, spinning or Swiss Jump.')}</p>
        <button type="button" onClick={onClass} className="btn btn-quiet min-h-10 px-3 text-sm">{tx('Publish a class at this hour')}</button>
      </div>
      {!athletes.length ? (
        <p className="text-muted">{tx('You have no athletes yet.')}{' '}<Link className="underline" href="/app/athletes">{tx('Add one first.')}</Link></p>
      ) : (
        <form action={plan} className="grid gap-4 sm:grid-cols-2">
          <fieldset className="sm:col-span-2">
            <legend className="mb-1.5 text-sm">{tx('Session')}</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {formats.map((f) => (
                <label key={f.v} className="flex min-h-11 cursor-pointer items-center justify-center rounded-md border border-line bg-raised px-2 text-center text-sm font-semibold has-checked:border-ember has-checked:bg-ember-soft has-focus-visible:ring-2 has-focus-visible:ring-ember">
                  <input type="radio" name="format" value={f.v} checked={format === f.v} onChange={() => { setFormat(f.v); setError(''); follow(f.v === 'pt' ? athlete : picked[0]); }} className="sr-only" />{tx(f.l)}
                </label>
              ))}
            </div>
          </fieldset>
          {format === 'pt' && (
            <fieldset className="sm:col-span-2">
              <legend className="mb-1.5 text-sm">{tx('What kind of session')}</legend>
              <div className="flex flex-wrap gap-2">
                {([['', tx('Training')], ['intake', tx('Intake')], ['review', tx('Follow-up review')], ['nutrition', tx('Nutrition talk')]] as const).map(([v, l]) => (
                  <button key={v} type="button" aria-pressed={purpose === v} onClick={() => { setPurpose(v); if (v) setMinutes(v === 'review' ? 30 : 60); }}
                    className="btn btn-quiet min-h-10 px-3 text-sm aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface">{tx(l)}</button>
                ))}
              </div>
              {purpose && <p className="mt-1.5 text-sm text-muted">{tx(TALK[purpose].coach)} {tx('Open the session to fill in the form.')}</p>}
            </fieldset>
          )}
          {(format === 'group' || format === 'spinning' || format === 'swissjump' || format === 'boxing') && (
            <p className="text-sm text-muted sm:col-span-2">{tx('Want athletes to sign up themselves?')}{' '}<button type="button" onClick={onClass} className="underline underline-offset-4">{tx('Publish a class')}</button> {tx('instead.')}</p>
          )}
          {many ? (
            <fieldset className="sm:col-span-2">
              <legend className="mb-1.5 text-sm">{format === 'duo' ? tx('The two athletes') : tx('Participants')} <span className="text-muted">({picked.length} {tx('ticked)')}</span></legend>
              <div className="grid max-h-64 gap-1 overflow-y-auto rounded-md border border-line p-2">
                {athletes.map((a) => (
                  <label key={a.athlete} className="flex min-h-10 cursor-pointer items-start gap-2.5 rounded px-2 py-1.5 hover:bg-raised">
                    <input type="checkbox" checked={picked.includes(a.athlete)} onChange={() => toggle(a.athlete)} className="mt-1 size-4 accent-[var(--ember)]" />
                    <span>{a.name}<span className="block text-xs">{programStatus(a.athlete, true)}</span></span>
                  </label>
                ))}
              </div>
            </fieldset>
          ) : (
            <div className="sm:col-span-2">
              <label><span className="mb-1.5 block text-sm">{tx('Athlete')}</span>
                <select value={athlete} onChange={(e) => { setAthlete(e.target.value); follow(e.target.value); }} className="field">
                  {athletes.map((a) => <option key={a.athlete} value={a.athlete}>{a.name}</option>)}
                </select>
              </label>
              {athlete && <p className="mt-2 rounded-md border border-line bg-raised px-3 py-2 text-sm" aria-live="polite">{programStatus(athlete)}</p>}
            </div>
          )}
          <div className="sm:col-span-2"><DateField value={day} onChange={setDay} required /></div>
          <label><span className="mb-1.5 block text-sm">{tx('Time')}</span><input name="time" type="time" required defaultValue={time} step={60} className="field" /></label>
          <Duration value={minutes} onChange={setMinutes} />
          {team.length > 1 && (
            <label><span className="mb-1.5 block text-sm">{tx('Given by')}</span>
              <select value={giver} onChange={(e) => setGiver(e.target.value)} className="field">
                {team.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </label>
          )}
          {!(format === 'pt' && purpose) && <>
          <label className="sm:col-span-2"><span className="mb-1.5 block text-sm">{tx('Program')}</span>
            <select value={planId} onChange={(e) => { setPlanId(e.target.value); const nx = lead && e.target.value ? progressOf(lead, e.target.value).next : null; pickTpl(nx?.id ?? tplsOf(e.target.value)[0]?.id ?? ''); }} className="field">
              <option value="">{tx('No program: empty session')}</option>
              {savedList.length > 0 && <option value={SAVED}>{tx('Saved workouts (')}{savedList.length})</option>}
              {plans.map((p) => <option key={p.id} value={p.id}>{tx(p.title)}{lead && assignsOf(lead).some((a) => a.plan_id === p.id) ? tx(' (assigned)') : ''}</option>)}
            </select>
          </label>
          {planId && (
            <label className="sm:col-span-2"><span className="mb-1.5 block text-sm">{planId === SAVED ? tx('Saved workout') : tx('Workout')}</span>
              <select value={tplId} onChange={(e) => pickTpl(e.target.value)} className="field">
                {tplsOf(planId).map((t) => <option key={t.id} value={t.id}>{t.plan_id ? workoutLabel(t) : `${tx(t.title)}${t.est_minutes ? ` · ${t.est_minutes} min` : ''}${t.owner_id && t.owner_id !== me ? tx(' · from a colleague') : ''}`}{t.plan_id ? mark(t.id) : ''}</option>)}
              </select>
            </label>
          )}
          <label><span className="mb-1.5 block text-sm">{tx('Title')}</span><input name="title" maxLength={140} placeholder={templates.find((t) => t.id === tplId)?.title ?? formatLabel(format)} className="field" /></label>
          <label><span className="mb-1.5 block text-sm">{tx('Focus')}</span>
            <select name="kind" className="field"><option value="">{tx('From program')}</option>{kinds.map((k) => <option key={k.v} value={k.v}>{tx(k.l)}</option>)}</select>
          </label>
          </>}
          {error && <p role="alert" className="text-sm text-danger sm:col-span-2">{error}</p>}
          <SubmitButton className="btn btn-primary sm:col-span-2" busy={pending}>{pending ? tx('Planning…') : tx('Plan session')}</SubmitButton>
        </form>
      )}
    </Modal>
  );
}


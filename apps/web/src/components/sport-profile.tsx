'use client';
import { useT } from '@/lib/i18n';
import { useEffect, useState } from 'react';
import { DAYS, EQUIPMENT, LEVELS, SPORTS, type SportProfile } from '@/lib/sport';
import { isoDay } from '@/lib/data';
import { supabase } from '@/lib/supabase';
import { SubmitButton } from '@/components/submit-button';

/** Edit an athlete's sport profile: sport, level, goal, training days, session length, equipment, limitations. */
/** part: only one group of questions, for the intake that goes step by step (every part saves the whole profile). */
/** coach: the coach fills it in at the intake, together with the client (also when the client has an account). */
export function SportProfileForm({ athleteId, initial, onSaved, part, onBack, coach = false }: { coach?: boolean; athleteId: string; initial: SportProfile; part?: 1 | 2 | 3; onBack?: () => void; onSaved?: (p: SportProfile) => void }) {
  const tx = useT();
  const [p, setP] = useState<SportProfile>(() => ({ ...initial, sports: initial.sports?.length ? initial.sports : initial.sport ? [initial.sport] : [] }));
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [pending, setPending] = useState(false);
  // body weight is a measurement with a date, so it is kept with the other measurements
  const [kg, setKg] = useState('');
  const [was, setWas] = useState('');
  const [cm, setCm] = useState('');
  const [cmWas, setCmWas] = useState('');
  useEffect(() => {
    let live = true;
    supabase.from('body_metrics').select('weight_kg').eq('athlete_id', athleteId).not('weight_kg', 'is', null).order('measured_on', { ascending: false }).limit(1).maybeSingle()
      .then(({ data }) => { if (live && data?.weight_kg != null) { const v = String(Number(data.weight_kg)).replace('.', ','); setWas(v); setKg((x) => x || v); } });
    supabase.from('athletes').select('height_cm').eq('id', athleteId).maybeSingle()
      .then(({ data }) => { if (live && data?.height_cm != null) { const v = String(Number(data.height_cm)).replace('.', ','); setCmWas(v); setCm((x) => x || v); } });
    return () => { live = false; };
  }, [athleteId]);
  const set = (x: Partial<SportProfile>) => { setP((o) => ({ ...o, ...x })); setMsg(null); };
  const flip = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  async function save() {
    if (p.session_minutes != null && (p.session_minutes < 10 || p.session_minutes > 300)) return setMsg({ ok: false, t: tx('A session lasts between 10 and 300 minutes.') });
    const weight = kg.trim() && kg.trim() !== was ? Number(kg.trim().replace(',', '.')) : null;
    if (weight != null && !(weight >= 25 && weight <= 300)) return setMsg({ ok: false, t: tx('Fill in the body weight in kilograms, for example 68.') });
    const tall = cm.trim() && cm.trim() !== cmWas ? Number(cm.trim().replace(',', '.')) : null;
    if (tall != null && !(tall >= 100 && tall <= 230)) return setMsg({ ok: false, t: tx('Fill in the height in centimetres, for example 175.') });
    setPending(true);
    // only the sport-profile columns, whatever else the caller's object carries
    const row: SportProfile = {
      sport: p.sports[0] ?? '', sports: p.sports, level: p.level, goal: p.goal.trim().slice(0, 300), training_days: [...p.training_days].sort(),
      session_minutes: p.session_minutes, equipment: p.equipment, limitations: p.limitations.trim().slice(0, 500), ...(p.sex ? { sex: p.sex } : {}),
    };
    const ok = coach ? !(await supabase.rpc('save_client_profile', { p_athlete: athleteId, p: { ...row, ...(tall != null ? { height_cm: tall } : {}) } })).error
      : !!(await supabase.from('athletes').update({ ...row, ...(tall != null ? { height_cm: tall } : {}) }).eq('id', athleteId).select('id')).data?.length;
    const kept = !ok || weight == null || !(await supabase.from('body_metrics').insert({ athlete_id: athleteId, measured_on: isoDay(new Date()), weight_kg: weight })).error;
    if (ok && tall != null) setCmWas(cm.trim());
    if (ok && kept && weight != null) setWas(kg.trim());
    setPending(false);
    if (!kept) return setMsg({ ok: false, t: tx('The body weight could not be saved. Try again.') });
    if (!ok) return setMsg({ ok: false, t: tx('The sport profile could not be saved. Try again.') });
    setMsg({ ok: true, t: tx('Sport profile saved') });
    onSaved?.(row);
  }

  const only = (n: number) => (part && part !== n ? 'hidden' : '');
  const chip = (on: boolean) => `flex min-h-10 cursor-pointer items-center rounded-md border px-3 text-sm font-semibold ${on ? 'border-ember bg-ember-soft' : 'border-line bg-raised hover:border-ink'}`;
  return (
    <form action={save} className="grid max-w-[720px] gap-6">
      <fieldset className={only(1)}>
        <legend className="mb-2 text-sm font-semibold">{tx('Your sports')}{' '}<span className="font-normal text-muted">{tx('· choose all that apply; the first one is your main sport')}</span></legend>
        <div className="flex flex-wrap gap-2">
          {SPORTS.map(([v, l]) => {
            const i = p.sports.indexOf(v);
            return (
              <label key={v} className={chip(i >= 0)}>
                <input type="checkbox" checked={i >= 0} onChange={() => set({ sports: flip(p.sports, v) })} className="sr-only" />{tx(l)}
                {i === 0 && p.sports.length > 1 && <span className="ml-1.5 text-xs font-normal text-muted">{tx('main')}</span>}
              </label>
            );
          })}
        </div>
      </fieldset>
      <fieldset className={only(1)}>
        <legend className="mb-2 text-sm font-semibold">{tx('Experience')}</legend>
        <div className="flex flex-wrap gap-2">
          {LEVELS.map(([v, l]) => (
            <label key={v} className={chip(p.level === v)}>
              <input type="radio" name="level" checked={p.level === v} onChange={() => set({ level: v })} className="sr-only" />{tx(l)}
            </label>
          ))}
        </div>
      </fieldset>
      <div className={`flex flex-wrap items-start gap-x-8 gap-y-5 ${only(1)}`}>
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">{tx('Sex')}</legend>
          <div className="flex flex-wrap gap-2">
            {([['female', 'Female'], ['male', 'Male'], ['other', 'Other']] as const).map(([v, l]) => (
              <label key={v} className={chip(p.sex === v)}><input type="radio" name="sex" checked={p.sex === v} onChange={() => set({ sex: v })} className="sr-only" />{tx(l)}</label>
            ))}
          </div>
        </fieldset>
        <div className="grid w-full max-w-[320px] grid-cols-2 gap-3">
        <label className="block">
          <span className="mb-2 block text-sm font-semibold">{tx('Height (cm)')}</span>
          <input inputMode="decimal" value={cm} onChange={(e) => { setCm(e.target.value); setMsg(null); }} placeholder="175" className="field" />
        </label>
        <label className="block">
          <span className="mb-2 block text-sm font-semibold">{tx('Weight (kg)')}</span>
          <input inputMode="decimal" value={kg} onChange={(e) => { setKg(e.target.value); setMsg(null); }} placeholder="68" className="field" />
        </label>
        </div>
        <p className="w-full max-w-[60ch] text-xs text-muted">{tx('Optional. Your weight gives a first load for every strength exercise. Together with your height the app also works out how much energy you need, under Nutrition.')}</p>
      </div>
      <label className={`block ${only(2)}`}>
        <span className="mb-1.5 block text-sm font-semibold">{tx('Main goal')}</span>
        <input value={p.goal} onChange={(e) => set({ goal: e.target.value })} maxLength={300} placeholder={tx('e.g. run a half marathon under 1:45, or 10 kg heavier squat')} className="field" />
      </label>
      <fieldset className={only(3)}>
        <legend className="mb-2 text-sm font-semibold">{tx('Days you can train')}</legend>
        <div className="flex flex-wrap gap-2">
          {DAYS.map((d, i) => (
            <label key={d} className={`${chip(p.training_days.includes(i + 1))} w-14 justify-center`}>
              <input type="checkbox" checked={p.training_days.includes(i + 1)} onChange={() => set({ training_days: flip(p.training_days, i + 1) })} className="sr-only" />{tx(d)}
            </label>
          ))}
        </div>
      </fieldset>
      <label className={`block max-w-[220px] ${only(3)}`}>
        <span className="mb-1.5 block text-sm font-semibold">{tx('Time per session (minutes)')}</span>
        <input type="number" inputMode="numeric" min={10} max={300} step={1} value={p.session_minutes ?? ''}
          onChange={(e) => set({ session_minutes: e.target.value ? Number(e.target.value) : null })} placeholder="60" className="field" />
      </label>
      <fieldset className={only(3)}>
        <legend className="mb-2 text-sm font-semibold">{tx('Equipment you have')}</legend>
        <div className="flex flex-wrap gap-2">
          {EQUIPMENT.map(([v, l]) => (
            <label key={v} className={chip(p.equipment.includes(v))}>
              <input type="checkbox" checked={p.equipment.includes(v)} onChange={() => set({ equipment: flip(p.equipment, v) })} className="sr-only" />{tx(l)}
            </label>
          ))}
        </div>
      </fieldset>
      <label className={`block ${only(2)}`}>
        <span className="mb-1.5 block text-sm font-semibold">{tx('Injuries or limitations')}</span>
        <textarea value={p.limitations} onChange={(e) => set({ limitations: e.target.value })} maxLength={500} rows={2}
          placeholder={tx('Anything to take into account, e.g. a sore knee when squatting deep')} className="field min-h-20 py-2.5" />
      </label>
      <div className="flex items-center gap-4">
        {onBack && <button type="button" onClick={onBack} className="btn btn-quiet min-h-12">{tx('Back')}</button>}
        <SubmitButton className={`btn btn-primary ${part ? 'min-h-12 flex-1' : ''}`} busy={pending}>{pending ? tx('Saving…') : part ? tx('Next') : tx('Save sport profile')}</SubmitButton>
        {msg && !(part && msg.ok) && <p role={msg.ok ? 'status' : 'alert'} className={`text-sm ${msg.ok ? 'text-muted' : 'text-danger'}`}>{tx(msg.t)}</p>}
      </div>
    </form>
  );
}

'use client';
import { BRAND_COLOURS } from '@trainbord/core/brand';
import { askBella } from '@/components/bella';
import { BellaFigure } from '@/components/bella-figure';
import { myColour, setMyColour, useBrand } from '@/lib/brand';
import { removeMyPhotos } from '@/components/progress-photos';
import { removeMyVoices } from '@/components/voice';
import { TextMorph } from '@/components/motion';
import { exText } from '@/lib/i18n/exercises';
import { t as tr, dateLocale, useT } from '@/lib/i18n';
import { MyCompanies } from '@/components/my-companies';
import { CompanySwitcher } from '@/components/company-switcher';
import { useCompanies } from '@/lib/company';
import { type ThemeChoice, readTheme, setTheme } from '@/lib/theme';
import { ParentLink } from '@/components/guardian';
import { type GuardianStatus, guardianStatus } from '@/lib/guardian';
import { MATERIAL_GROUPS, MATERIALS, type Material, WEIGHTS, defaultCount, storedCount } from '@trainbord/core/materials';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { HealthConnect } from '@/components/health-connect';
import { PasswordInput } from '@/components/password-input';
import { Reminders } from '@/components/reminders';
import { SportProfileForm } from '@/components/sport-profile';
import { Places } from '@/components/places';
import { myAthleteId } from '@/lib/nutrition';
import { downloadMyData } from '@/lib/privacy';
import { useRole } from '@/lib/role';
import { SPORT_COLUMNS, type SportProfile } from '@/lib/sport';
import { supabase, userId } from '@/lib/supabase';
import { SubmitButton } from '@/components/submit-button';
import { LanguagePicker } from '@/components/language-picker';
import { friendly } from '@/lib/errors';
import { useHash } from '@/lib/hash';

type Profile = { first_name: string; last_name: string; phone: string; email: string };
type Business = { business: string; city: string; vat: string; onboarded_at: string | null };

export default function SettingsPage() {
  const tx = useT();
  const coach = useRole() === 'coach', brand = useBrand();
  return (
    <>
      <title>{tx('Settings · Trainbord')}</title>
      <h1 className="text-[clamp(40px,5vw,56px)]">{tx('Settings')}</h1>
      <div className="mt-6 max-w-3xl space-y-8">
        <Group label={tx('The app')}>
          <Section id="language" title={tx('Language')} intro={tx('The language of the app on this device and in your account.')}>
            <LanguagePicker />
          </Section>
          <AppearanceSection />
          {!coach && (
            <Section id="reminders" title={tx('Reminders')} intro={tx("A notification for your weekly check-in and on days you have a session planned.")}>
              <Reminders />
            </Section>
          )}
          {brand?.bella === false && <button type="button" data-bella onClick={askBella} className={ROW}><span className="text-lg font-semibold">{tx('Help and questions')}</span><span aria-hidden="true" className="text-xl text-muted">›</span></button>}
          <Link href="/app/questions" className={ROW}><span className="text-lg font-semibold">{tx('Questions and answers')}</span><span aria-hidden="true" className="text-xl text-muted">›</span></Link>
          <Link href={coach ? '/app/start?for=coach' : '/app/start'} className={ROW}><span className="text-lg font-semibold">{tx('How Trainbord works')}</span><span aria-hidden="true" className="text-xl text-muted">›</span></Link>
          <a href="mailto:trainbord.gym@gmail.com?subject=Trainbord" className={ROW}><span className="text-lg font-semibold">{tx('Something wrong or a question? Mail us')}</span><span aria-hidden="true" className="text-xl text-muted">›</span></a>
        </Group>
        <Group label={tx('You and your training')}>
          <ProfileSection coach={coach} />
          {!coach && <SportSection />}
          <PlacesSection />
          {!coach && (
            <Section id="health" title={tx('Watch & health')} intro={tx("Your watch and phone data, straight into Trainbord.")}>
              <HealthConnect />
            </Section>
          )}
          {coach && <MaterialSection />}
          <WorkSection />
          {!coach && (
            <Section id="gyms" title={tx('Gyms & coaches')} intro={tx("One account for every gym or coach you train with.")}>
              <MyCompanies />
            </Section>
          )}
          <ParentSection />
        </Group>
        <Group label={tx('Account and privacy')}>
          <AccountSection />
          <DataSection coach={coach} />
        </Group>
      </div>
    </>
  );
}

/** Light, dark or the device's setting; kept on this device and applied before the page shows (no flash). */
function AppearanceSection() {
  const tx = useT();
  // the app pages render only in the browser (after sign-in), so reading the choice here is safe
  const brand = useBrand(), [mine, setMine] = useState<string | null>(() => (typeof window === 'undefined' ? null : myColour()));
  const [t, setT] = useState<ThemeChoice>(() => (typeof window === 'undefined' ? 'light' : readTheme()));
  return (
    <Section id="appearance" title={tx('Appearance')} intro={tx("How Trainbord looks on this device.")}>
      <div role="radiogroup" aria-label={tx('Theme')} className="grid max-w-md grid-cols-3 gap-2">
        {([['light', tx('Light')], ['dark', tx('Dark')], ['system', tx('Same as device')]] as const).map(([v, l]) => (
          <label key={v} className="flex min-h-12 cursor-pointer items-center justify-center rounded-md border border-line bg-surface px-2 text-center text-sm font-semibold has-checked:border-ink has-checked:bg-raised has-focus-visible:ring-2 has-focus-visible:ring-ink">
            <input type="radio" name="theme" value={v} checked={t === v} onChange={() => { setT(v); setTheme(v); }} className="sr-only" />{tx(l)}
          </label>
        ))}
      </div>
      {brand?.accent ? <p className="mt-5 text-sm text-muted">{tx('The colour of the app is that of {c}.', { c: brand.name })}</p> : <>
        <p className="mt-6 font-semibold">{tx('Colour of the app and Bella')}</p>
        <div className="mt-2 flex flex-wrap items-center gap-2" role="group" aria-label={tx('Colour of the app and Bella')}>
          {BRAND_COLOURS.map((c, i) => <button key={c.hex} type="button" aria-pressed={i ? mine === c.hex : !mine} aria-label={tx(c.name)} title={tx(c.name)} onClick={() => { const v = i ? c.hex : null; setMine(v); setMyColour(v); }}
            className="size-10 rounded-full border-4 border-surface outline outline-1 outline-line aria-pressed:outline-2 aria-pressed:outline-ink" style={{ background: c.hex }} />)}
          </div></>}
      <Link href="/app/bella" className="mt-6 flex items-center gap-4 rounded-lg border border-line p-3 hover:border-muted"><BellaFigure mood="hello" size={72} /><span className="flex-1"><span className="block text-lg font-semibold">{tx('Make your Bella')}</span><span className="block text-sm text-muted">{tx('Her colours and what she wears')}</span></span><span aria-hidden="true" className="text-xl text-muted">›</span></Link>
    </Section>
  );
}

/** Under 18: who agreed, and a link to ask a parent. */
function ParentSection() {
  const tx = useT();
  const [g, setG] = useState<GuardianStatus | null>(null);
  const [v, setV] = useState(0);
  useEffect(() => { let live = true; guardianStatus().then((x) => { if (live) setG(x); }); return () => { live = false; }; }, [v]);
  if (!g?.minor) return null;
  const c = g.consent;
  return (
    <Section id="parent" title={tx('Your parent\'s agreement')} intro={tx("Under 18, a parent or guardian has to agree before Trainbord keeps your health data.")}>
      {c ? (
        <p className="mb-4">{tx(c.health ? '{n} ({r}) agreed on {d}, with health data.' : '{n} ({r}) agreed on {d}, without health data.', { n: c.guardian_name, r: tx(c.relation === 'parent' ? 'parent' : 'guardian'), d: new Date(c.granted_at).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'long', year: 'numeric' }) })}</p>
      ) : <p className="mb-4">{tx('No parent has agreed yet. Until then, sleep, recovery and other health data are not kept.')}</p>}
      {(!c || !c.health) && <ParentLink status={g} onCheck={() => setV((x) => x + 1)} />}
    </Section>
  );
}

/** For coaches: where they work and how they see the app (on a phone this is the only place to switch). */
function WorkSection() {
  const tx = useT();
  const { list, platformAdmin } = useCompanies();
  if (!list?.some((c) => c.is_coach)) return null;
  return (
    <Section id="work" title={tx('Where you work')} intro={tx("Pick the company you work in now, or switch to your own training.")}>
      <div className="max-w-sm"><CompanySwitcher /></div>
      <p className="mt-4 flex flex-wrap gap-x-5 text-sm">
        <Link href="/app/team" className="font-semibold underline underline-offset-4">{tx('Team and clients')}</Link>
        {platformAdmin && <Link href="/app/admin" className="font-semibold underline underline-offset-4">{tx('Platform')}</Link>}
      </p>
    </Section>
  );
}

const ROW = 'flex min-h-14 w-full items-center justify-between gap-4 px-5 py-3 text-left hover:bg-raised';

/** A few settings that belong together, as one list. */
function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <section aria-label={label}>
      <h2 className="mb-2 text-[22px]">{label}</h2>
      <div className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface">{children}</div>
    </section>
  );
}

/** One setting: a line that opens. A link to it ("/app/settings#reminders") opens it too. */
function Section({ id, title, intro, children }: { id: string; title: string; intro?: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  useHash([id], () => { setOpen(true); setTimeout(() => document.getElementById(id)?.scrollIntoView(), 80); });
  return (
    <div id={id} className="scroll-mt-20">
      <h3 className="font-sans"><button type="button" aria-expanded={open} aria-controls={`p-${id}`} onClick={() => setOpen(!open)} className={ROW}>
        <span className="text-lg font-semibold">{tr(title)}</span>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 text-muted transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
      </button></h3>
      {/* closed it keeps what was typed */}
      <div id={`p-${id}`} hidden={!open} className="px-5 pb-6">
        {intro && <p className="mb-4 max-w-[70ch] text-sm text-muted">{intro}</p>}
        {children}
      </div>
    </div>
  );
}

function Field({ label, ...input }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold">{tr(label)}</span>
      {input.type === 'password' ? <PasswordInput {...input} /> : <input className="field" {...input} />}
    </label>
  );
}

function ProfileSection({ coach }: { coach: boolean }) {
  const tx = useT();
  const [p, setP] = useState<Profile | null>(null);
  const [b, setB] = useState<Business | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);

  useEffect(() => {
    let live = true;
    (async () => {
      const me = await userId();
      const [prof, ath, biz, sess] = await Promise.all([
        supabase.from('profiles').select('first_name, last_name').eq('id', me).single(),
        supabase.from('athletes').select('phone').eq('user_id', me).maybeSingle(),
        coach ? supabase.from('trainer_profiles').select('business, city, vat, onboarded_at').eq('trainer_id', me).maybeSingle() : Promise.resolve({ data: null }),
        supabase.auth.getSession(),
      ]);
      if (!live) return;
      setP({ first_name: prof.data?.first_name ?? '', last_name: prof.data?.last_name ?? '', phone: ath.data?.phone ?? '', email: sess.data.session?.user.email ?? '' });
      setB(biz.data ?? { business: '', city: '', vat: '', onboarded_at: null });
    })();
    return () => { live = false; };
  }, [coach]);

  async function save(f: FormData) {
    const v = (k: string) => String(f.get(k) ?? '').trim();
    const first = v('first_name'), last = v('last_name'), vat = v('vat').toUpperCase().replace(/\s+/g, '');
    if (!first) return setMsg({ ok: false, t: tx('Enter your first name.') });
    if (vat && !/^(BE)?0?[01]\d{3}\.?\d{3}\.?\d{3}$/.test(vat)) return setMsg({ ok: false, t: tx('The company number is not valid. Use the form BE0123.456.789, or leave it empty.') });
    const me = await userId();
    const results = await Promise.all([
      supabase.from('profiles').update({ first_name: first, last_name: last }).eq('id', me),
      supabase.from('athletes').update({ first_name: first, last_name: last, phone: v('phone') }).eq('user_id', me),
      coach ? supabase.from('trainer_profiles').upsert({
        trainer_id: me, first_name: first, last_name: last, phone: v('phone'), business: v('business'), city: v('city'), vat,
        onboarded_at: b?.onboarded_at ?? new Date().toISOString(),
      }, { onConflict: 'trainer_id' }) : Promise.resolve({ error: null }),
    ]);
    setMsg(results.some((r) => r.error) ? { ok: false, t: tx('Not everything was saved. Try again.') } : { ok: true, t: tx('Profile saved') });
  }

  return (
    <Section id="profile" title={tx('Profile')} intro={coach ? tx('Your name and contact details. Athletes see your name in their app.') : tx('Your name and phone number. Your coach sees these.')}>
      {!p ? <p className="text-muted">{tx('Loading…')}</p> : (
        <form action={save} className="grid max-w-[640px] gap-4 sm:grid-cols-2">
          <Field label={tx("First name")} name="first_name" defaultValue={p.first_name} autoComplete="given-name" maxLength={60} required />
          <Field label={tx("Last name")} name="last_name" defaultValue={p.last_name} autoComplete="family-name" maxLength={60} />
          <Field label={tx("Phone")} name="phone" type="tel" defaultValue={p.phone} autoComplete="tel" maxLength={30} />
          <Field label={tx("E-mail address")} value={p.email} readOnly disabled />
          {coach && b && (
            <>
              <Field label={tx("Business name")} name="business" defaultValue={b.business} autoComplete="organization" maxLength={100} />
              <Field label={tx("City")} name="city" defaultValue={b.city} autoComplete="address-level2" maxLength={60} />
              <Field label={tx("Company number")} name="vat" defaultValue={b.vat} placeholder={tx('BE0123.456.789')} maxLength={20} />
            </>
          )}
          <div className="flex items-center gap-4 sm:col-span-2">
            <SubmitButton className="btn btn-primary">{tx('Save profile')}</SubmitButton>
            {msg && <p role={msg.ok ? 'status' : 'alert'} className={`text-sm ${msg.ok ? 'text-muted' : 'text-danger'}`}>{tx(msg.t)}</p>}
          </div>
        </form>
      )}
    </Section>
  );
}

function MaterialSection() {
  const tx = useT();
  const [mats, setMats] = useState<Record<string, number> | null>(null);
  const [weights, setWeights] = useState<Record<string, string>>({});
  const [base, setBase] = useState<{ first_name: string; last_name: string; onboarded_at: string | null } | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    let live = true;
    (async () => {
      const me = await userId();
      const [tp, prof] = await Promise.all([
        supabase.from('trainer_profiles').select('mats, weights, first_name, last_name, onboarded_at').eq('trainer_id', me).maybeSingle(),
        supabase.from('profiles').select('first_name, last_name').eq('id', me).single(),
      ]);
      if (!live) return;
      setMats((tp.data?.mats as Record<string, number> | null) ?? {});
      setWeights((tp.data?.weights as Record<string, string> | null) ?? {});
      setBase({ first_name: tp.data?.first_name || prof.data?.first_name || '', last_name: tp.data?.last_name || prof.data?.last_name || '', onboarded_at: tp.data?.onboarded_at ?? null });
    })();
    return () => { live = false; };
  }, []);

  const toggle = (m: Material) => setMats((x) => {
    const n = { ...x };
    if (n[m.k]) delete n[m.k]; else n[m.k] = storedCount(m, defaultCount(m));
    return n;
  });
  const count = (m: Material, v: number) => setMats((x) => ({ ...x, [m.k]: storedCount(m, v) }));

  async function save() {
    if (!mats || !base) return;
    setPending(true); setMsg(null);
    // only keep weights for ticked items (plates are also needed for bars)
    const w = Object.fromEntries(Object.entries(weights).filter(([k, v]) => v.trim() && (mats[k] || (k === 'plates' && mats.plates))).map(([k, v]) => [k, v.trim().slice(0, 300)]));
    const { error } = await supabase.from('trainer_profiles').upsert({
      trainer_id: await userId(), mats, weights: w, first_name: base.first_name, last_name: base.last_name,
      onboarded_at: base.onboarded_at ?? new Date().toISOString(),
    }, { onConflict: 'trainer_id' });
    setPending(false);
    setMsg(error ? { ok: false, t: tx('The material could not be saved. Try again.') } : { ok: true, t: tx('Material saved. The generator uses it from the next training you make.') });
  }

  const n = mats ? Object.keys(mats).length : 0;
  return (
    <Section id="material" title={tx('Material')} intro={tx("What you have and how many. Personal, duo and group training start from this list; per training you can still change it.")}>
      {!mats ? <p className="text-muted">{tx('Loading…')}</p> : (
        <>
          <div className="space-y-6">
            {MATERIAL_GROUPS.map((g) => (
              <fieldset key={g.k}>
                <legend className="text-sm font-semibold text-muted">{exText(g.n)}</legend>
                <ul className="mt-2 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                  {MATERIALS.filter((m) => m.g === g.k).map((m) => {
                    const on = !!mats[m.k], wc = WEIGHTS[m.k];
                    return (
                      <li key={m.k} className={`rounded-md border px-3 py-2 ${on ? 'border-ember bg-ember-soft/40' : 'border-line bg-raised'}`}>
                        <div className="flex min-h-9 items-center gap-3">
                          <label className="flex flex-1 cursor-pointer items-center gap-2.5">
                            <input type="checkbox" checked={on} onChange={() => toggle(m)} className="size-4 accent-[var(--ember)]" />
                            <span className="leading-tight">{exText(m.n)}</span>
                          </label>
                          {on && !m.loc && (
                            <input type="number" min={1} max={99} value={mats[m.k]} onChange={(e) => count(m, Number(e.target.value))}
                              aria-label={tx('How many {m}', { m: exText(m.n) })} className="field min-h-9 w-16 px-2 text-center" />
                          )}
                        </div>
                        {on && wc && (
                          <label className="mt-2 block">
                            <span className="mb-1 block text-xs text-muted">{tx(wc.l)}</span>
                            <input value={weights[m.k] ?? ''} placeholder={tx(wc.d)} maxLength={300}
                              onChange={(e) => setWeights((x) => ({ ...x, [m.k]: e.target.value }))} className="field min-h-9 text-sm" />
                          </label>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </fieldset>
            ))}
          </div>
          <div className="sticky bottom-0 -mx-5 -mb-5 mt-6 flex flex-wrap items-center gap-4 border-t border-line bg-surface px-5 py-4">
            <button onClick={save} disabled={pending} className="btn btn-primary"><TextMorph>{pending ? tx('Saving…') : tx('Save material')}</TextMorph></button>
            <p className="text-sm text-muted">{n ? tx('{a} kinds of material ticked.', { a: n }) : tx('Nothing ticked: trainings use no material.')}</p>
            {msg && <p role={msg.ok ? 'status' : 'alert'} className={`text-sm ${msg.ok ? 'text-muted' : 'text-danger'}`}>{tx(msg.t)}</p>}
          </div>
        </>
      )}
    </Section>
  );
}

function AccountSection() {
  const tx = useT();
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  async function password(f: FormData) {
    const pw = String(f.get('password') ?? '');
    if (pw.length < 10) return setMsg({ ok: false, t: tx('Use a password of at least 10 characters.') });
    const { error } = await supabase.auth.updateUser({ password: pw });
    setMsg(error ? { ok: false, t: error.code === 'weak_password' ? tx('This password is too easy to guess. Choose another.') : error.code === 'same_password' ? tx('That is already your password.') : tx('The password could not be changed. Sign in again and retry.') } : { ok: true, t: tx('Password changed') });
  }
  return (
    <Section id="account" title={tx('Account')}>
      <form action={password} className="flex max-w-[640px] flex-wrap items-end gap-3">
        <div className="min-w-[240px] flex-1"><Field label={tx("New password")} name="password" type="password" autoComplete="new-password" minLength={10} required /></div>
        <SubmitButton className="btn btn-quiet">{tx('Change password')}</SubmitButton>
      </form>
      {msg && <p role={msg.ok ? 'status' : 'alert'} className={`mt-3 text-sm ${msg.ok ? 'text-muted' : 'text-danger'}`}>{tx(msg.t)}</p>}
      <div className="mt-6 border-t border-line pt-5">
        <button onClick={() => supabase.auth.signOut()} className="btn btn-quiet">{tx('Sign out')}</button>
      </div>
    </Section>
  );
}

function PlacesSection() {
  const tx = useT(), [id, setId] = useState<string | null>(null);
  useEffect(() => { let live = true; myAthleteId().then((x) => { if (live) setId(x); }).catch(() => { /* shows Loading */ }); return () => { live = false; }; }, []);
  return (
    <Section id="places" title={tx('Places to train')} intro={tx('Save per place what material is there. In a workout, exercises that are not possible there are marked, with others to choose from.')}>
      {id ? <Places athleteId={id} /> : <p className="text-muted">{tx('Loading…')}</p>}
    </Section>
  );
}

function SportSection() {
  const tx = useT();
  const [d, setD] = useState<{ id: string; p: SportProfile } | null>(null);
  useEffect(() => {
    let live = true;
    (async () => {
      const { data } = await supabase.from('athletes').select(`id, ${SPORT_COLUMNS}`).eq('user_id', await userId()).single();
      if (live && data) { const { id, ...p } = data as unknown as SportProfile & { id: string }; setD({ id, p }); }
    })();
    return () => { live = false; };
  }, []);
  return (
    <Section id="sport" title={tx('Sport profile')} intro={tx("What you train for and what fits your week. Your coach uses this to plan your training.")}>
      {!d ? <p className="text-muted">{tx('Loading…')}</p> : <SportProfileForm athleteId={d.id} initial={d.p} />}
      <p className="mt-5 text-sm"><Link href="/app/intake" className="underline underline-offset-4">{tx('Look at or change my intake answers')}</Link></p>
    </Section>
  );
}

/** Your data: download everything (right of access) and delete the account with all of it (right to erasure). */
function DataSection({ coach }: { coach: boolean }) {
  const tx = useT();
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');
  const [confirm, setConfirm] = useState('');

  async function download() {
    setBusy('download'); setMsg('');
    try { await downloadMyData(); } catch (e) { setMsg(friendly(e)); }
    setBusy('');
  }
  async function remove() {
    setBusy('delete'); setMsg('');
    // the files first: once the account is gone, nobody may remove them any more
    await Promise.all([removeMyPhotos(), removeMyVoices()]).catch(() => { /* the account goes either way */ });
    const { error } = await supabase.rpc('delete_my_account');
    if (error) { setBusy(''); return setMsg(/only (platform )?admin/.test(error.message) ? error.message : tx('Your account could not be deleted. Try again, or mail us.')); }
    await supabase.auth.signOut();
  }

  return (
    <Section id="data" title={tx('Your data')} intro={tx("What Trainbord keeps about you, and how to take it with you or remove it. See the privacy statement for the details.")}>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-lg border border-line bg-surface p-5">
          <p className="font-semibold">{tx('Download all your data')}</p>
          <p className="mt-1 text-sm text-muted">{tx('One file (JSON) with your account, profile, sessions, check-ins, recovery, nutrition, messages and bookings')}{coach ? tx(', and the programs, classes and sessions you made') : ''}.</p>
          <button onClick={download} disabled={!!busy} className="btn btn-quiet mt-4">{busy === 'download' ? tx('Collecting…') : tx('Download my data')}</button>
        </div>
        <div className="rounded-lg border border-danger/40 bg-surface p-5">
          <p className="font-semibold">{tx('Delete my account')}</p>
          <p className="mt-1 text-sm text-muted">{tx('Your account and everything in it are removed for good, at once. This also withdraws your consent for your health data.')}{coach ? tx(' Your athletes keep their own accounts, but lose your programs and sessions.') : ''} {tx('This cannot be undone.')}</p>
          <label className="mt-4 block text-sm">{tx('Type')}{' '}<b>{tx('DELETE')}</b> {tx('to confirm')}
            <input value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="off" className="field mt-1" />
          </label>
          <button onClick={remove} disabled={confirm !== 'DELETE' || !!busy} className="btn mt-3 bg-danger text-white hover:brightness-110">{busy === 'delete' ? tx('Deleting…') : tx('Delete my account for good')}</button>
        </div>
      </div>
      {msg && <p role="alert" className="mt-3 text-sm text-danger">{msg}</p>}
      <Link href="/privacy" className="mt-4 inline-block text-sm underline underline-offset-4">{tx('Privacy statement')}</Link>
    </Section>
  );
}

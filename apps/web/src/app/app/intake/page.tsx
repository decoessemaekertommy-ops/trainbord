'use client';
import { t as tr, useT } from '@/lib/i18n';
// Intake for an athlete. With a gym or coach: their sport profile (one for the whole app) and the intake of that
// company, its questions and those of their coaches, answered once per company. On their own: sport profile, health
// check and the programs that fit.
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { CompanyIntake } from '@/components/company-intake';
import { HealthScreening, SCREENING_COLUMNS, type Screening } from '@/components/health-screening';
import { ProgramSuggestions } from '@/components/program-suggestions';
import { SportProfileForm } from '@/components/sport-profile';
import { SPORT_COLUMNS, type SportProfile } from '@/lib/sport';
import { supabase } from '@/lib/supabase';

type Co = { company_id: string; name: string };

export default function Page() {
  const tx = useT();
  return <Suspense fallback={<p className="text-muted">{tx('Loading…')}</p>}><Intake /></Suspense>;
}

function Intake() {
  const tx = useT();
  const params = useSearchParams(), asked = params.get('company'), toPrograms = params.get('go') === 'programs';
  const router = useRouter();
  const [cos, setCos] = useState<Co[] | null>(null);
  const [d, setD] = useState<{ id: string; p: SportProfile; s: Screening } | null>(null);
  const [step, setStep] = useState(0);
  const [groups, setGroups] = useState<number | null>(null);   // groups of questions of this gym
  const [error, setError] = useState('');
  useEffect(() => {
    let live = true;
    (async () => {
      const { data: auth } = await supabase.auth.getSession();
      const { data, error } = await supabase.from('athletes').select(`id, ${SPORT_COLUMNS}`).eq('user_id', auth.session?.user.id ?? '').single();
      if (!live) return;
      if (error || !data) return setError(tr('Your profile could not be loaded. Reload the page or sign in again.'));
      const { id, ...p } = data as unknown as SportProfile & { id: string };
      const [{ data: s }, { data: cc }] = await Promise.all([
        supabase.from('health_screenings').select(SCREENING_COLUMNS).eq('athlete_id', id).maybeSingle(),
        supabase.from('company_clients').select('company_id, companies(name)').eq('athlete_id', id).neq('status', 'ended').order('started_on'),
      ]);
      if (!live) return;
      setCos((cc ?? []).map((x) => ({ company_id: x.company_id, name: (x.companies as unknown as { name: string } | null)?.name ?? tx('Your gym') })));
      if (p.sports?.length && p.training_days?.length) setStep(toPrograms && s ? 4 : 3);   // the sport profile is known: go on with the rest (Back still opens it)
      setD({ id, p, s: (s as unknown as Screening) ?? null });
    })();
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the address only counts when the page opens
  }, []);

  if (error) return <p role="alert" className="text-danger">{error}</p>;
  if (!d) return <p className="text-muted">{tx('Loading…')}</p>;
  const co = cos?.find((c) => c.company_id === asked) ?? cos?.[0];
  // one group of questions per screen: three for the sport profile, then those of the gym, or the health check and programs
  const total = co ? 3 + (groups ?? 1) : 5;
  const on = Math.min(step, total - 1);
  const go = (n: number) => { setStep(n); window.scrollTo({ top: 0 }); };
  const saved = (p: SportProfile) => { setD({ ...d, p }); go(on + 1); };
  const title = [tx('Your sport'), tx('Your goal'), tx('Your week')][on] ?? (co ? `${tx('Questions from')} ${co.name}` : on === 3 ? tx('Health check') : tx('Programs that fit you'));
  const end = on === total - 1;

  return (
    <article className="max-w-[760px] pb-24">
      <title>{co ? tx('Intake · {a} · Trainbord', { a: co.name }) : tx('Intake · Trainbord')}</title>
      <Link href="/app" className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline">{tx('← Home')}</Link>
      {co && cos!.length > 1 && (
        <nav aria-label={tx('Your gyms')} className="mt-3 flex flex-wrap gap-2">
          {cos!.map((c) => (
            <button key={c.company_id} aria-pressed={c.company_id === co.company_id} onClick={() => { setGroups(null); router.replace(`/app/intake?company=${c.company_id}`); }}
              className="btn btn-quiet min-h-10 px-3 text-sm aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface">{c.name}</button>
          ))}
        </nav>
      )}
      <p className="mt-6 text-sm text-muted" aria-live="polite">{tx('Step {a} of {b}', { a: on + 1, b: total })}</p>
      <div className="mt-2 flex gap-1" aria-hidden="true">{Array.from({ length: total }, (_, i) => <span key={i} className={`h-1 flex-1 rounded-full ${i < on ? 'bg-turf' : i === on ? 'bg-ink' : 'bg-line'}`} />)}</div>
      <h1 className="mt-5 text-[clamp(34px,5vw,48px)]">{title}</h1>
      {(co || on === 0) && <p className="mt-2 max-w-[60ch] text-muted">{co ? tx('You do the intake together with your coach, so you do not have to fill in anything here. You can look at your answers and change them.') : tx('A few short steps, about 3 minutes. You can stop and go on later: every step is saved.')}</p>}

      <div className="mt-6">
        {/* the form stays while you go back and forth, so nothing you typed is lost */}
        <div className={on > 2 ? 'hidden' : ''}><SportProfileForm athleteId={d.id} initial={d.p} part={(Math.min(on, 2) + 1) as 1 | 2 | 3} onSaved={saved} onBack={on > 0 ? () => go(on - 1) : undefined} /></div>
        {co && <div className={on < 3 ? 'hidden' : ''}><CompanyIntake key={co.company_id} companyId={co.company_id} athleteId={d.id} onGroups={setGroups} only={Math.max(0, on - 3)} /></div>}
        {!co && (
          <div className={on !== 3 ? 'hidden' : ''}>
            <p className="mb-4 max-w-[60ch] text-muted">{tx('Answer honestly. A yes does not mean you cannot train: it means you check with your doctor first.')}</p>
            <HealthScreening athleteId={d.id} initial={d.s} next onSaved={(s) => { setD({ ...d, s }); go(4); }} />
          </div>
        )}
        {!co && on === 4 && (
          <>
            <p className="mb-4 max-w-[60ch] text-muted">{tx('Based on your sport, goal, level and training days. Training with a coach? They can also make one for you.')}</p>
            <ProgramSuggestions profile={d.p} />
          </>
        )}
      </div>

      {co && end && d.s && (
        <section className="mt-10 border-t border-line pt-8" aria-labelledby="h-health">
          <h2 id="h-health" className="mb-4 text-[28px]">{tx('Health check')}</h2>
          <HealthScreening athleteId={d.id} initial={d.s} onSaved={(s) => setD({ ...d, s })} />
        </section>
      )}
      {on > 2 && (
        <div className="mt-8 flex gap-3">
          <button onClick={() => go(on - 1)} className="btn btn-quiet min-h-12">{tx('Back')}</button>
          {!end && co && <button onClick={() => go(on + 1)} className="btn btn-primary min-h-12 flex-1">{tx('Next')}</button>}
          {end && <Link href="/app" className="btn btn-primary min-h-12 flex-1">{tx('To my home screen')}</Link>}
        </div>
      )}
    </article>
  );
}

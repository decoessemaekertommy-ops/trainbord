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
  const asked = useSearchParams().get('company');
  const router = useRouter();
  const [cos, setCos] = useState<Co[] | null>(null);
  const [left, setLeft] = useState<number | null>(null);
  const [d, setD] = useState<{ id: string; p: SportProfile; s: Screening } | null>(null);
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
      setD({ id, p, s: (s as unknown as Screening) ?? null });
    })();
    return () => { live = false; };
  }, []);

  if (error) return <p role="alert" className="text-danger">{error}</p>;
  if (!d) return <p className="text-muted">{tx('Loading…')}</p>;
  const co = cos?.find((c) => c.company_id === asked) ?? cos?.[0];
  if (co) return (
    <article className="max-w-[760px] pb-24">
      <title>{tx('Intake · {a} · Trainbord', { a: co.name })}</title>
      <Link href="/app" className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline">{tx('← Home')}</Link>
      <h1 className="mt-4 text-[clamp(40px,5vw,56px)]">{tx('Intake')}{' '}{co.name}</h1>
      {cos!.length > 1 && (
        <nav aria-label={tx('Your gyms')} className="mt-3 flex flex-wrap gap-2">
          {cos!.map((c) => (
            <button key={c.company_id} aria-pressed={c.company_id === co.company_id} onClick={() => { setLeft(null); router.replace(`/app/intake?company=${c.company_id}`); }}
              className="btn btn-quiet min-h-10 px-3 text-sm aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface">{c.name}</button>
          ))}
        </nav>
      )}
      <p className="mt-2 max-w-[60ch] text-muted">{tx('Two steps. Your sport profile is one for the whole app; the questions in step 2 only go to')}{' '}{co.name}.</p>

      <section className="mt-10" aria-labelledby="h-1">
        <h2 id="h-1" className="text-[28px]"><span className="figure mr-2 text-muted">1</span>{tx('Your sport and week')}</h2>
        <div className="mt-4"><SportProfileForm athleteId={d.id} initial={d.p} onSaved={(p) => setD({ ...d, p })} /></div>
      </section>

      <section className="mt-12" aria-labelledby="h-2">
        <h2 id="h-2" className="text-[28px]"><span className="figure mr-2 text-muted">2</span>{tx('Questions from')}{' '}{co.name}</h2>
        <div className="mt-4"><CompanyIntake key={co.company_id} companyId={co.company_id} athleteId={d.id} onProgress={setLeft} /></div>
      </section>

      <div className="mt-12 rounded-lg bg-ink p-5 text-ground">
        <p className="font-semibold">{left === 0 ? tx('Thank you, your coach has what they need.') : left ? left === 1 ? tx('1 question still needed.') : tx('{n} questions still needed.', { n: left }) : tx('Answer what you can.')}</p>
        <Link href="/app" className="btn btn-volt mt-3">{left === 0 ? tx('To my home screen') : tx('Continue later')}</Link>
      </div>
    </article>
  );

  return (
    <article className="max-w-[760px] pb-24">
      <title>{tx('Intake · Trainbord')}</title>
      <Link href="/app" className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline">{tx('← Home')}</Link>
      <h1 className="mt-4 text-[clamp(40px,5vw,56px)]">{tx('Get started')}</h1>
      <p className="mt-2 max-w-[60ch] text-muted">{tx('Three short steps, about 3 minutes. Your coach uses this to plan training that fits you. You can change it later in your settings.')}</p>

      <section className="mt-10" aria-labelledby="h-1">
        <h2 id="h-1" className="text-[28px]"><span className="figure mr-2 text-muted">1</span>{tx('Your sport and week')}</h2>
        <div className="mt-4"><SportProfileForm athleteId={d.id} initial={d.p} onSaved={(p) => setD({ ...d, p })} /></div>
      </section>

      <section className="mt-12" aria-labelledby="h-2">
        <h2 id="h-2" className="text-[28px]"><span className="figure mr-2 text-muted">2</span>{tx('Health check')}</h2>
        <p className="mt-1 mb-4 max-w-[60ch] text-muted">{tx('Answer honestly. A yes does not mean you cannot train: it means you check with your doctor first.')}</p>
        <HealthScreening athleteId={d.id} initial={d.s} onSaved={(s) => setD({ ...d, s })} />
      </section>

      <section className="mt-12" aria-labelledby="h-3">
        <h2 id="h-3" className="text-[28px]"><span className="figure mr-2 text-muted">3</span>{tx('Programs that fit you')}</h2>
        <p className="mt-1 mb-4 max-w-[60ch] text-muted">{tx('Based on your sport, goal, level and training days. Training with a coach? They can also make one for you.')}</p>
        <ProgramSuggestions profile={d.p} />
      </section>
    </article>
  );
}

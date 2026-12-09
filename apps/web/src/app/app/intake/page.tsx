'use client';
// Intake for an athlete: sport profile, health screening and the programs that fit. One page, three steps.
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { HealthScreening, type Screening } from '@/components/health-screening';
import { ProgramSuggestions } from '@/components/program-suggestions';
import { SportProfileForm } from '@/components/sport-profile';
import { SPORT_COLUMNS, type SportProfile } from '@/lib/sport';
import { supabase } from '@/lib/supabase';

export default function Intake() {
  const [d, setD] = useState<{ id: string; p: SportProfile; s: Screening } | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let live = true;
    (async () => {
      const { data: auth } = await supabase.auth.getSession();
      const { data, error } = await supabase.from('athletes').select(`id, ${SPORT_COLUMNS}`).eq('user_id', auth.session?.user.id ?? '').single();
      if (!live) return;
      if (error || !data) return setError('Your profile could not be loaded. Reload the page or sign in again.');
      const { id, ...p } = data as unknown as SportProfile & { id: string };
      const { data: s } = await supabase.from('health_screenings').select('answers, any_yes, doctor_ok, note, completed_at').eq('athlete_id', id).maybeSingle();
      if (live) setD({ id, p, s: (s as unknown as Screening) ?? null });
    })();
    return () => { live = false; };
  }, []);

  if (error) return <p role="alert" className="text-danger">{error}</p>;
  if (!d) return <p className="text-muted">Loading…</p>;
  return (
    <article className="max-w-[760px] pb-24">
      <title>Intake · Trainbord</title>
      <Link href="/app" className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline">← Home</Link>
      <h1 className="mt-4 text-[clamp(40px,5vw,56px)]">Get started</h1>
      <p className="mt-2 max-w-[60ch] text-muted">Three short steps, about 3 minutes. Your coach uses this to plan training that fits you. You can change it later in your settings.</p>

      <section className="mt-10" aria-labelledby="h-1">
        <h2 id="h-1" className="text-[28px]"><span className="figure mr-2 text-muted">1</span>Your sport and week</h2>
        <div className="mt-4"><SportProfileForm athleteId={d.id} initial={d.p} onSaved={(p) => setD({ ...d, p })} /></div>
      </section>

      <section className="mt-12" aria-labelledby="h-2">
        <h2 id="h-2" className="text-[28px]"><span className="figure mr-2 text-muted">2</span>Health check</h2>
        <p className="mt-1 mb-4 max-w-[60ch] text-muted">Answer honestly. A yes does not mean you cannot train: it means you check with your doctor first.</p>
        <HealthScreening athleteId={d.id} initial={d.s} onSaved={(s) => setD({ ...d, s })} />
      </section>

      <section className="mt-12" aria-labelledby="h-3">
        <h2 id="h-3" className="text-[28px]"><span className="figure mr-2 text-muted">3</span>Programs that fit you</h2>
        <p className="mt-1 mb-4 max-w-[60ch] text-muted">Based on your sport, goal, level and training days. Training with a coach? They can also make one for you.</p>
        <ProgramSuggestions profile={d.p} />
      </section>
    </article>
  );
}

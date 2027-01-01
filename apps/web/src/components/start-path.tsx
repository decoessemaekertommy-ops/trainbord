'use client';
// Someone new who trains on their own: four steps in a fixed order, one open at a time. Account, video, intake, program.
// A step ticks itself off; after the program is chosen the normal home screen takes over.
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { FirstWorkout } from '@/components/first-workout';
import { guideRead, markGuideRead } from '@/components/getting-started';
import { HowVideo } from '@/components/how-video';
import { IntroWorkout } from '@/components/intro-workout';
import { CheckIcon } from '@/components/icons';
import { useT } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';

export function StartPath({ athleteId, intro }: { athleteId: string; intro: boolean }) {
  const tx = useT();
  const [seen, setSeen] = useState(guideRead), [play, setPlay] = useState(false), [quick, setQuick] = useState(false);
  const [intake, setIntake] = useState<boolean | null>(null);
  useEffect(() => {
    let live = true;
    supabase.from('health_screenings').select('athlete_id').eq('athlete_id', athleteId).maybeSingle().then(({ data }) => { if (live) setIntake(!!data); });
    return () => { live = false; };
  }, [athleteId]);
  const watched = () => { markGuideRead(); setSeen(true); setPlay(false); };
  if (intake === null) return <p className="mt-6 text-muted">{tx('Loading…')}</p>;
  // somebody who already did the intake does not have to go back to the video
  const now = intake ? 4 : seen ? 3 : 2;
  const steps = [
    { n: 1, title: tx('Your account is ready') },
    { n: 2, title: tx('Watch how it works'), text: tx('A short video of a minute and a half. It shows every step.'), body: play
      ? <div className="mt-4"><HowVideo who="alone" play onEnd={watched} /><button type="button" onClick={watched} className="btn btn-primary mt-4 min-h-12 w-full sm:w-auto sm:px-10">{tx('Next: the intake')}</button></div>
      : <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2"><button type="button" onClick={() => setPlay(true)} className="btn btn-primary min-h-12 max-sm:w-full sm:px-10">{tx('Play the video')}</button><button type="button" onClick={watched} className="min-h-11 text-sm text-muted underline underline-offset-4 hover:text-ink">{tx('Skip the video')}</button></div> },
    { n: 3, title: tx('Fill in your intake'), text: tx('Your sport, your goal, the days you can train and a short health check. About 3 minutes.'), body: <Link href="/app/intake" className="btn btn-primary mt-4 min-h-12 max-sm:w-full sm:px-10">{tx('Start the intake')}</Link> },
    { n: 4, title: tx('Choose your program'), text: tx('You see the programs that fit your answers. Or have one made for you.'), body: <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2"><Link href="/app/intake?go=programs" className="btn btn-primary min-h-12 max-sm:w-full sm:px-10">{tx('See my programs')}</Link><Link href="/app/generator?m=program" className="min-h-11 content-center text-sm underline underline-offset-4">{tx('Make one for me')}</Link></div> },
  ];
  return (
    <>
      {intro ? <p role="status" className="mt-6 rounded-lg border border-gold bg-surface p-5 text-lg">{tx('Well done, your first training is in! Now choose what you want to work on.')}</p> : <IntroWorkout athleteId={athleteId} checked={intake} />}
      <section aria-labelledby="h-path" className="mt-6 rounded-lg border border-line bg-surface p-5 sm:p-7">
        <h2 id="h-path" className="text-[clamp(28px,3vw,36px)]">{tx('This is how you start')}</h2>
        <p className="mt-1 text-muted" aria-live="polite">{tx('Step {a} of {b}', { a: now, b: 4 })}</p>
        <ol className="mt-4 divide-y divide-line">
          {steps.map((s) => {
            const done = s.n < now, on = s.n === now;
            return (
              <li key={s.n} aria-current={on ? 'step' : undefined} className="py-4">
                <p className="flex items-center gap-3">
                  <span aria-hidden="true" className={`flex size-8 shrink-0 items-center justify-center rounded-full border text-sm font-semibold ${done ? 'border-turf bg-turf-soft text-turf' : on ? 'border-ink bg-ink text-surface' : 'border-line text-muted'}`}>{done ? <CheckIcon size={16} /> : s.n}</span>
                  <span className={`text-lg ${on ? 'font-semibold' : 'text-muted'}`}>{s.title}{done && <span className="sr-only">, {tx('done')}</span>}</span>
                </p>
                {on && <div className="sm:pl-11"><p className="mt-2 text-muted">{s.text}</p>{s.body}</div>}
              </li>
            );
          })}
        </ol>
      </section>
      {quick ? <FirstWorkout athleteId={athleteId} /> : (
        <p className="mt-4 text-center text-sm text-muted">{tx('Only want to try one workout?')} <button type="button" onClick={() => setQuick(true)} className="min-h-11 underline underline-offset-4 hover:text-ink">{tx('Make a quick one')}</button></p>
      )}
    </>
  );
}

'use client';
import { useT } from '@/lib/i18n';
import { Photo } from '@/components/photo';
import Link from 'next/link';
import { Logo } from '@/components/logo';
import { LanguagePicker } from '@/components/language-picker';
import { NumberTicker } from '@/components/magic';
import { CoachFrame, PhoneLog, SharingCard, WeekLanes } from '@/components/product-ui';

const wrap = 'mx-auto w-full max-w-[1200px] px-5 sm:px-8';

export function Landing() {
  const tx = useT();
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-ink focus:px-4 focus:py-2 focus:text-ground">
        {tx('Skip to content')}
      </a>
      <header className="sticky top-0 z-40 border-b border-line bg-ground/85 backdrop-blur">
        <nav className={`${wrap} flex h-16 items-center justify-between gap-3 sm:gap-6`} aria-label={tx('Main')}>
          <Link href="/" aria-label={tx('Trainbord home')}><Logo size={30} /></Link>
          <ul className="flex items-center gap-7 text-[15px] text-muted max-md:hidden">
            <li><a className="hover:text-ink" href="#coaches">{tx('For coaches')}</a></li>
            <li><a className="hover:text-ink" href="#athletes">{tx('For athletes')}</a></li>
            <li><a className="hover:text-ink" href="#hybrid">{tx('Hybrid training')}</a></li>
            <li><a className="hover:text-ink" href="#faq">{tx('Questions')}</a></li>
            <li><a className="hover:text-ink" href="#generate">{tx('Generate training')}</a></li>
          </ul>
          <div className="flex items-center gap-2">
            <LanguagePicker compact />
            <Link href="/login" className="whitespace-nowrap px-1 text-[15px] text-muted transition-colors hover:text-ink sm:px-3">{tx('Sign in')}</Link>
            <Link href="/login?mode=signup" className="btn btn-primary max-sm:px-3.5 max-sm:text-sm">{tx('Create account')}</Link>
          </div>
        </nav>
      </header>

      <main id="main">
        {/* hero */}
        <section className="overflow-hidden">
          <div className={`${wrap} grid items-center gap-12 pb-20 pt-14 lg:grid-cols-[minmax(0,11fr)_minmax(0,13fr)] lg:pt-20`}>
            <div className="enter">
              <h1 className="text-[clamp(40px,4.4vw,64px)]">{tx('Coaching software for personal trainers and the athletes they train')}</h1>
              <p className="mt-6 max-w-[34rem] text-lg text-muted">
                {tx('Plan strength, running and hybrid training, log every set and every split, and see progress the moment it happens. Coaches work on the web, athletes train from their phone.')}
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/login?mode=signup" className="btn btn-primary">{tx('Create your coach account')}</Link>
                <a href="#athletes" className="btn btn-quiet">{tx('See the athlete app')}</a>
              </div>
            </div>
            <div className="enter-late relative">
              <CoachFrame />
            </div>
          </div>
        </section>

        {/* the floor: who it is for, in photos */}
        <section aria-label={tx('Personal, duo and group training')} className="pb-24">
          <ul className={`${wrap} grid grid-cols-3 gap-2 sm:gap-3`}>
            {([['personal', 'Personal training', 'A coach spotting a client on a dumbbell press', 'center'], ['duo-box', 'Duo training', 'Two people training together, one on a box jump', 'center'], ['group-circuit', 'Group training', 'A group resting between rounds of a circuit in a gym', 'center 60%']] as const).map(([n, label, alt, pos]) => (
              <li key={n}>
                <figure>
                  <div className="aspect-[4/5] overflow-hidden rounded-lg bg-raised sm:aspect-[5/6]"><Photo name={n} alt={alt} position={pos} sizes="33vw" /></div>
                  <figcaption className="mt-2 text-xs text-muted sm:text-sm">{label}</figcaption>
                </figure>
              </li>
            ))}
          </ul>
        </section>

        {/* generate training */}
        <section id="generate" aria-labelledby="h-generate" data-theme="dark" className="scroll-mt-16 bg-ground py-24 text-ink">
          <div className={`${wrap} grid items-center gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]`}>
            <div>
              <h2 id="h-generate" className="text-[clamp(36px,4.4vw,56px)]">{tx('Generate Training')}</h2>
              <p className="mt-5 max-w-[32rem] text-lg text-muted">
                {tx('Choose the kind of session, the time you have and the material in your gym. Trainbord builds a complete training with sets and reps. Run it with the timer, save it, or put it in a client\'s calendar.')}
              </p>
              <ul className="mt-6 flex flex-wrap gap-2" aria-label={tx('Kinds of training')}>
                {['Personal training', 'Duo training', 'Group training', 'Hyrox', 'Spinning'].map((k) => (
                  <li key={k} className="rounded-full border border-line px-3 py-1 text-sm">{k}</li>
                ))}
              </ul>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href={`/login?mode=signup&as=trainer&next=${encodeURIComponent('/app/generator?m=pt')}`} className="btn btn-primary">{tx('Generate a training')}</Link>
                <Link href={`/login?as=trainer&next=${encodeURIComponent('/app/generator?m=pt')}`} className="btn btn-quiet">{tx('I have an account')}</Link>
              </div>
            </div>
            <GeneratedExample />
          </div>
        </section>

        {/* coaches */}
        <section id="coaches" className="scroll-mt-16 border-t border-line bg-surface py-24">
          <div className={`${wrap} grid gap-12 lg:grid-cols-2 lg:items-center`}>
            <div>
              <h2 className="text-[clamp(36px,4.4vw,56px)]">{tx('Your whole client list on one board')}</h2>
              <p className="mt-5 max-w-[32rem] text-lg text-muted">
                {tx('Every athlete with their program, their last session and their numbers. Open one and you see what they lifted, how far they ran and how their week felt.')}
              </p>
              <ul className="mt-8 grid gap-x-8 gap-y-5 sm:grid-cols-2">
                {[
                  ['Programs', 'Build a plan once, by week and day, and assign it to as many athletes as you like.'],
                  ['Live sessions', 'Run personal and duo training from your tablet and log weights as you go.'],
                  ['Weekly check-ins', 'Sleep, energy, stress and soreness every week, with room for your reply.'],
                  ['Messages', 'One thread per athlete, next to their training instead of in your phone.'],
                ].map(([t, d]) => (
                  <li key={t}>
                    <p className="font-semibold">{t}</p>
                    <p className="mt-1 text-muted">{d}</p>
                  </li>
                ))}
              </ul>
            </div>
            <AthleteList />
          </div>
        </section>

        {/* athletes */}
        <section id="athletes" className="scroll-mt-16 py-24">
          <div className={`${wrap} grid gap-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-center`}>
            <div>
              <h2 className="text-[clamp(36px,4.4vw,56px)]">{tx('Your training, with a coach or on your own')}</h2>
              <p className="mt-5 max-w-[32rem] text-lg text-muted">
                {tx('The athlete app shows today\'s session, what you did last time and what to aim for. Tick off a set and the weight is saved. Beat your best and the record is there before you rack the bar.')}
              </p>
              <p className="mt-5 max-w-[32rem] text-lg text-muted">
                {tx('No coach? Trainbord works just as well alone. Have two, a strength coach and a run coach? Connect both.')}
              </p>
            </div>
            <PhoneLog />
          </div>
        </section>

        {/* hybrid */}
        <section id="hybrid" data-theme="dark" className="scroll-mt-16 bg-ground py-24 text-ink">
          <div className={wrap}>
            <h2 className="max-w-[16ch] text-[clamp(36px,4.4vw,56px)]">{tx('Strength and running in one training log')}</h2>
            <p className="mt-5 max-w-[36rem] text-lg text-muted">
              {tx('Squats, intervals and Hyrox stations sit in the same week, so you can see the whole load instead of two apps that never talk to each other.')}
            </p>
            <div className="mt-12 overflow-x-auto">
              <div className="min-w-[720px]"><WeekLanes /></div>
            </div>
            <dl className="mt-12 grid gap-8 border-t border-line pt-10 sm:grid-cols-3">
              <Total value={12.4} decimals={1} unit="t" label={tx("lifted this week")} color="text-ember" />
              <Total value={38} unit="km" label={tx("run this week")} color="text-lane" />
              <Total value={312} pace unit="/km" label={tx("average easy pace")} color="text-turf" />
            </dl>
          </div>
        </section>

        {/* how it works: a real sequence */}
        <section className="py-24">
          <div className={wrap}>
            <h2 className="text-[clamp(36px,4.4vw,56px)]">{tx('From first session to their own account')}</h2>
            <ol className="mt-12 grid gap-10 md:grid-cols-3">
              {[
                ['Add your client', 'Start with a name. Log their sessions right away, even before they have an account.'],
                ['Send an invite', 'A personal link, valid for 14 days. They sign up on their phone in a minute.'],
                ['Keep the history', 'Everything you logged moves into their account: sessions, records and measurements.'],
              ].map(([t, d], i) => (
                <li key={t} className="border-t-2 border-ink pt-5">
                  <p className="figure text-[56px] text-ember">{i + 1}</p>
                  <p className="mt-4 text-xl font-semibold">{t}</p>
                  <p className="mt-2 text-muted">{d}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* privacy */}
        <section className="border-t border-line bg-surface py-24">
          <div className={`${wrap} grid gap-12 lg:grid-cols-2 lg:items-center`}>
            <div>
              <h2 className="text-[clamp(36px,4.4vw,56px)]">{tx('Athletes decide what each coach sees')}</h2>
              <p className="mt-5 max-w-[32rem] text-lg text-muted">
                {tx('A coach sees the sessions they run. Training an athlete logs on their own is shared only when the athlete switches it on, per coach. Private notes stay with the coach who wrote them.')}
              </p>
              <p className="mt-5 max-w-[32rem] text-lg text-muted">
                {tx('Data is stored in the European Union (Frankfurt) and every row is protected at database level, not only in the app.')}
              </p>
            </div>
            <SharingCard />
          </div>
        </section>

        {/* faq */}
        <section id="faq" className="scroll-mt-16 py-24">
          <div className={`${wrap} max-w-[860px]`}>
            <h2 className="text-[clamp(36px,4.4vw,56px)]">{tx('Questions coaches ask')}</h2>
            <div className="mt-10 divide-y divide-line border-y border-line">
              {[
                ['Do my clients need an account?', 'No. You can add a client and log their training straight away. When they want to see it themselves, send an invite and their history moves into their own account.'],
                ['Can an athlete have more than one coach?', 'Yes. A strength coach and a run coach can both work with the same athlete. Each sees their own sessions, and the athlete decides who sees the rest.'],
                ['Does it work for running?', 'Yes. Runs keep distance, time, pace, heart rate and splits, and best times for 1 km, 5 km, 10 km, half and full marathon are recorded automatically.'],
                ['I already use the current Trainbord app. What happens to my data?', 'It stays where it is. When the new app is ready, your clients, programs and sessions move over with it.'],
              ].map(([q, a]) => (
                <details key={q} className="group py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-lg font-semibold">
                    {q}
                    <span className="text-2xl text-muted transition-transform group-open:rotate-45" aria-hidden="true">+</span>
                  </summary>
                  <p className="mt-3 max-w-[60ch] text-muted">{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* close */}
        <section data-theme="dark" className="bg-ground py-24 text-ink">
          <div className={`${wrap} flex flex-wrap items-end justify-between gap-8`}>
            <h2 className="max-w-[14ch] text-[clamp(44px,6vw,80px)]">{tx('Put your next session on the board')}</h2>
            <Link href="/login?mode=signup" className="btn btn-primary">{tx('Create your coach account')}</Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-line py-10">
        <div className={`${wrap} flex flex-wrap items-center justify-between gap-6 text-sm text-muted`}>
          <Logo size={24} />
          <ul className="flex flex-wrap gap-6">
            <li><Link className="hover:text-ink" href="/login">{tx('Sign in')}</Link></li>
            <li><Link className="hover:text-ink" href="/privacy">{tx('Privacy')}</Link></li>
          </ul>        </div>
      </footer>
    </>
  );
}

function Total({ value, decimals = 0, pace: isPace, unit, label, color }: { value: number; decimals?: number; pace?: boolean; unit: string; label: string; color: string }) {
  return (
    <div>
      <dt className="sr-only">{label}</dt>
      <dd>
        <NumberTicker value={value} decimals={decimals} as={isPace ? 'pace' : undefined} className={`figure text-[clamp(56px,7vw,96px)] ${color}`} />
        <span className="ml-2 text-xl text-muted">{unit}</span>
        <span className="mt-2 block text-muted">{label}</span>
      </dd>
    </div>
  );
}

/** What the generator gives back, as an example on the start page. */
function GeneratedExample() {
  const tx = useT();
  const rows = [['Bench Press', '3 × 10'], ['Shoulder Press', '3 × 12'], ['Lat Pulldown', '3 × 10'], ['Bicep Curls', '3 × 12']];
  return (
    <figure className="overflow-hidden rounded-lg border border-line bg-raised">
      <figcaption className="sr-only">{tx('Example of a generated training: Upper Body Strength, 60 minutes, four exercises.')}</figcaption>
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line px-6 py-5">
        <div>
          <p className="text-sm text-muted">{tx('Example · Personal training')}</p>
          <p className="mt-1 text-2xl font-semibold">{tx('Upper Body Strength')}</p>
        </div>
        <p className="figure text-[44px] leading-none text-ember">60<span className="ml-1.5 text-lg text-muted">{tx('min')}</span></p>
      </div>
      <ol className="divide-y divide-line">
        {rows.map(([n, sr], i) => (
          <li key={n} className="grid grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-3 px-6 py-4">
            <span className="figure text-xl text-muted">{i + 1}</span>
            <span className="truncate font-semibold">{n}</span>
            <span className="figure text-xl tabular-nums">{sr}</span>
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-6 py-4 text-sm text-muted">
        <span>{tx('Warm-up and cool-down included')}</span>
        <span className="flex gap-2" aria-hidden="true"><span className="rounded-md border border-line px-2.5 py-1">{tx('Timer')}</span><span className="rounded-md border border-line px-2.5 py-1">{tx('Save')}</span><span className="rounded-md border border-line px-2.5 py-1">{tx('Plan')}</span></span>
      </div>
    </figure>
  );
}

function AthleteList() {
  const tx = useT();
  const rows = [
    { n: 'Lotte Verbeke', k: 'bg-turf', p: 'Strength + half marathon', next: 'Thu 18:00', s: 'Check-in to review' },
    { n: 'Jonas Peeters', k: 'bg-ember', p: 'Powerlifting block 2', next: 'Today 07:30', s: 'New squat record' },
    { n: 'Amira Haddad', k: 'bg-lane', p: '10 km in under 50 min', next: 'Sat 09:00', s: 'On track' },
    { n: 'Pieter & Ruben', k: 'bg-ember', p: 'Duo training', next: 'Fri 12:15', s: 'On track' },
  ];
  return (
    <div className="overflow-hidden rounded-lg border border-line bg-raised">
      <div className="flex items-center justify-between border-b border-line px-5 py-4">
        <p className="font-semibold">{tx('Athletes')}</p>
        <span className="btn btn-primary min-h-9 px-3.5 text-sm">{tx('Add athlete')}</span>
      </div>
      <ul className="divide-y divide-line">
        {rows.map((r) => (
          <li key={r.n} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-5 py-4 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_auto]">
            <span className="flex min-w-0 items-center gap-3">
              <span className={`h-8 w-1 shrink-0 rounded-full ${r.k}`} aria-hidden="true" />
              <span className="min-w-0"><span className="block truncate font-semibold">{r.n}</span><span className="block truncate text-sm text-muted">{r.p}</span></span>
            </span>
            <span className="text-sm text-muted max-sm:hidden">{r.s}</span>
            <span className="text-sm font-medium tabular-nums">{r.next}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

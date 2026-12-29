'use client';
// Somebody's own Bella: she gets heavier and stronger with the days they trained (see @trainbord/core/bella-level).
// A strip on the home screen, all her steps on the progress page, and a moment right after a training.
import Link from 'next/link';
import { BELLA_LEVELS, bellaNaps, bellaNow, bellaWoke } from '@trainbord/core/bella-level';
import { useDone } from '@/components/badges';
import { BellaFigure } from '@/components/bella-figure';
import { isoDay } from '@/lib/data';
import { useT } from '@/lib/i18n';

type Now = ReturnType<typeof bellaNow>;
const NEW: Record<number, string> = { 2: 'a stripe on her headband', 3: 'wristbands', 4: 'arm muscles', 5: 'a lifting belt', 6: 'a star', 7: 'a laurel', 8: 'she turns to gold' };

function Way({ b, dark = false }: { b: Now; dark?: boolean }) {
  const tx = useT();
  if (!b.next) return <p className={`text-sm ${dark ? 'text-ground/70' : 'text-muted'}`}>{tx('The heaviest there is. Respect.')}</p>;
  const share = (b.days - b.now.days) / (b.next.days - b.now.days);
  return (
    <>
      <span className={`mt-1.5 block h-2 overflow-hidden rounded-full ${dark ? 'bg-ground/20' : 'bg-raised'}`} aria-hidden="true"><span className="block h-full rounded-full bg-gold" style={{ width: `${Math.max(3, share * 100)}%` }} /></span>
      <span className={`mt-1 block text-xs ${dark ? 'text-ground/70' : 'text-muted'}`}>{b.left === 1 ? tx('1 more training day until she weighs {k} kg', { k: b.next.kg }) : tx('{n} more training days until she weighs {k} kg', { n: b.left, k: b.next.kg })}</span>
    </>
  );
}

export function BellaStrip() {
  const tx = useT(), done = useDone();
  if (!done) return null;
  const b = bellaNow(done), naps = bellaNaps(done, isoDay(new Date()));
  return (
    <Link href="/app/progress#bella" className="mt-3 flex items-center gap-4 rounded-lg border border-line bg-surface p-4 transition-colors hover:border-muted sm:p-5">
      <BellaFigure mood={naps ? 'sleep' : 'calm'} level={b.now.level} kg={b.now.kg} size={88} />
      <span className="min-w-0 flex-1">
        <span className="block font-display text-[22px] leading-tight">{naps ? tx('Bella is taking a nap') : tx('Your Bella weighs {k} kg', { k: b.now.kg })}</span>
        {naps ? <span className="mt-1 block text-sm text-muted">{tx('She stays {k} kg. One training and she is wide awake again.', { k: b.now.kg })}</span> : <Way b={b} />}
      </span>
    </Link>
  );
}

export function BellaSteps() {
  const tx = useT(), done = useDone();
  if (!done) return null;
  const b = bellaNow(done), naps = bellaNaps(done, isoDay(new Date()));
  return (
    <section id="bella" aria-labelledby="h-bella" className="mt-10 scroll-mt-20">
      <h2 id="h-bella" className="text-[26px]">{tx('Your Bella')}</h2>
      <p className="max-w-[65ch] text-sm text-muted">{tx('Bella gets stronger with you. Every day you train counts once. After a week without training she takes a nap, but she never gets lighter. So rest when you need it.')}</p>
      <div className="mt-3 rounded-lg border border-line bg-surface p-4 sm:p-5">
        <div className="flex items-center gap-5">
          <BellaFigure mood={naps ? 'sleep' : 'happy'} level={b.now.level} kg={b.now.kg} size={132} />
          <div className="min-w-0 flex-1"><p className="font-display text-[26px] leading-tight">{b.now.kg} kg</p>
            <p className="text-sm text-muted">{b.days === 1 ? tx('1 training day') : tx('{n} training days', { n: b.days })}</p><Way b={b} /><Link href="/app/bella" className="btn btn-quiet mt-3">{tx('Make your Bella')}</Link></div>
        </div>
        <ol className="mt-5 grid grid-cols-4 gap-x-2 gap-y-4 border-t border-line pt-5 sm:grid-cols-8">
          {BELLA_LEVELS.map((l) => {
            const got = l.level <= b.now.level;
            return (
              <li key={l.level} className="flex flex-col items-center text-center">
                <BellaFigure level={l.level} kg={l.kg} size={68} className={got ? '' : 'opacity-25 grayscale'} />
                <span className={`mt-1 text-xs leading-tight ${got ? 'font-semibold' : 'text-muted'}`}>{l.kg} kg<span className="sr-only">: {got ? tx('reached') : tx('not reached yet')}</span></span>
                {!got && <span className="text-[11px] leading-tight text-muted">{tx('{n} days', { n: l.days })}</span>}
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

/** Right after a training. When it made her heavier, that is the news. */
export function BellaMoment({ workoutId }: { workoutId: string }) {
  const tx = useT(), done = useDone();
  if (!done) return null;
  const b = bellaNow(done, workoutId), woke = bellaWoke(done, workoutId);
  if (b.grew) return (
    <div role="status" className="mt-5 rounded-md bg-ground/10 px-4 py-6 text-center">
      <BellaFigure mood="happy" level={b.now.level} kg={b.now.kg} size={168} className="badge-pop mx-auto" />
      {woke && <p className="mt-3 text-sm font-semibold text-gold">{tx('Bella is awake again. Good to have you back!')}</p>}
      <p className="mt-3 font-display text-[26px] leading-tight">{tx('Bella got stronger with you')}</p>
      <p className="mt-1 text-sm text-ground/70">{tx('From {a} to {b} kg. New: {c}.', { a: b.grew.kg, b: b.now.kg, c: tx(NEW[b.now.level]) })}</p>
    </div>
  );
  return (
    <div className="mt-5 flex items-center gap-4 rounded-md bg-ground/10 p-4">
      <BellaFigure mood="happy" level={b.now.level} kg={b.now.kg} size={84} />
      <div className="min-w-0 flex-1"><p className="font-semibold">{woke ? tx('Bella is awake again. Good to have you back!') : tx('Well done!')}</p><Way b={b} dark /></div>
    </div>
  );
}

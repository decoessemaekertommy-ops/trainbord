'use client';
import { useT } from '@/lib/i18n';
// A small ⓘ next to a training word (RPE, PR, estimated 1RM): tap it for a short, plain explanation.
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Modal } from '@/components/modal';

export type Term = 'rpe' | 'pr' | 'e1rm' | 'zones' | 'tempo';

/** Running and cardio text that talks about zones or paces: these get the zones explanation. */
export const ZONE_WORDS = /\bzone ?[1-5]\b|\bz[1-5]\b|praattempo|drempel|marathontempo|km-tempo|wedstrijdtempo|halve marathon-tempo|hartslag/i;
export const mentionsZones = (t: string | null | undefined) => !!t && ZONE_WORDS.test(t);

const ZONE_ROWS: [string, string, string, string, string][] = [
  ['1', 'Very easy', '50–60%', 'RPE 2–3', 'Full sentences, easily. Warm-up, cool-down, recovery.'],
  ['2', 'Easy (praattempo)', '60–70%', 'RPE 3–4', 'You can still chat. Most of your running belongs here: it builds your engine.'],
  ['3', 'Steady (marathontempo)', '70–80%', 'RPE 5–6', 'Short sentences. Comfortable but you notice the effort.'],
  ['4', 'Threshold (drempeltempo, 10 km-tempo)', '80–90%', 'RPE 7–8', 'A few words at a time. Hard but controlled; you could hold it for about an hour.'],
  ['5', 'Very hard (5 km-tempo and faster)', '90–100%', 'RPE 9–10', 'No talking. Short intervals only.'],
];

const RPE_ROWS: [string, string, string][] = [
  ['10', 'Maximal', 'Nothing left: not one more rep.'],
  ['9', 'Very, very hard', 'One more rep, at most.'],
  ['8', 'Very hard', 'Two more reps were possible.'],
  ['7', 'Hard', 'Three more reps; the speed stays good.'],
  ['6', 'Somewhat hard', 'Four or more left: a warm-up kind of set.'],
  ['1–5', 'Easy to moderate', 'You could keep going for a long time.'],
];

const TITLE: Record<Term, string> = { rpe: 'What is RPE?', pr: 'What is a PR?', e1rm: 'What is the estimated 1RM?', zones: 'Running zones and paces', tempo: 'What does a tempo like 4/2/1 mean?' };

function Body({ term }: { term: Term }) {
  const tx = useT();
  if (term === 'zones') return (
    <>
      <p>{tx('Your workouts tell you how hard to run with a')}{' '}<b>{tx('zone')}</b>{' '}{tx('(1 to 5) or a')}{' '}<b>{tx('pace word')}</b>{tx('. Each zone is a range of your heart rate, but you do not need a watch: the talk test works just as well.')}</p>
      <ul className="mt-3 space-y-2">
        {ZONE_ROWS.map(([z, n, hr, rpe, talk]) => (
          <li key={z} className="flex gap-3">
            <span className="figure w-8 shrink-0 text-2xl leading-tight">Z{z}</span>
            <span><b>{tx(n)}</b> <span className="text-sm text-muted">· {hr} {tx('of max heart rate ·')}{' '}{rpe}</span><br /><span className="text-sm">{tx(talk)}</span></span>
          </li>
        ))}
      </ul>
      <p className="mt-4"><b>{tx('Rustig')}</b> {tx('means zone 1 to 2.')}{' '}<b>{tx('Vlot')}</b> {tx('means zone 3 to 4: faster, but you stay in control. A')}{' '}<b>{tx('race pace')}</b>{' '}{tx('(5 km, 10 km or marathon) is the speed you could hold in that race today, not the one you hope for.')}</p>
      <p className="mt-3"><b>{tx('Max heart rate:')}</b> {tx('the formula 220 minus your age is only a rough guess and can be 10 beats off. A better value is the highest heart rate your watch saw at the end of a hard race or test. When in doubt, go by the talk test.')}</p>
      <p className="mt-3">{tx('Easy days really should feel easy. Running them too fast is the most common mistake: it makes the hard sessions worse and slows down your progress.')}</p>
    </>
  );
  if (term === 'tempo') return (
    <>
      <p>{tx('A tempo gives the seconds per part of one rep, in this order:')}</p>
      <ol className="mt-3 list-decimal space-y-1 pl-5">
        <li>{tx('lowering (down, the muscle lengthens)')}</li>
        <li>{tx('pause at the bottom')}</li>
        <li>{tx('lifting (up)')}</li>
      </ol>
      <p className="mt-3">{tx('4/2/1 on a squat: 4 seconds down, 2 seconds still at the bottom, 1 second up. X means as fast as you can, with control.')}</p>
      <p className="mt-3">{tx('A slow tempo is for control and stability (phase 1); X/X/X is for strength and power.')}</p>
    </>
  );
  if (term === 'rpe') return (
    <>
      <p>{tx('RPE stands for')}{' '}<b>{tx('Rating of Perceived Exertion')}</b>{tx(': how hard something felt, on a scale from 1 to 10. There is no right or wrong answer, only how it felt to you.')}</p>
      <p className="mt-3">{tx('For a set, the easiest way to think about it is: how many more reps could you have done with good technique?')}</p>
      <table className="mt-3 w-full text-sm">
        <thead className="text-left text-muted"><tr><th className="py-1 pr-3 font-normal">{tx('RPE')}</th><th className="py-1 pr-3 font-normal">{tx('Feels')}</th><th className="py-1 font-normal">{tx('Reps left')}</th></tr></thead>
        <tbody className="divide-y divide-line">
          {RPE_ROWS.map(([n, f, l]) => <tr key={n}><td className="figure py-1.5 pr-3 text-lg">{n}</td><td className="py-1.5 pr-3 font-semibold">{tx(f)}</td><td className="py-1.5">{tx(l)}</td></tr>)}
        </tbody>
      </table>
      <p className="mt-3"><b>{tx('As a target')}</b>{' '}{tx('(for example “3 × 8 at RPE 8”): pick a weight where you could still do about 2 more reps. Feels easier? Go a bit heavier next set. Harder? Go lighter.')}</p>
      <p className="mt-3"><b>{tx('After a workout')}</b> {tx('you rate the whole session. Your coach uses it to see whether the training is too easy or too hard, and to adjust the next one.')}</p>
    </>
  );
  if (term === 'pr') return (
    <>
      <p>{tx('A PR is a')}{' '}<b>{tx('personal record')}</b>{tx(': your best performance ever on an exercise. The app spots them by itself from what you log.')}</p>
      <ul className="mt-3 list-disc space-y-1 pl-5">
        <li><b>{tx('Heaviest:')}</b> {tx('the most weight you lifted for at least one rep.')}</li>
        <li><b>{tx('Estimated 1RM:')}</b> {tx('your strongest set, worked out as if it were one rep (see below).')}</li>
        <li><b>{tx('Most reps:')}</b> {tx('the most reps in one set, for example push-ups or pull-ups.')}</li>
        <li><b>{tx('Fastest:')}</b> {tx('your best time on a distance, for example 5 km.')}</li>
      </ul>
      <p className="mt-3">{tx('A PR does not mean you have to go all out every time. Most progress comes from steady training; records follow by themselves.')}</p>
    </>
  );
  return (
    <>
      <p>{tx('1RM means')}{' '}<b>{tx('one-rep max')}</b>{tx(': the heaviest weight you can lift exactly once. Testing that is hard and not without risk, so the app')}{' '}<b>{tx('estimates')}</b> {tx('it from your normal sets.')}</p>
      <p className="mt-3">{tx('Example: 80 kg for 8 reps is about the same effort as roughly 100 kg once. The more reps in a set, the less exact the estimate, so sets of 1 to 10 reps count most.')}</p>
      <p className="mt-3">{tx('You never need to test it. Use it to follow your progress: when the line goes up, you got stronger, even if you lifted the same weight for more reps.')}</p>
    </>
  );
}

export function Explain({ term, className = '' }: { term: Term; className?: string }) {
  const tx = useT();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={(e) => { e.stopPropagation(); setOpen(true); }} aria-label={tx(TITLE[term])} title={tx(TITLE[term])}
        className={`ml-1 inline-flex size-5 items-center justify-center rounded-full border border-current align-middle text-[11px] font-semibold leading-none opacity-70 hover:opacity-100 print:hidden ${className}`}>i</button>
      {open && createPortal(<Modal title={tx(TITLE[term])} onClose={() => setOpen(false)}><Body term={term} /></Modal>, document.body)}
    </>
  );
}

'use client';
// A small ⓘ next to a training word (RPE, PR, estimated 1RM): tap it for a short, plain explanation.
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Modal } from '@/components/modal';

export type Term = 'rpe' | 'pr' | 'e1rm';

const RPE_ROWS: [string, string, string][] = [
  ['10', 'Maximal', 'Nothing left: not one more rep.'],
  ['9', 'Very, very hard', 'One more rep, at most.'],
  ['8', 'Very hard', 'Two more reps were possible.'],
  ['7', 'Hard', 'Three more reps; the speed stays good.'],
  ['6', 'Somewhat hard', 'Four or more left: a warm-up kind of set.'],
  ['1–5', 'Easy to moderate', 'You could keep going for a long time.'],
];

const TITLE: Record<Term, string> = { rpe: 'What is RPE?', pr: 'What is a PR?', e1rm: 'What is the estimated 1RM?' };

function Body({ term }: { term: Term }) {
  if (term === 'rpe') return (
    <>
      <p>RPE stands for <b>Rating of Perceived Exertion</b>: how hard something felt, on a scale from 1 to 10. There is no right or wrong answer, only how it felt to you.</p>
      <p className="mt-3">For a set, the easiest way to think about it is: how many more reps could you have done with good technique?</p>
      <table className="mt-3 w-full text-sm">
        <thead className="text-left text-muted"><tr><th className="py-1 pr-3 font-normal">RPE</th><th className="py-1 pr-3 font-normal">Feels</th><th className="py-1 font-normal">Reps left</th></tr></thead>
        <tbody className="divide-y divide-line">
          {RPE_ROWS.map(([n, f, l]) => <tr key={n}><td className="figure py-1.5 pr-3 text-lg">{n}</td><td className="py-1.5 pr-3 font-semibold">{f}</td><td className="py-1.5">{l}</td></tr>)}
        </tbody>
      </table>
      <p className="mt-3"><b>As a target</b> (for example &ldquo;3 × 8 at RPE 8&rdquo;): pick a weight where you could still do about 2 more reps. Feels easier? Go a bit heavier next set. Harder? Go lighter.</p>
      <p className="mt-3"><b>After a workout</b> you rate the whole session. Your coach uses it to see whether the training is too easy or too hard, and to adjust the next one.</p>
    </>
  );
  if (term === 'pr') return (
    <>
      <p>A PR is a <b>personal record</b>: your best performance ever on an exercise. The app spots them by itself from what you log.</p>
      <ul className="mt-3 list-disc space-y-1 pl-5">
        <li><b>Heaviest:</b> the most weight you lifted for at least one rep.</li>
        <li><b>Estimated 1RM:</b> your strongest set, worked out as if it were one rep (see below).</li>
        <li><b>Most reps:</b> the most reps in one set, for example push-ups or pull-ups.</li>
        <li><b>Fastest:</b> your best time on a distance, for example 5 km.</li>
      </ul>
      <p className="mt-3">A PR does not mean you have to go all out every time. Most progress comes from steady training; records follow by themselves.</p>
    </>
  );
  return (
    <>
      <p>1RM means <b>one-rep max</b>: the heaviest weight you can lift exactly once. Testing that is hard and not without risk, so the app <b>estimates</b> it from your normal sets.</p>
      <p className="mt-3">Example: 80 kg for 8 reps is about the same effort as roughly 100 kg once. The more reps in a set, the less exact the estimate, so sets of 1 to 10 reps count most.</p>
      <p className="mt-3">You never need to test it. Use it to follow your progress: when the line goes up, you got stronger, even if you lifted the same weight for more reps.</p>
    </>
  );
}

export function Explain({ term, className = '' }: { term: Term; className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={(e) => { e.stopPropagation(); setOpen(true); }} aria-label={TITLE[term]} title={TITLE[term]}
        className={`ml-1 inline-flex size-5 items-center justify-center rounded-full border border-current align-middle text-[11px] font-semibold leading-none opacity-70 hover:opacity-100 print:hidden ${className}`}>i</button>
      {open && createPortal(<Modal title={TITLE[term]} onClose={() => setOpen(false)}><Body term={term} /></Modal>, document.body)}
    </>
  );
}

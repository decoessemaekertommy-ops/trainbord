// Mobility before and stretching after a program workout, worked out from its exercises (programStretch in core).
// Shown like the exercises: name, muscle, how long, and a short cue. Nothing is added to the program itself, so a
// coach's program stays as written and the stretches follow when the exercises change.
import { exName, exText } from '@/lib/i18n/exercises';
import { useT } from '@/lib/i18n';
import { useState } from 'react';
import { type ProgramStretch, hasOwnStretch, programStretch } from '@trainbord/core/stretching';

export function ProgramStretchPart({ names, title, part, fold = false, className = '' }: { names: string[]; title?: string; part: 'before' | 'after'; fold?: boolean; className?: string }) {
  const tx = useT();
  const [open, setOpen] = useState(!fold);
  if (hasOwnStretch(names, title)) return null;
  const s: ProgramStretch = programStretch(names, title);
  const list = s[part];
  if (!list.length) return null;
  const cues = [...new Set(list.map((x) => x.cue))];   // the same tip once, not under every line
  return (
    <section className={`break-inside-avoid ${className}`} aria-label={part === 'before' ? tx('Mobility before you start') : tx('Stretching after the training')}>
      {fold && (
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex min-h-14 w-full items-center justify-between gap-4 rounded-lg border border-line bg-surface px-4 text-left hover:border-muted print:hidden">
          <span><span className="block font-semibold">{tx('Mobility before you start')}</span><span className="block text-sm text-muted">{tx('{n} exercises · about 3 minutes', { n: list.length })}</span></span>
          <span aria-hidden="true" className={`text-2xl text-muted transition-transform ${open ? 'rotate-45' : ''}`}>+</span>
        </button>
      )}
      <div className={open ? (fold ? 'mt-3' : '') : 'not-print:hidden'}>
      <h3 className={`text-lg ${fold ? 'not-print:sr-only' : ''}`}>{part === 'before' ? tx('Mobility before you start') : tx('Stretching after the training')}</h3>
      <p className="text-sm text-muted">{part === 'before' ? tx('Dynamic, about 3 minutes, after a few minutes of easy cardio.') : tx('About {n} minutes, for the muscles this workout loaded. Ease into each stretch; it should pull, not hurt.', { n: Math.round(list.length * 1.25) })}</p>
      <ol className="mt-2 divide-y divide-line rounded-lg border border-line bg-surface">
        {list.map((x) => (
          <li key={x.name} className="px-4 py-2.5">
            <p className="font-medium">{exName(x.name)}</p>
            <p className="text-sm">{exText(`${x.muscle} · ${x.dose}`)}</p>
            {cues.length > 1 && <p className="text-sm text-muted">{tx(exText(x.cue))}</p>}
          </li>
        ))}
      </ol>
      {cues.length === 1 && <p className="mt-2 text-sm text-muted">{tx(exText(cues[0]))}</p>}
      </div>
    </section>
  );
}

/** Both parts together, for program overviews. */
export function ProgramStretch({ names, title }: { names: string[]; title?: string }) {
  const tx = useT();
  if (hasOwnStretch(names, title)) return null;
  return (
    <details className="group">
      <summary className="cursor-pointer text-sm font-semibold underline-offset-4 hover:underline">{tx('Mobility and stretching')}
        <span className="block pl-4 font-normal text-muted">{tx('Stretch after')}: {[...new Set(programStretch(names, title).after.map((x) => exText(x.muscle)))].join(', ').toLowerCase()}</span></summary>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <ProgramStretchPart names={names} title={title} part="before" />
        <ProgramStretchPart names={names} title={title} part="after" />
      </div>
    </details>
  );
}

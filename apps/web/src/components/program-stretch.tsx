// Mobility before and stretching after a program workout, worked out from its exercises (programStretch in core).
// Shown like the exercises: name, muscle, how long, and a short cue. Nothing is added to the program itself, so a
// coach's program stays as written and the stretches follow when the exercises change.
import { type ProgramStretch, programStretch } from '@trainbord/core/stretching';

/** True when the workout already has its own stretching, written by the coach. */
export const hasOwnStretch = (names: string[]) => names.some((n) => /stretch|rekken|cool[- ]?down|mobility|mobiliteit/i.test(n));

export function ProgramStretchPart({ names, title, part, className = '' }: { names: string[]; title?: string; part: 'before' | 'after'; className?: string }) {
  if (hasOwnStretch(names)) return null;
  const s: ProgramStretch = programStretch(names, title);
  const list = s[part];
  if (!list.length) return null;
  return (
    <section className={`break-inside-avoid ${className}`} aria-label={part === 'before' ? 'Mobility before the training' : 'Stretching after the training'}>
      <h3 className="text-lg">{part === 'before' ? 'Mobility before you start' : 'Stretching after the training'}</h3>
      <p className="text-sm text-muted">{part === 'before' ? 'Dynamic, about 3 minutes, after a few minutes of easy cardio.' : `About ${Math.round(list.length * 1.25)} minutes, for the muscles this workout loaded. Ease into each stretch; it should pull, not hurt.`}</p>
      <ol className="mt-2 divide-y divide-line rounded-lg border border-line bg-surface">
        {list.map((x) => (
          <li key={x.name} className="px-4 py-2.5">
            <p className="font-medium">{x.name}</p>
            <p className="text-sm">{x.muscle} · {x.dose}</p>
            <p className="text-sm text-muted">{x.cue}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Both parts together, for program overviews. */
export function ProgramStretch({ names, title }: { names: string[]; title?: string }) {
  if (hasOwnStretch(names)) return null;
  return (
    <details className="group">
      <summary className="cursor-pointer text-sm font-semibold underline-offset-4 hover:underline">Mobility and stretching</summary>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <ProgramStretchPart names={names} title={title} part="before" />
        <ProgramStretchPart names={names} title={title} part="after" />
      </div>
    </details>
  );
}

'use client';
import { useState } from 'react';
import { basePath } from '@/lib/supabase';

// shortcut: runs the proven generator of the current Trainbord app (same site, same login) in a frame;
// port it to @trainbord/core screen by screen when the new app takes over.
const modes = [
  { k: 'pt', n: 'Personal training', d: 'One client, built around their goal, material and injuries.' },
  { k: 'duo', n: 'Duo training', d: 'Two people together, in forms where they push or alternate.' },
  { k: 'groep', n: 'Group training', d: 'Circuits, tabata, EMOM and more for a whole group.' },
  { k: 'spinning', n: 'Spinning', d: 'Indoor cycling with tracks, RPM, resistance and RPE.' },
  { k: 'swissjump', n: 'Swissjump', d: 'Mini-trampoline combinations on music.' },
];

export default function GeneratorPage() {
  const [mode, setMode] = useState('');
  const legacy = basePath ? basePath.replace(/\/v2$/, '') + '/' : null;

  return (
    <>
      <title>Generator · Trainbord</title>
      <h1 className="text-[clamp(40px,5vw,56px)]">Workout generator</h1>
      <p className="mt-2 max-w-[60ch] text-muted">Pick a kind of training, set your space, material and time, and get a complete session with timer. In Dutch for now.</p>

      <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {modes.map((m) => (
          <li key={m.k}>
            <button onClick={() => setMode(m.k)} aria-pressed={mode === m.k}
              className="h-full w-full rounded-lg border border-line bg-surface p-4 text-left transition hover:-translate-y-0.5 hover:border-muted aria-pressed:border-ember aria-pressed:bg-ember-soft">
              <span className="block font-semibold">{m.n}</span>
              <span className="mt-1 block text-sm text-muted">{m.d}</span>
            </button>
          </li>
        ))}
      </ul>

      {mode && (legacy ? (
        <div className="mt-6 overflow-hidden rounded-lg border border-line bg-white">
          <iframe key={mode} src={`${legacy}#${mode}`} title={`${modes.find((m) => m.k === mode)?.n} generator`}
            className="block h-[calc(100dvh-120px)] min-h-[640px] w-full" allow="fullscreen; screen-wake-lock" />
        </div>
      ) : (
        <p className="mt-6 text-muted">The generator runs on the published site (GitHub Pages), next to the current Trainbord app.</p>
      ))}
    </>
  );
}

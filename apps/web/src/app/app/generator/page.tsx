'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { ModeIcon, modes } from '@/components/modes';
import { basePath } from '@/lib/supabase';

// shortcut: runs the proven generator of the current Trainbord app (same site, same login) in a frame, in its
// embed mode (no home screen, no coach platform), so the coach stays in the chosen part. Port to @trainbord/core later.

const OWN = { k: 'own', n: 'Build your own workout', d: 'Choose personal, duo or group, add your own exercises in blocks and run it with the timer.' };

export default function Page() {
  return <Suspense fallback={<p className="text-muted">Loading…</p>}><Generator /></Suspense>;
}

function Generator() {
  const mode = useSearchParams().get('m') ?? '';
  const current = mode === OWN.k ? OWN : modes.find((m) => m.k === mode);
  const legacy = basePath ? basePath.replace(/\/v2$/, '') + '/' : null;

  if (!current) {
    return (
      <>
        <title>Generator · Trainbord</title>
        <h1 className="text-[clamp(40px,5vw,56px)]">Workout generator</h1>
        <p className="mt-2 max-w-[60ch] text-muted">Pick a kind of training, set your space, material and time, and get a complete session with timer.</p>
        <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {modes.map((m) => (
            <li key={m.k}>
              <Link href={`/app/generator?m=${m.k}`} className="flex h-full gap-4 rounded-lg border border-line bg-surface p-5 transition hover:-translate-y-0.5 hover:border-muted">
                <ModeIcon k={m.k} />
                <span><span className="block font-semibold">{m.n}</span><span className="mt-1 block text-sm text-muted">{m.d}</span></span>
              </Link>
            </li>
          ))}
        </ul>
        <Link href={`/app/generator?m=${OWN.k}`} className="mt-3 flex items-center gap-4 rounded-lg border border-dashed border-muted bg-surface p-5 transition hover:-translate-y-0.5 hover:border-ember">
          <ModeIcon k={OWN.k} />
          <span className="min-w-0 flex-1"><span className="block font-semibold">{OWN.n}</span><span className="mt-1 block text-sm text-muted">{OWN.d}</span></span>
          <span className="hidden text-sm font-semibold sm:block">Start building</span>
        </Link>
      </>
    );
  }

  return (
    <>
      <title>{`${current.n} · Trainbord`}</title>
      <div className="flex items-center gap-3">
        <ModeIcon k={current.k} />
        <h1 className="text-[clamp(32px,4vw,44px)]">{current.n}</h1>
      </div>
      {legacy ? (
        <div className="mt-5 overflow-hidden rounded-lg border border-line bg-white">
          <iframe key={current.k} src={`${legacy}?embed=1#${current.k}`} title={`${current.n} generator`}
            className="block h-[calc(100dvh-150px)] min-h-[640px] w-full" allow="fullscreen; screen-wake-lock" />
        </div>
      ) : (
        <p className="mt-6 text-muted">The generator runs on the published site (GitHub Pages), next to the current Trainbord app.</p>
      )}
    </>
  );
}

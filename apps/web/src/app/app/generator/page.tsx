'use client';
import { useT } from '@/lib/i18n';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { ModeIcon, modes } from '@/components/modes';
import { MODE_PHOTO, Photo } from '@/components/photo';
import { Builder } from './builder';
import { ClassBuilder } from './class-builder';
import { HyroxBuilder } from './hyrox-builder';
import { OwnBuilder } from './own-builder';
import { RunBuilder } from './run-builder';
import { SavedWorkouts } from '@/components/saved-workouts';

// The generator: personal, duo, group, Hyrox, spinning, Swiss Jump, and building your own. The exercise finder is the Library.

const OWN = { k: 'own', n: 'Build your own workout', d: 'Choose personal, duo or group, add your own exercises in blocks and run it with the timer.' };

export default function Page() {
  const tx = useT();
  return <Suspense fallback={<p className="text-muted">{tx('Loading…')}</p>}><Generator /></Suspense>;
}

function Generator() {
  const tx = useT();
  const mode = useSearchParams().get('m') ?? '';
  if (mode === 'pt' || mode === 'duo') return <Builder key={mode} mode={mode} />;
  if (mode === 'groep') return <Builder key={mode} mode="group" />;
  if (mode === 'hyrox') return <HyroxBuilder />;
  if (mode === 'spinning' || mode === 'swissjump' || mode === 'boxing') return <ClassBuilder key={mode} kind={mode} />;
  if (mode === 'run') return <RunBuilder />;
  if (mode === 'own') return <OwnBuilder />;

  return (
    <>
      <title>{tx('Generator · Trainbord')}</title>
      <h1 className="text-[clamp(40px,5vw,56px)]">{tx('Workout generator')}</h1>
      <p className="mt-2 max-w-[60ch] text-muted">{tx('Pick a kind of training, set your space, material and time, and get a complete session you can give with the timer, save or plan.')}</p>
      <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {modes.map((m) => {
          const ph = MODE_PHOTO[m.k];
          return (
            <li key={m.k}>
              <Link href={m.k === 'finder' ? '/app/library' : `/app/generator?m=${m.k}`} className="group flex h-full flex-col overflow-hidden rounded-lg border border-line bg-surface transition-colors hover:border-muted">
                {ph && <span className="block aspect-[3/2] overflow-hidden bg-raised"><Photo name={ph.name} alt="" position={ph.position} sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 100vw" /></span>}
                <span className="flex flex-1 gap-4 p-5">
                  {!ph && <ModeIcon k={m.k} />}
                  <span><span className="block font-semibold">{m.k === 'finder' ? tx('Exercise library') : tx(m.n)}</span><span className="mt-1 block text-sm text-muted">{m.k === 'finder' ? tx('Search 1,840 exercises by muscle, material and level.') : tx(m.d)}</span></span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <Link href={`/app/generator?m=${OWN.k}`} className="mt-3 flex items-center gap-4 rounded-lg border border-dashed border-muted bg-surface p-5 transition-colors hover:border-ember">
        <ModeIcon k={OWN.k} />
        <span className="min-w-0 flex-1"><span className="block font-semibold">{tx(OWN.n)}</span><span className="mt-1 block text-sm text-muted">{tx(OWN.d)}</span></span>
        <span className="hidden text-sm font-semibold sm:block">{tx('Start building')}</span>
      </Link>
      <SavedWorkouts />
    </>
  );
}

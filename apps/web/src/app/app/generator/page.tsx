'use client';
import { type Aim, isAim } from '@trainbord/core/aims';
import type { Mode } from '@trainbord/core/generator';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { AimCards } from '@/components/aim-cards';
import { ModeIcon, modes } from '@/components/modes';
import { AimBuilder } from './aim-builder';
import { ClassBuilder } from './class-builder';
import { OwnBuilder } from './own-builder';

// The generator: first the aim (muscle building, fat loss, … HYROX), then who and where, all in one screen.
// Group classes (spinning, Swiss Jump) and building your own stay apart. Old links (?m=pt, ?m=duo, ?m=groep,
// ?m=hyrox) open the same screen with that kind of training or aim.

const OWN = { k: 'own', n: 'Build your own workout', d: 'Choose personal, duo or group, add your own exercises in blocks and run it with the timer.' };
const OLD: Record<string, { aim?: Aim; mode?: Mode }> = { pt: { mode: 'pt' }, duo: { mode: 'duo' }, groep: { mode: 'group' }, hyrox: { aim: 'hyrox' } };

export default function Page() {
  return <Suspense fallback={<p className="text-muted">Loading…</p>}><Generator /></Suspense>;
}

function Generator() {
  const q = useSearchParams();
  const mode = q.get('m') ?? '';
  const aim = q.get('aim');
  if (isAim(aim)) return <AimBuilder key={aim} aim={aim} />;
  if (OLD[mode]) return <AimBuilder key={mode} {...OLD[mode]} />;
  if (mode === 'spinning' || mode === 'swissjump') return <ClassBuilder key={mode} kind={mode} />;
  if (mode === 'own') return <OwnBuilder />;

  return (
    <>
      <title>Generator · Trainbord</title>
      <h1 className="text-[clamp(40px,5vw,56px)]">Workout generator</h1>
      <p className="mt-2 max-w-[60ch] text-muted">Choose what the training is for. Then who trains, the space, material and time, and you get a complete session with warm-up, main part and stretching to give with the timer, save or plan.</p>
      <div className="mt-8"><AimCards /></div>

      <h2 className="mt-12 text-[28px]">Classes</h2>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {modes.filter((m) => m.k === 'spinning' || m.k === 'swissjump' || m.k === 'finder').map((m) => (
          <li key={m.k}>
            <Link href={m.k === 'finder' ? '/app/library' : `/app/generator?m=${m.k}`} className="flex h-full gap-4 rounded-lg border border-line bg-surface p-5 transition-colors hover:border-muted">
              <ModeIcon k={m.k} />
              <span><span className="block font-semibold">{m.k === 'finder' ? 'Exercise library' : m.n}</span><span className="mt-1 block text-sm text-muted">{m.k === 'finder' ? 'Search 1,840 exercises by muscle, material and level.' : m.d}</span></span>
            </Link>
          </li>
        ))}
      </ul>
      <Link href={`/app/generator?m=${OWN.k}`} className="mt-3 flex items-center gap-4 rounded-lg border border-dashed border-muted bg-surface p-5 transition-colors hover:border-ember">
        <ModeIcon k={OWN.k} />
        <span className="min-w-0 flex-1"><span className="block font-semibold">{OWN.n}</span><span className="mt-1 block text-sm text-muted">{OWN.d}</span></span>
        <span className="hidden text-sm font-semibold sm:block">Start building</span>
      </Link>
    </>
  );
}

'use client';
import { useT } from '@/lib/i18n';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { MODE_GROUPS, ModeIcon } from '@/components/modes';
import { MODE_PHOTO, Photo } from '@/components/photo';
import { Builder } from './builder';
import { ClassBuilder } from './class-builder';
import { HyroxBuilder } from './hyrox-builder';
import { BikeBuilder } from './bike-builder';
import { ComboBuilder } from './combo-builder';
import { MobilityBuilder } from './mobility-builder';
import { SwimBuilder } from './swim-builder';
import { HyroxPlanBuilder } from './hyrox-plan-builder';
import { OwnBuilder } from './own-builder';
import { OwnClassBuilder } from './own-class-builder';
import { OwnPlanBuilder } from './own-plan-builder';
import { GymBuilder } from './gym-builder';
import { RunBuilder } from './run-builder';
import { SoloBuilder } from './solo-builder';
import { type SoloKind, SOLO_TYPES } from '@trainbord/core/single';
import { TriBuilder } from './tri-builder';
import { SavedWorkouts } from '@/components/saved-workouts';

// The generator, in groups: programs of several weeks (gym, running, triathlon, Hyrox), single workouts (personal, duo, group, Hyrox) and classes, each with one you build yourself. The exercise finder is the Library.

export default function Page() {
  const tx = useT();
  return <Suspense fallback={<p className="text-muted">{tx('Loading…')}</p>}><Generator /></Suspense>;
}

function Generator() {
  const tx = useT();
  const q = useSearchParams(), mode = q.get('m') ?? '', w = q.get('w'), who = w === 'duo' || w === 'groep' ? w : 'pt';
  if (mode === 'pt' || mode === 'duo') return <Builder key={mode} mode={mode} />;
  if (mode === 'groep') return <Builder key={mode} mode="group" />;
  if (mode === 'hyrox') return <HyroxBuilder key={who} who={who} />;
  if (mode === 'spinning' || mode === 'swissjump' || mode === 'boxing') return <ClassBuilder key={mode} kind={mode} />;
  if (mode === 'program') return <GymBuilder />;
  if (mode === 'run') return <RunBuilder />;
  if (mode === 'tri') return <TriBuilder />;
  if (mode === 'combo') return <ComboBuilder />;
  if (mode === 'bike') return <BikeBuilder />;
  if (mode === 'swim') return <SwimBuilder />;
  if (mode === 'mobility') return <MobilityBuilder />;
  if (mode === 'hyroxplan') return <HyroxPlanBuilder />;
  if (mode in SOLO_TYPES) return <SoloBuilder key={mode + who} kind={mode as SoloKind} who={who} />;
  if (mode === 'own') return <OwnBuilder />;
  if (mode === 'ownplan') return <OwnPlanBuilder />;
  if (mode === 'ownclass') return <OwnClassBuilder />;

  return (
    <>
      <title>{tx('Generator · Trainbord')}</title>
      <h1 className="text-[clamp(40px,5vw,56px)]">{tx('Generator')}</h1>
      <p className="mt-2 max-w-[60ch] text-muted">{tx('Make a program of several weeks, a single workout or a class. You can change everything afterwards.')}</p>
      {MODE_GROUPS.map((g) => (
        <section key={g.t} className="mt-10" aria-labelledby={`g-${g.list[0].k}`}>
          <h2 id={`g-${g.list[0].k}`} className="text-[28px]">{tx(g.t)}</h2>
          <p className="mt-1 text-muted">{tx(g.d)}</p>
          <ul className={`stage mt-4 grid gap-3 sm:grid-cols-2 ${g.list.length === 2 ? '' : g.list.length === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-4'}`}>
            {g.list.map((m) => {
              const ph = MODE_PHOTO[m.k];
              return (
                <li key={m.k}>
                  <Link href={`/app/generator?m=${m.k}`} className="glow group flex h-full overflow-hidden rounded-lg border border-line bg-surface transition-colors hover:border-muted sm:flex-col">
                    {ph && <span className="relative block w-28 shrink-0 overflow-hidden bg-raised sm:aspect-[3/2] sm:w-auto"><span className="absolute inset-0"><Photo name={ph.name} alt="" position={ph.position} sizes="(min-width: 640px) 45vw, 112px" /></span></span>}
                    <span className="block min-w-0 flex-1 p-4 sm:p-5"><span className="block font-semibold">{tx(m.n)}</span><span className="mt-1 block text-sm text-muted">{tx(m.d)}</span></span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <Link href={`/app/generator?m=${g.own.k}`} className="glow mt-3 flex items-center gap-4 rounded-lg border border-dashed border-muted bg-surface p-5 transition-colors hover:border-ember">
            <ModeIcon k={g.own.k} />
            <span className="min-w-0 flex-1"><span className="block font-semibold">{tx(g.own.n)}</span><span className="mt-1 block text-sm text-muted">{tx(g.own.d)}</span></span>
            <span className="hidden text-sm font-semibold sm:block">{tx('Start building')}</span>
          </Link>
        </section>
      ))}
      <Link href="/app/library" className="mt-10 flex items-center gap-4 rounded-lg border border-line bg-surface p-5 transition-colors hover:border-muted">
        <ModeIcon k="finder" />
        <span className="min-w-0 flex-1"><span className="block font-semibold">{tx('Exercise library')}</span><span className="mt-1 block text-sm text-muted">{tx('Search 1,840 exercises by muscle, material and level.')}</span></span>
      </Link>
      <SavedWorkouts />
    </>
  );
}

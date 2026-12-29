'use client';
// The moment after the last set: a quiet, dark screen with what you did, before the questions come. Shown once, right after
// finishing; everything on it stays on the workout page too.
import { useEffect, useRef, useState } from 'react';
import { BellaMoment } from '@/components/bella-growth';
import { Odometer } from '@/components/motion';
import { ShareSheet } from '@/components/share-card';
import { NextTraining, recordText, useSummary, workoutCard } from '@/components/workout-summary';
import { useT } from '@/lib/i18n';

export function FinishScreen({ onClose, name, kind, ...about }: Parameters<typeof useSummary>[0] & { name: string; kind: string; onClose: () => void }) {
  const tx = useT(), s = useSummary(about), card = workoutCard(s, about.title, about.startedAt), ref = useRef<HTMLDialogElement>(null);
  const [share, setShare] = useState(false);
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} onClose={(e) => { if (e.target === ref.current) onClose(); }} aria-label={tx('Session done')} data-theme="dark"
      className="m-0 h-dvh max-h-none w-screen max-w-none overflow-y-auto bg-ground p-0 text-ink backdrop:bg-black">
      <div className="mx-auto flex min-h-full max-w-[560px] flex-col px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[calc(env(safe-area-inset-top)+3rem)]"
        style={{ backgroundImage: 'radial-gradient(120% 45% at 50% -8%, color-mix(in srgb, var(--gold) 26%, transparent), transparent)' }}>
        <div className="stage flex-1">
          <p className="text-muted">{about.title}</p>
          <h1 className="mt-1 text-[clamp(40px,11vw,60px)] leading-[1.05]">{tx('Session done')}</h1>
          {card.big && <p className="mt-10"><span className="block font-display text-[clamp(56px,18vw,104px)] leading-none text-gold"><Odometer>{card.big.value}</Odometer></span><span className="mt-2 block text-lg">{card.big.label}</span></p>}
          <dl className="mt-8 flex flex-wrap gap-x-10 gap-y-4 border-t border-line pt-6">
            {card.stats.map(([v, l]) => <div key={l}><dd className="figure text-3xl">{v}</dd><dt className="mt-1 text-sm text-muted">{l}</dt></div>)}
          </dl>
          {s.prs.length > 0 && (
            <div className="mt-8"><p className="font-display text-[26px] text-gold">{card.lines!.head}</p>
              <ul className="mt-1 space-y-1">{s.prs.slice(0, 4).map((r) => <li key={`${r.exercise_name}${r.metric}`}>{recordText(r)}</li>)}</ul></div>
          )}
          <NextTraining name={name} kind={kind} startedAt={about.startedAt} exercises={about.exercises} className="mt-8 border-t border-line pt-6" />
          {/* her panel is made for a dark block on a light page: here ground and ink are the other way round */}
          <div style={{ '--ground': '#F5F4F0' } as React.CSSProperties}><BellaMoment workoutId={about.id} /></div>
        </div>
        <div className="mt-10 grid gap-3">
          <button autoFocus onClick={() => ref.current?.close()} className="btn btn-primary min-h-14">{tx('How did it go?')}</button>
          <button onClick={() => setShare(true)} className="btn min-h-12 border border-line hover:border-ink">{tx('Share this training')}</button>
        </div>
      </div>
      {share && <ShareSheet card={card} workoutId={about.id} onClose={() => setShare(false)} />}
    </dialog>
  );
}

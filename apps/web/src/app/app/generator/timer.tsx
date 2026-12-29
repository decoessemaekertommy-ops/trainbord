'use client';
import { PauseIcon, PlayIcon } from '@/components/icons';
import { IconSwap, Odometer, TextMorph } from '@/components/motion';
import { exText } from '@/lib/i18n/exercises';
import { useT } from '@/lib/i18n';
import { type Options, type Session, timeline } from '@trainbord/core/generator';
import { useEffect, useMemo, useRef, useState } from 'react';
import { mmss } from '@/lib/generator';

// Giving the training: one step at a time, full screen, a countdown with beeps for the last three seconds.
// Strength sets have no clock: tap Done when the set is finished, the rest timer starts by itself.

export function Timer({ s, o, onClose }: { s: Session; o: Options; onClose: () => void }) {
  const tx = useT();
  const steps = useMemo(() => timeline(s, o), [s, o]);
  const [i, setI] = useState(0);
  const [left, setLeft] = useState<number | null>(steps[0]?.seconds ?? null);
  const [paused, setPaused] = useState(true);
  const [since, setSince] = useState(() => Date.now());   // for parts without a clock: the time so far
  const [elapsed, setElapsed] = useState(0);
  const audio = useRef<AudioContext | null>(null);
  const total = steps.reduce((a, x) => a + (x.seconds ?? x.est ?? 45), 0);
  const done = steps.slice(0, i).reduce((a, x) => a + (x.seconds ?? x.est ?? 45), 0);
  const step = steps[i], next = steps[i + 1];

  const beep = (f = 880, ms = 120) => {
    try {
      audio.current ??= new AudioContext();
      const c = audio.current, osc = c.createOscillator(), g = c.createGain();
      osc.frequency.value = f; g.gain.value = 0.15; osc.connect(g).connect(c.destination); osc.start(); osc.stop(c.currentTime + ms / 1000);
    } catch { /* no sound on this device */ }
  };
  const go = (k: number) => {
    if (k >= steps.length) { setPaused(true); setI(steps.length); return; }
    setI(Math.max(0, k)); setLeft(steps[Math.max(0, k)].seconds); setSince(Date.now()); setElapsed(0);
  };

  // count down; on zero the next step starts with a long beep
  useEffect(() => {
    if (paused || left == null || i >= steps.length) return;
    const t = setTimeout(() => {
      if (left <= 1) { beep(1320, 300); go(i + 1); }
      else { if (left <= 4) beep(); setLeft(left - 1); }
    }, 1000);
    return () => clearTimeout(t);
  });

  useEffect(() => {
    if (left != null || i >= steps.length) return;
    const t = setInterval(() => setElapsed(Math.floor((Date.now() - since) / 1000)), 1000);
    return () => clearInterval(t);
  }, [left, i, steps.length, since]);

  // keep the screen on while the timer runs
  useEffect(() => {
    let lock: { release: () => Promise<void> } | null = null;
    const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } };
    if (!paused) nav.wakeLock?.request('screen').then((l) => { lock = l; }).catch(() => {});
    return () => { lock?.release().catch(() => {}); };
  }, [paused]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === ' ') { e.preventDefault(); setPaused((p) => !p); }
      if (e.key === 'ArrowRight') go(i + 1);
      if (e.key === 'ArrowLeft') go(i - 1);
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });

  const finished = i >= steps.length;
  return (
    <div role="dialog" aria-modal="true" aria-label={tx('Timer')} className="fixed inset-0 z-50 flex flex-col bg-ink text-ground">
      <div className="flex items-center justify-between px-5 pt-[calc(env(safe-area-inset-top)+12px)]">
        <p className="text-sm text-ground/70">{finished ? tx('Done') : exText(step.part)} · {mmss(Math.max(0, total - done - (step?.seconds != null && left != null ? step.seconds - left : 0)))} {tx('left')}</p>
        <button onClick={() => (paused || finished || confirm(tx('Stop the timer?'))) && onClose()} className="grid size-10 place-items-center rounded-md text-ground/80 hover:bg-ground/10" aria-label={tx('Close timer')}>✕</button>
      </div>
      <div className="mx-5 mt-3 h-1 rounded-full bg-ground/15"><div className="h-full rounded-full bg-gold transition-[width]" style={{ width: `${(done / total) * 100}%` }} /></div>

      <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
        {finished ? (
          <>
            <p className="text-[clamp(40px,8vw,72px)] font-serif">{tx('Well done')}</p>
            <p className="mt-2 text-ground/70">{tx('The training is finished.')}</p>
            <button onClick={onClose} className="btn btn-volt mt-8">{tx('Close')}</button>
          </>
        ) : (
          <>
            <p className={`text-sm font-semibold ${step.rest ? 'text-ground/60' : 'text-gold'}`}>{step.rest ? tx('Rest') : tx('Work')}</p>
            <p className="mt-3 max-w-3xl font-serif text-[clamp(34px,7vw,72px)] leading-tight">{exText(step.name)}</p>
            <p className="mt-3 max-w-2xl text-lg text-ground/75">{exText(step.detail)}</p>
            {left != null
              ? <p aria-live="off" className="figure mt-8 text-[clamp(72px,18vw,168px)] leading-none tabular-nums"><Odometer still>{mmss(left)}</Odometer></p>
              : <>
                <p aria-live="off" className="figure mt-8 text-[clamp(56px,14vw,128px)] leading-none tabular-nums text-ground/80"><Odometer still>{mmss(elapsed)}</Odometer></p>
                <button onClick={() => { beep(1320, 200); go(i + 1); }} className="btn btn-volt mt-8 min-h-16 px-10 text-xl">{tx('Done')}</button>
              </>}
            {next && <p className="mt-8 text-sm text-ground/60">{tx('Next:')}{' '}{exText(next.name)}{next.seconds ? ` · ${mmss(next.seconds)}` : ''}</p>}
          </>
        )}
      </div>

      {!finished && (
        <div className="flex items-center justify-center gap-3 px-5 pb-[calc(env(safe-area-inset-bottom)+20px)]">
          <button onClick={() => go(i - 1)} disabled={i === 0} className="btn border border-ground/30 text-ground hover:bg-ground/10" aria-label={tx('Previous step')}>{tx('Back')}</button>
          {left != null && (
            <button onClick={() => { beep(660, 80); setPaused((p) => !p); }} className="btn btn-volt min-w-32"><IconSwap on={!paused} a={<PlayIcon size={18} />} b={<PauseIcon size={18} />} /><TextMorph>{paused ? (i === 0 && left === step.seconds ? tx('Start') : tx('Resume')) : tx('Pause')}</TextMorph></button>
          )}
          <button onClick={() => go(i + 1)} className="btn border border-ground/30 text-ground hover:bg-ground/10" aria-label={tx('Next step')}>{tx('Skip')}</button>
        </div>
      )}
    </div>
  );
}

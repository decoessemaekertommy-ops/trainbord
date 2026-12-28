'use client';
// The short video "How Trainbord works": one for people with a coach, one for people on their own, one for coaches. It is spoken in
// English, with subtitles for the Dutch and French app. It never starts by itself.
import { useEffect, useRef, useState } from 'react';
import { markGuideRead } from '@/components/getting-started';
import { useLang, useT } from '@/lib/i18n';
import { basePath } from '@/lib/supabase';

export type VideoFor = 'coached' | 'alone' | 'coach';
const FILE: Record<VideoFor, string> = { coached: 'with-coach', alone: 'on-your-own', coach: 'coach' };
const file = (who: VideoFor) => `${basePath}/video/${FILE[who]}`;

export function HowVideo({ who, play = false, onEnd }: { who: VideoFor; play?: boolean; onEnd?: () => void }) {
  const tx = useT(), lang = useLang();
  const ref = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);
  // only after a tap on a play button; when the browser refuses, the normal controls are there
  useEffect(() => {
    if (!play || !ref.current) return;
    const v = ref.current;
    v.play().catch(() => {});
    // whole on the screen, with the subtitles at the bottom; after the button that was tapped is gone from the page
    const id = setTimeout(() => v.scrollIntoView({ block: 'center', behavior: 'instant' }), 60);
    return () => clearTimeout(id);
  }, [play]);
  if (failed) return (
    <div role="alert">
      <p className="text-muted">{tx('The video could not be loaded. Check your connection and try again.')}</p>
      <button type="button" onClick={() => setFailed(false)} className="btn btn-quiet mt-3">{tx('Try again')}</button>
    </div>
  );
  return (
    <video key={`${who}-${lang}`} ref={ref} src={`${file(who)}.mp4`} poster={`${file(who)}.webp`} controls playsInline preload="none"
      aria-label={tx('How Trainbord works')} onError={() => setFailed(true)} onEnded={() => { markGuideRead(); onEnd?.(); }}
      className="mx-auto aspect-[9/16] max-h-[68vh] w-auto max-w-full rounded-lg bg-ink">
      {lang !== 'en' && <track kind="subtitles" src={`${file(who)}.${lang}.vtt`} srcLang={lang} label={lang === 'nl' ? 'Nederlands' : 'Français'} default />}
    </video>
  );
}

/** A line to open the video with, on the invitation page: seen before there is an account. */
export function HowVideoLink() {
  const tx = useT();
  const [open, setOpen] = useState(false);
  return (
    <div className="mb-6">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="min-h-11 text-left font-semibold underline underline-offset-4">
        {open ? tx('Close the video') : `${tx('See how Trainbord works')} (1:02)`}
      </button>
      {open && <div className="mt-3"><HowVideo who="coached" play /></div>}
    </div>
  );
}

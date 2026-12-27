'use client';
// The short video "How Trainbord works": one for people with a coach, one for people on their own. It is spoken in
// English, with subtitles for the Dutch and French app. It never starts by itself.
import { useEffect, useRef, useState } from 'react';
import { markGuideRead } from '@/components/getting-started';
import { useLang, useT } from '@/lib/i18n';
import { basePath, supabase } from '@/lib/supabase';

const file = (coached: boolean) => `${basePath}/video/${coached ? 'with-coach' : 'on-your-own'}`;
export const videoLength = (coached: boolean) => (coached ? '1:02' : '1:38');

export function HowVideo({ coached, play = false, onEnd }: { coached: boolean; play?: boolean; onEnd?: () => void }) {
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
    <video key={`${coached}-${lang}`} ref={ref} src={`${file(coached)}.mp4`} poster={`${file(coached)}.webp`} controls playsInline preload="none"
      aria-label={tx('How Trainbord works')} onError={() => setFailed(true)} onEnded={() => { markGuideRead(); onEnd?.(); }}
      className="mx-auto aspect-[9/16] max-h-[68vh] w-auto max-w-full rounded-lg bg-ink">
      {lang !== 'en' && <track kind="subtitles" src={`${file(coached)}.${lang}.vtt`} srcLang={lang} label={lang === 'nl' ? 'Nederlands' : 'Français'} default />}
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
        {open ? tx('Close the video') : `${tx('See how Trainbord works')} (${videoLength(true)})`}
      </button>
      {open && <div className="mt-3"><HowVideo coached play /></div>}
    </div>
  );
}

const NEW_DAYS = 30;
const seenKey = (uid: string) => `tb-video-seen:${uid}`;

/** The card on the home screen of someone with a new account. Watched or put away, it stays away, also on another phone. */
export function HowVideoCard({ coached }: { coached: boolean }) {
  const tx = useT();
  const [uid, setUid] = useState('');   // set once the card may show
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let live = true;
    supabase.auth.getSession().then(({ data }) => {
      const u = data.session?.user;
      if (!live || !u || u.user_metadata?.video_seen) return;
      try { if (localStorage.getItem(seenKey(u.id))) return; } catch {}
      if (Date.now() - new Date(u.created_at).getTime() > NEW_DAYS * 86_400_000) return;
      setUid(u.id);
    }).catch(() => {});
    return () => { live = false; };
  }, []);

  if (!uid) return null;
  const seen = () => {
    try { localStorage.setItem(seenKey(uid), '1'); } catch {}
    // offline this phone remembers it, and that is enough
    supabase.auth.updateUser({ data: { video_seen: true } }).catch(() => {});
  };
  return (
    <section aria-labelledby="h-video" className="mt-6 rounded-lg border border-gold bg-surface p-5">
      <div className="flex items-center gap-4">
        {!open && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`${file(coached)}.webp`} alt="" width={72} height={128} className="h-28 w-auto shrink-0 rounded-md" />
        )}
        <div className="min-w-0">
          <h2 id="h-video" className="text-[24px] leading-tight">{tx('See how Trainbord works')}</h2>
          <p className="mt-1 text-sm text-muted">{coached ? tx('A video of 1 minute. You find it again in Settings.') : tx('A video of a minute and a half. You find it again in Settings.')}</p>
          {!open && (
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={() => setOpen(true)} className="btn btn-primary min-h-11 px-4">{tx('Watch the video')}</button>
              <button type="button" onClick={() => { seen(); setUid(''); }} className="btn btn-quiet min-h-11 px-4">{tx('Later')}</button>
            </div>
          )}
        </div>
      </div>
      {open && (
        <div className="mt-4">
          <HowVideo coached={coached} play onEnd={seen} />
          <button type="button" onClick={() => { seen(); setUid(''); }} className="btn btn-quiet mt-4 w-full">{tx('Close')}</button>
        </div>
      )}
    </section>
  );
}

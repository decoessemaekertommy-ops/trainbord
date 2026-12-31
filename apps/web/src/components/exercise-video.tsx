'use client';
import { t as tr } from '@/lib/i18n';
import { basePath, supabase } from '@/lib/supabase';

export type Media = { video?: string; poster?: string } | null;

const OWN = 'exercise-videos/';   // filmed by ourselves and kept in Storage; the first ones came with the app
export const mediaUrl = (p: string) => (/^https?:/.test(p) ? p : p.startsWith(OWN) ? supabase.storage.from('exercise-videos').getPublicUrl(p.slice(OWN.length)).data.publicUrl : `${basePath}/${p.replace(/^\//, '')}`);

/** A demo video of the exercise, when there is one (more are coming). */
export function ExerciseVideo({ media, name }: { media: Media; name: string }) {
  if (!media?.video) return null;
  return (
    <video src={mediaUrl(media.video)} poster={media.poster ? mediaUrl(media.poster) : undefined} controls loop muted playsInline preload="metadata"
      aria-label={tr('Demo: {a}', { a: name })} className="mb-4 aspect-video w-full rounded-md bg-ink object-contain" />
  );
}

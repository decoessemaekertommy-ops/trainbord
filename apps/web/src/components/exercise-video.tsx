'use client';
import { t as tr } from '@/lib/i18n';
import { basePath } from '@/lib/supabase';

export type Media = { video?: string; poster?: string } | null;

/** A demo video of the exercise, when there is one (more are coming). */
export function ExerciseVideo({ media, name }: { media: Media; name: string }) {
  if (!media?.video) return null;
  const src = (p: string) => (/^https?:/.test(p) ? p : `${basePath}/${p.replace(/^\//, '')}`);
  return (
    <video src={src(media.video)} poster={media.poster ? src(media.poster) : undefined} controls loop muted playsInline preload="metadata"
      aria-label={tr('Demo: {a}', { a: name })} className="mb-4 aspect-video w-full rounded-md bg-ink object-cover" />
  );
}

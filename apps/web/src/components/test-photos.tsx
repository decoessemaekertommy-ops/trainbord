'use client';
// Photos with a test result: how far the client reaches, how they stand. Kept in a private bucket that only the client
// and their coach can open, through links that expire after an hour. Photos are made smaller in the browser first,
// which also drops the camera data (place, device) that a phone puts in a photo.
import { useEffect, useState } from 'react';
import { t as tr, useT } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';

const BUCKET = 'test-photos';
const MAX_PHOTOS = 4;
const SIDE = 1600;

/** Signed links for a set of photo paths, kept per path. */
export function useSigned(paths: string[]) {
  const [urls, setUrls] = useState<Record<string, string>>({});
  const key = paths.join('|');
  useEffect(() => {
    let live = true;
    const list = key ? key.split('|') : [];
    if (!list.length) return;
    supabase.storage.from(BUCKET).createSignedUrls(list, 3600).then(({ data }) => {
      if (!live) return;
      const m: Record<string, string> = {};
      for (const x of data ?? []) if (x.path && x.signedUrl) m[x.path] = x.signedUrl;
      setUrls(m);
    });
    return () => { live = false; };
  }, [key]);
  return urls;
}

/** A photo made smaller (longest side 1600 px) and without the camera data a phone puts in it. */
export async function shrink(file: File): Promise<Blob> {
  const img = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const k = Math.min(1, SIDE / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
  img.close();
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error(tr('no image')))), 'image/jpeg', 0.85));
}

/** The photos of one result, with adding and deleting. */
export function TestPhotos({ athleteId, resultId, photos, onChange }: { athleteId: string; resultId: string; photos: string[]; onChange: (p: string[]) => void }) {
  const tx = useT();
  const urls = useSigned(photos);
  const [state, setState] = useState('');
  const [big, setBig] = useState<string | null>(null);

  async function add(files: FileList | null) {
    const list = [...(files ?? [])].filter((f) => f.type.startsWith('image/')).slice(0, MAX_PHOTOS - photos.length);
    if (!list.length) return;
    setState(tx('Uploading…'));
    const added: string[] = [];
    for (const f of list) {
      let blob: Blob;
      try { blob = await shrink(f); } catch { setState(tx('This photo could not be read. Try a JPG or PNG.')); continue; }
      const path = `${athleteId}/${resultId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
      const { error } = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: 'image/jpeg' });
      if (error) { setState(tx('The photo was not uploaded. Try again.')); continue; }
      added.push(path);
    }
    if (!added.length) return;
    const next = [...photos, ...added];
    const { error } = await supabase.from('test_results').update({ photos: next }).eq('id', resultId);
    if (error) { await supabase.storage.from(BUCKET).remove(added); return setState(tx('The photo was not saved. Try again.')); }
    onChange(next); setState('');
  }
  async function remove(p: string) {
    if (!confirm(tx('Delete this photo?'))) return;
    const next = photos.filter((x) => x !== p);
    const { error } = await supabase.from('test_results').update({ photos: next }).eq('id', resultId);
    if (error) return setState(tx('The photo could not be deleted. Try again.'));
    await supabase.storage.from(BUCKET).remove([p]);
    onChange(next); setBig(null);
  }

  return (
    <div className="mt-2">
      <div className="flex flex-wrap items-center gap-2">
        {photos.map((p) => (
          <button key={p} type="button" onClick={() => setBig(p)} className="size-16 overflow-hidden rounded-md border border-line bg-ground" aria-label={tx('Open photo')}>
            {urls[p] && <img src={urls[p]} alt="" className="size-full object-cover" />}
          </button>
        ))}
        {photos.length < MAX_PHOTOS && (
          <label className="flex size-16 cursor-pointer flex-col items-center justify-center rounded-md border border-dashed border-line text-center text-[11px] font-semibold leading-tight text-muted hover:border-ink hover:text-ink">
            <span aria-hidden className="text-lg leading-none">+</span>{tx('Photo')}
            <input type="file" accept="image/jpeg,image/png,image/webp,image/heic" multiple className="sr-only" onChange={(e) => { add(e.target.files); e.target.value = ''; }} />
          </label>
        )}
      </div>
      {state && <p className="mt-1 text-xs text-muted" aria-live="polite">{state}</p>}
      {big && (
        <div role="dialog" aria-modal="true" aria-label={tx('Photo')} className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-black/85 p-4" onClick={() => setBig(null)}>
          {urls[big] && <img src={urls[big]} alt="" className="max-h-[80dvh] max-w-full rounded-md object-contain" />}
          <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
            <button type="button" onClick={() => setBig(null)} className="btn btn-primary">{tx('Close')}</button>
            <button type="button" onClick={() => remove(big)} className="btn btn-quiet bg-surface">{tx('Delete photo')}</button>
          </div>
        </div>
      )}
    </div>
  );
}

/** The first and the latest photo of a test next to each other. */
export function FirstVsLatest({ first, last, firstLabel, lastLabel }: { first: string; last: string; firstLabel: string; lastLabel: string }) {
  const tx = useT();
  const urls = useSigned([first, last]);
  return (
    <figure className="mt-4">
      <figcaption className="mb-2 text-sm font-semibold">{tx('First against latest')}</figcaption>
      <div className="grid grid-cols-2 gap-2">
        {[[first, firstLabel], [last, lastLabel]].map(([p, l]) => (
          <div key={p}>
            <div className="aspect-[3/4] overflow-hidden rounded-md border border-line bg-ground">{urls[p] && <img src={urls[p]} alt={l} className="size-full object-cover" />}</div>
            <p className="mt-1 text-xs text-muted">{l}</p>
          </div>
        ))}
      </div>
    </figure>
  );
}

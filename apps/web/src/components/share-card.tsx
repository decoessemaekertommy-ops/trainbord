'use client';
// Look at the picture first, then share it. On a phone the share sheet opens (Instagram, WhatsApp, save to photos);
// on a computer it is downloaded.
import { useEffect, useRef, useState } from 'react';
import { bellaNow } from '@trainbord/core/bella-level';
import { BellaFigure } from '@/components/bella-figure';
import { useDone } from '@/components/badges';
import { Modal } from '@/components/modal';
import { useBrand, useLook } from '@/lib/brand';
import { readLasting, writeLasting } from '@/lib/cache';
import { useT } from '@/lib/i18n';
import { giveFile } from '@/lib/program-download';
import { type ShareCard, type Shape, type Style, drawCard } from '@/lib/share-card';

const STYLES: [Style, string][] = [['dark', 'Black'], ['photo', 'Your photo'], ['light', 'Light'], ['colour', 'Colour']];
const SHAPES: [Shape, string][] = [['story', 'Story'], ['square', 'Square']];
const chip = 'min-h-11 rounded-md border border-line px-2 text-sm font-semibold aria-pressed:border-ink aria-pressed:bg-raised';

export function ShareSheet({ card, workoutId, onClose }: { card: ShareCard; workoutId?: string; onClose: () => void }) {
  const tx = useT(), done = useDone(), brand = useBrand(), look = useLook(brand), host = useRef<HTMLSpanElement>(null), file = useRef<HTMLInputElement>(null);
  const [kept] = useState(() => readLasting<{ style: Style; shape: Shape; bella: boolean | null }>('share-look'));   // the look of last time; a photo is asked again
  const [style, setStyle] = useState<Style>(kept && kept.style !== 'photo' ? kept.style : 'dark'), [shape, setShape] = useState<Shape>(kept?.shape ?? 'story');
  const [bellaOn, setBellaOn] = useState<boolean | null>(kept?.bella ?? null), [photo, setPhoto] = useState<ImageBitmap | null>(null);
  const [made, setMade] = useState<{ file: File; url: string; shape: Shape } | null>(null);
  const [state, setState] = useState('');
  const b = done ? bellaNow(done, workoutId) : null, level = b?.now.level, kg = b?.now.kg;
  const [slow, setSlow] = useState(false);   // no signal: do not wait for her weight
  useEffect(() => { const t = setTimeout(() => setSlow(true), 2500); return () => clearTimeout(t); }, []);
  const ready = level != null || slow, withBella = bellaOn ?? (brand?.bella !== false && style !== 'photo'), colours = JSON.stringify(look);
  useEffect(() => { writeLasting('share-look', { style, shape, bella: bellaOn }); }, [style, shape, bellaOn]);
  const last = useRef('');
  useEffect(() => () => { if (last.current) URL.revokeObjectURL(last.current); }, []);
  useEffect(() => {
    if (!ready) return;
    let live = true;
    const l = JSON.parse(colours) as typeof look;
    drawCard({ ...card, foot: brand?.only ? '' : card.foot }, { style, shape, photo, bella: withBella ? host.current?.querySelector('svg') ?? null : null,
      brand: brand && (brand.logo || brand.accent || brand.only) ? { name: brand.name, logo: brand.logo } : null, gold: l?.dark.gold ?? '#C5A267', ink: l?.light.goldInk ?? '#8A6A33', bellaMain: l?.bella.main ?? '#C9A66B', bellaEdge: l?.bella.edge ?? '#A88549' })
      .then((f) => { if (!live) return; if (last.current) URL.revokeObjectURL(last.current); last.current = URL.createObjectURL(f); setMade({ file: f, url: last.current, shape }); setState(''); })
      .catch(() => { if (live) setState(tx('The picture could not be made on this device.')); });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- drawn again when a choice changes
  }, [ready, level, brand, style, shape, withBella, photo, colours]);
  async function pick(f?: File) {
    if (!f) return;
    try { setPhoto(await createImageBitmap(f, { imageOrientation: 'from-image' })); setStyle('photo'); setState(''); } catch { setState(tx('This picture could not be used. Try another one.')); }
  }
  return (
    <Modal title={tx('Share this')} onClose={onClose}>
      <span ref={host} className="sr-only" aria-hidden="true"><BellaFigure mood="happy" level={level} kg={kg} size={120} /></span>
      <div className={`mx-auto overflow-hidden rounded-lg border border-line bg-raised ${(made?.shape ?? shape) === 'square' ? 'aspect-square max-h-[40dvh]' : 'aspect-[9/16] max-h-[46dvh]'}`}>
        {/* eslint-disable-next-line @next/next/no-img-element -- made on this device */}
        {made && <img src={made.url} alt={`${card.title}. ${card.big ? `${card.big.value} ${card.big.label}.` : ''} ${card.stats.map((s) => s.join(' ')).join(', ')}`} className="size-full object-contain" />}
      </div>
      <div role="group" aria-label={tx('Look')} className="mt-4 grid grid-cols-4 gap-2 max-[359px]:grid-cols-2">
        {STYLES.map(([k, l]) => <button key={k} type="button" aria-pressed={style === k} onClick={() => (k === 'photo' && (!photo || style === 'photo') ? file.current?.click() : setStyle(k))} className={chip}>{k === 'photo' && style === 'photo' ? tx('Other photo') : tx(l)}</button>)}
      </div>
      <input ref={file} type="file" accept="image/*" aria-label={tx('Your photo')} tabIndex={-1} className="sr-only" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ''; }} />
      <div className="mt-2 grid grid-cols-[1fr_1fr_auto] items-center gap-2">
        {SHAPES.map(([k, l]) => <button key={k} type="button" aria-pressed={shape === k} onClick={() => setShape(k)} className={chip}>{tx(l)}</button>)}
        <label className="flex min-h-11 items-center gap-2 pl-2 text-sm font-semibold"><input type="checkbox" checked={withBella} onChange={(e) => setBellaOn(e.target.checked)} />{tx('With Bella')}</label>
      </div>
      <p className="mt-3 text-center text-sm text-muted">{style === 'photo' ? tx('Your photo stays on this device until you share the picture yourself.') : tx('Only what you did is on it: no name, no body weight.')}</p>
      <button onClick={async () => { if (made && !(await giveFile(made.file))) setState(tx('Tap once more to share.')); }} disabled={!made} className="btn btn-primary mt-3 w-full">{made ? tx('Share or save') : tx('Making your picture…')}</button>
      <p className="mt-2 text-center text-sm text-muted" aria-live="polite">{state}</p>
    </Modal>
  );
}

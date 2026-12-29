'use client';
// Look at the picture first, then share it. On a phone the share sheet opens (Instagram, WhatsApp, save to photos);
// on a computer it is downloaded.
import { useEffect, useRef, useState } from 'react';
import { bellaNow } from '@trainbord/core/bella-level';
import { BellaFigure } from '@/components/bella-figure';
import { useDone } from '@/components/badges';
import { Modal } from '@/components/modal';
import { useBrand } from '@/lib/brand';
import { useT } from '@/lib/i18n';
import { giveFile } from '@/lib/program-download';
import { type ShareCard, drawCard } from '@/lib/share-card';

export function ShareSheet({ card, workoutId, onClose }: { card: ShareCard; workoutId?: string; onClose: () => void }) {
  const tx = useT(), done = useDone(), brand = useBrand(), host = useRef<HTMLSpanElement>(null);
  const [made, setMade] = useState<{ file: File; url: string } | null>(null);
  const [state, setState] = useState('');
  const b = done ? bellaNow(done, workoutId) : null, level = b?.now.level, kg = b?.now.kg;
  const [slow, setSlow] = useState(false);   // no signal: do not wait for her weight
  useEffect(() => { const t = setTimeout(() => setSlow(true), 2500); return () => clearTimeout(t); }, []);
  const ready = level != null || slow;
  useEffect(() => {
    if (!ready) return;
    let live = true, url = '';
    drawCard({ ...card, brand: brand ? { name: brand.name, logo: brand.logo } : null, gold: brand?.colours?.dark.gold }, host.current?.querySelector('svg') ?? null)
      .then((file) => { if (!live) return; url = URL.createObjectURL(file); setMade({ file, url }); })
      .catch(() => { if (live) setState(tx('The picture could not be made on this device.')); });
    return () => { live = false; if (url) URL.revokeObjectURL(url); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the card is made once per opening
  }, [ready, level, brand?.name]);
  return (
    <Modal title={tx('Share this')} onClose={onClose}>
      <span ref={host} className="sr-only" aria-hidden="true"><BellaFigure mood="happy" level={level} kg={kg} size={120} /></span>
      <div className="mx-auto aspect-[9/16] max-h-[62dvh] overflow-hidden rounded-lg bg-[#0B0B0B]">
        {/* eslint-disable-next-line @next/next/no-img-element -- made on this device */}
        {made && <img src={made.url} alt={`${card.title}. ${card.big ? `${card.big.value} ${card.big.label}.` : ''} ${card.stats.map((s) => s.join(' ')).join(', ')}`} className="size-full object-contain" />}
      </div>
      <p className="mt-3 text-center text-sm text-muted">{tx('Only what you did is on it: no name, no body weight.')}</p>
      <button onClick={async () => { if (made && !(await giveFile(made.file))) setState(tx('Tap once more to share.')); }} disabled={!made} className="btn btn-primary mt-4 w-full">{made ? tx('Share or save') : tx('Making your picture…')}</button>
      <p className="mt-2 text-center text-sm text-muted" aria-live="polite">{state}</p>
    </Modal>
  );
}

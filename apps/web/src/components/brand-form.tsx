'use client';
// For the admin of a company: the own logo and colour, seen by the team and by all clients.
import { useEffect, useState } from 'react';
import { BRAND_COLOURS, brandColours } from '@trainbord/core/brand';
import { BrandLogo } from '@/components/brand-logo';
import { Fold } from '@/components/fold';
import { refreshBrand } from '@/lib/brand';
import { useT } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';
import { toast } from '@/lib/toast';

const MAX = 90000;
/** Small enough to keep with the company: the longest side 320 px, smaller when needed. See-through parts stay see-through. */
async function small(file: File): Promise<string> {
  const img = await createImageBitmap(file);
  for (const side of [320, 240, 160, 110]) {
    const k = Math.min(1, side / Math.max(img.width, img.height)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    for (const [type, q] of [['image/png', 1], ['image/webp', 0.85]] as const) { const url = c.toDataURL(type, q); if (url.startsWith(`data:${type}`) && url.length <= MAX) return url; }
  }
  throw new Error('too big');
}

type Options = { logo: string | null; accent: string | null; only_own: boolean; bella_on: boolean };

export function BrandForm({ company, name }: { company: string; name: string }) {
  const tx = useT();
  const [d, setD] = useState<Options | null>(null);
  const [state, setState] = useState('');
  useEffect(() => {
    let live = true;
    supabase.from('companies').select('logo, accent, only_own, bella_on').eq('id', company).single().then(({ data }) => { if (live && data) setD(data); });
    return () => { live = false; };
  }, [company]);
  if (!d) return null;
  async function save(next: Options) {
    const was = d; setD(next); setState('');
    const { data, error } = await supabase.from('companies').update({ logo: next.logo, accent: next.accent, only_own: next.only_own, bella_on: next.bella_on }).eq('id', company).select('id');
    if (error || !data?.length) { setD(was); return setState(tx('Not saved. Try again.')); }
    refreshBrand(); toast(tx('Saved'));
  }
  async function pick(f?: File) {
    if (!f || !d) return;
    if (!/^image\/(png|jpeg|webp)$/.test(f.type)) return setState(tx('Choose a PNG, JPG or WebP picture.'));
    try { await save({ ...d, logo: await small(f) }); } catch { setState(tx('This picture could not be used. Try another one.')); }
  }
  const own = d.accent && !BRAND_COLOURS.some((c) => c.hex.toLowerCase() === d.accent!.toLowerCase());
  const colours = d.accent ? brandColours(d.accent) : null;
  return (
    <div className="mt-8">
      <Fold label="Your own logo and colour" sub={d.logo || d.accent || d.only_own ? tx('Your team and your clients see this look') : tx('Give the app the look of your company')}>
        <div className="rounded-lg border border-line bg-surface p-5"><h2 className="text-[26px]">{tx('Your own logo and colour')}</h2>
        <p className="text-sm text-muted">{tx('Your team and your clients see this look')}.</p>
        <div className="grid gap-6 pt-4 sm:grid-cols-2">
          <div>
            <p className="font-semibold">{tx('Logo')}</p>
            <p className="text-sm text-muted">{tx('It stands on black, so a light or gold logo works best.')}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <label className="btn btn-quiet cursor-pointer focus-within:border-ink">{d.logo ? tx('Another logo') : tx('Choose a logo')}
                <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ''; }} /></label>
              {d.logo && <button type="button" onClick={() => save({ ...d, logo: null })} className="btn btn-quiet">{tx('Remove logo')}</button>}
            </div>
            <p className="mt-6 font-semibold">{tx('Colour')}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2" role="group" aria-label={tx('Colour')}>
              {BRAND_COLOURS.map((c, i) => {
                const on = i ? d.accent?.toLowerCase() === c.hex.toLowerCase() : !d.accent;   // the first one is Trainbord's own
                return <button key={c.hex} type="button" aria-pressed={on} aria-label={tx(c.name)} title={tx(c.name)} onClick={() => save({ ...d, accent: i ? c.hex : null })}
                  className="size-10 rounded-full border-4 border-surface outline outline-1 outline-line aria-pressed:outline-2 aria-pressed:outline-ink" style={{ background: c.hex }} />;
              })}
              <label className={`relative grid h-10 cursor-pointer place-items-center rounded-full border px-4 text-sm font-semibold ${own ? 'border-ink' : 'border-line'}`}>
                {tx('Own colour')}<input type="color" key={d.accent ?? ''} defaultValue={d.accent ?? '#C5A267'} onBlur={(e) => { if (e.target.value.toLowerCase() !== (d.accent ?? '#C5A267').toLowerCase()) save({ ...d, accent: e.target.value }); }} className="absolute inset-0 size-full cursor-pointer opacity-0" aria-label={tx('Own colour')} />
              </label>
            </div>
            <p className="mt-2 text-sm text-muted">{tx('Too light or too dark to read? Then the app adjusts it a little.')}</p>
          </div>
          <div data-theme="dark" className="flex min-h-44 flex-col justify-between rounded-lg bg-surface p-5 text-ink" style={colours ? { boxShadow: `inset 0 14px 30px -20px ${colours.dark.gold}` } : undefined}>
            <BrandLogo brand={{ id: company, name, logo: d.logo, accent: d.accent, colours, only: d.only_own }} />
            <span className="font-display text-[28px]" style={{ color: colours?.dark.gold ?? 'var(--gold)' }}>{tx('This is how it looks')}</span>
          </div>
        </div>
        <div className="mt-6 space-y-4 border-t border-line pt-5">
          <label className="flex gap-3"><input type="checkbox" className="mt-1" checked={d.only_own} onChange={(e) => save({ ...d, only_own: e.target.checked })} />
            <span><span className="block font-semibold">{tx('Show only our name')}</span><span className="block text-sm text-muted">{tx('Trainbord disappears from the top of the app, from the pictures people share and from the PDFs. It stays where the law or the phone asks for it: privacy, accounts and the name of the phone app.')}</span></span></label>
          <label className="flex gap-3"><input type="checkbox" className="mt-1" checked={d.bella_on} onChange={(e) => save({ ...d, bella_on: e.target.checked })} />
            <span><span className="block font-semibold">{tx('Bella in the corner of the screen')}</span><span className="block text-sm text-muted">{tx('She takes your colour. Off: people find her under Settings, as help.')}</span></span></label>
        </div>
        <p className="mt-3 text-sm text-danger" role="alert">{state}</p></div>
      </Fold>
    </div>
  );
}

'use client';
// "Make your Bella": everybody puts together their own. She changes at once in the picture; saving puts her everywhere in the app.
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { BELLA_BELLS, BELLA_EXTRAS, BELLA_EYES, BELLA_HEADS, BELLA_MAINS, type BellaLook, anyLook, bellaName } from '@trainbord/core/bella-look';
import { bellaNow } from '@trainbord/core/bella-level';
import { useDone } from '@/components/badges';
import { BellaFigure, type Mood } from '@/components/bella-figure';
import { stepBack } from '@/lib/back';
import { saveBellaLook, useBellaLook } from '@/lib/bella-look';
import { useT } from '@/lib/i18n';
import { useRole } from '@/lib/role';
import { toast } from '@/lib/toast';

const chip = 'min-h-11 rounded-md border border-line bg-surface px-4 text-sm font-semibold aria-pressed:border-ink aria-pressed:bg-raised';
const dot = 'size-11 rounded-full border-4 border-surface outline outline-1 outline-line aria-pressed:outline-2 aria-pressed:outline-ink';
const MAIN = ['Champagne', 'Copper', 'Coral', 'Pink', 'Lilac', 'Blue', 'Turquoise', 'Green', 'Yellow', 'Silver'], BELL = ['Black', 'Cream', 'Burgundy', 'Dark green', 'Night blue', 'Purple', 'Terracotta', 'Grey'];

export default function BellaPage() {
  const saved = useBellaLook();
  return <Maker key={JSON.stringify(saved)} saved={saved} />;
}

function Maker({ saved }: { saved: BellaLook }) {
  const tx = useT(), router = useRouter(), coach = useRole() === 'coach', done = useDone();
  const [l, setL] = useState<BellaLook>(saved), [name, setName] = useState(saved.name ?? ''), [mood, setMood] = useState<Mood>('hello'), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const b = done && !coach ? bellaNow(done) : null;
  const set = (p: Partial<BellaLook>) => { setL((x) => ({ ...x, ...p })); setMood((m) => (m === 'happy' ? 'hello' : 'happy')); };
  async function save() {
    setBusy(true); setError('');
    const ok = await saveBellaLook({ ...l, name });
    setBusy(false);
    if (!ok) return setError(tx('Not saved. Try again.'));
    toast(tx('Your Bella is saved.'));
    if (!stepBack()) router.push('/app');
  }
  const row = (title: string, body: React.ReactNode) => <div role="group" aria-label={title}><p className="mb-2 font-semibold">{title}</p><div className="flex flex-wrap gap-2">{body}</div></div>;
  return (
    <div className="max-w-4xl">
      <title>{tx('Make your Bella')}</title>
      <h1 className="text-[clamp(36px,5vw,56px)]">{tx('Make your Bella')}</h1>
      <p className="mt-1 text-muted">{tx('She trains along with you and gets stronger every time. Give her a look of her own.')}</p>
      <div className="mt-6 grid gap-6 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:items-start">
        <div className="sticky top-[calc(env(safe-area-inset-top)+4.5rem)] z-10 md:top-6"><div data-theme="dark" className="edge-light flex items-center justify-center gap-4 rounded-lg bg-surface p-4 text-ink md:flex-col md:p-8">
          <BellaFigure look={l} mood={mood} level={b?.now.level} kg={b?.now.kg} size={150} className="md:h-64 md:w-auto" />
          <div className="min-w-0 md:text-center"><p className="font-display text-[28px] leading-tight break-words">{bellaName(name) || 'Bella'}</p>{b && <p className="text-sm text-muted">{b.now.kg} kg</p>}
            <button type="button" onClick={() => { setL(anyLook(Math.random, l.name)); setMood('happy'); }} className="mt-2 min-h-10 text-sm font-semibold underline underline-offset-4">{tx('Surprise me')}</button></div>
        </div></div>
        <div className="space-y-6">
          <label className="block"><span className="mb-2 block font-semibold">{tx('Her name')}</span>
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={14} placeholder="Bella" autoComplete="off" className="field w-full max-w-60" />
            <span className="mt-1 block text-sm text-muted">{tx('Up to 14 letters. This is what she is called in your app.')}</span></label>
          {row(tx('Colour of her handle and arms'), BELLA_MAINS.map((c, i) => <button key={c} type="button" aria-pressed={(l.main ?? '') === (i ? c : '') || l.main === c} aria-label={i ? tx(MAIN[i]) : tx('Colour of the app')} title={i ? tx(MAIN[i]) : tx('Colour of the app')} onClick={() => set({ main: i ? c : undefined })} className={dot} style={{ background: i ? c : 'var(--bella,#C9A66B)' }} />))}
          {row(tx('Colour of the kettlebell'), BELLA_BELLS.map((c, i) => <button key={c} type="button" aria-pressed={(l.bell ?? BELLA_BELLS[0]) === c} aria-label={tx(BELL[i])} title={tx(BELL[i])} onClick={() => set({ bell: i ? c : undefined })} className={dot} style={{ background: c }} />))}
          {row(tx('On her head'), BELLA_HEADS.map(([k, n]) => <button key={n} type="button" aria-pressed={l.head === k} onClick={() => set({ head: k })} className={chip}>{tx(n)}</button>))}
          {row(tx('Something extra'), BELLA_EXTRAS.map(([k, n]) => <button key={n} type="button" aria-pressed={l.extra === k} onClick={() => set({ extra: k })} className={chip}>{tx(n)}</button>))}
          {row(tx('Eyes'), BELLA_EYES.map(([k, n]) => <button key={n} type="button" aria-pressed={l.eyes === k} onClick={() => set({ eyes: k })} className={chip}>{tx(n)}</button>))}
          <label className="flex min-h-11 items-center gap-3 font-semibold"><input type="checkbox" checked={!!l.blush} onChange={(e) => set({ blush: e.target.checked })} />{tx('Rosy cheeks')}</label>
          <div className="flex flex-wrap items-center gap-3 border-t border-line pt-5">
            <button type="button" onClick={save} disabled={busy} className="btn btn-primary min-h-12 max-sm:w-full">{busy ? tx('Saving…') : tx('Save my Bella')}</button>
            <button type="button" onClick={() => { setL({}); setName(''); setMood('hello'); }} className="btn btn-quiet max-sm:w-full">{tx('Back to the standard one')}</button>
          </div>
          {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        </div>
      </div>
    </div>
  );
}

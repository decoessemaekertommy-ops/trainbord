'use client';
import { useT } from '@/lib/i18n';
import { Photo } from '@/components/photo';
import { WeekLanes } from '@/components/product-ui';

export function LoginAside() {
  const tx = useT();
  return (
      <aside data-theme="dark" className="relative hidden flex-col justify-end overflow-hidden bg-ground p-12 text-ink lg:flex" aria-hidden="true">
      <div className="absolute inset-x-0 top-0 h-[55%]"><Photo name="spinning" alt="" sizes="50vw" position="center 55%" eager /></div>
      <div className="absolute inset-x-0 top-[35%] h-[20%] bg-gradient-to-b from-transparent to-[var(--ground)]" />
      <p className="figure relative text-[120px] text-ember">93.5<span className="ml-2 text-3xl text-muted">{tx('kg')}</span></p>
      <p className="relative mt-3 text-muted">{tx('Estimated 1RM, bench press. Recorded the moment the set was logged.')}</p>
      <div className="relative mt-12"><WeekLanes compact /></div>
    </aside>
  );
}

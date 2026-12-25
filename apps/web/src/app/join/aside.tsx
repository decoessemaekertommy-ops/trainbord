'use client';
import { useT } from '@/lib/i18n';

export function JoinAside() {
  const tx = useT();
  return (
      <aside data-theme="dark" className="hidden flex-col justify-end gap-6 bg-ground p-12 text-ink lg:flex" aria-hidden="true">
        {[[tx('Your sessions'), tx('Everything your coach plans for you, with the time and how long it takes.')],
          [tx('Your program'), 'The block you are in and what is next.'],
          [tx('Your coach'), tx('Messages and a short weekly check-in, in one place.')]].map(([t, s]) => (
          <div key={t} className="border-l-2 border-ember pl-5">
            <p className="figure text-3xl">{tx(t)}</p>
            <p className="mt-1 text-muted">{tx(s)}</p>
          </div>
        ))}
      </aside>
  );
}

'use client';
import { useT } from '@/lib/i18n';
// In the rail (and in Settings on a phone): which company you work in, and coach view or your own training.
import { useRouter } from 'next/navigation';
import { pickCompany, setView, useCompanies, useView } from '@/lib/company';

export function CompanySwitcher({ dark = false }: { dark?: boolean }) {
  const tx = useT();
  const { list, current } = useCompanies();
  const isCoach = !!list?.some((c) => c.is_coach);
  const view = useView();
  const router = useRouter();
  if (!isCoach) return null;
  const field = `w-full rounded-md border border-line bg-raised px-3 py-2 text-sm ${dark ? 'text-ink' : ''}`;
  return (
    <div className="grid gap-3 text-sm">
      {list && list.length > 1 && view === 'coach' && (
        <label className="block">
          <span className="mb-1 block text-muted">{tx('Working in')}</span>
          <select value={current?.company_id ?? ''} onChange={(e) => { pickCompany(e.target.value); router.push('/app'); }} className={field}>
            {list.map((c) => <option key={c.company_id} value={c.company_id}>{c.name}{c.is_admin ? tx(' (admin)') : ''}</option>)}
          </select>
        </label>
      )}
      <div role="group" aria-label={tx('View')} className="grid grid-cols-2 rounded-md border border-line p-0.5">
        {(['coach', 'athlete'] as const).map((v) => (
          <button key={v} type="button" aria-pressed={view === v} onClick={() => { setView(v); router.push('/app'); }}
            className="min-h-9 rounded-[5px] px-2 text-muted aria-pressed:bg-raised aria-pressed:font-semibold aria-pressed:text-ink">
            {v === 'coach' ? tx('Coach') : tx('My training')}
          </button>
        ))}
      </div>
    </div>
  );
}

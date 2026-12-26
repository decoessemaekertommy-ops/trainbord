'use client';
// The regression (easier) and progression (harder) of an exercise, side by side. Nothing for a warm-up or a rest.
import { easierHarder } from '@trainbord/core/easier-harder';
import { useT } from '@/lib/i18n';
import { exText } from '@/lib/i18n/exercises';

export function EasierHarder({ name, own }: { name: string; own?: { e?: string | null; h?: string | null } | null }) {
  const tx = useT(), s = easierHarder(name, own);
  if (!s) return null;
  return (
    <dl className="mt-4 grid gap-2 sm:grid-cols-2">
      <div className="rounded-md bg-raised p-3"><dt className="text-sm font-semibold">{tx('Regression (easier)')}</dt><dd className="mt-1 text-sm">{exText(s.easier)}</dd></div>
      <div className="rounded-md bg-raised p-3"><dt className="text-sm font-semibold">{tx('Progression (harder)')}</dt><dd className="mt-1 text-sm">{exText(s.harder)}</dd></div>
    </dl>
  );
}

'use client';
// Under a generated program, for somebody who trains on their own: keep it without starting it. It is then under "My programs".
import { useT } from '@/lib/i18n';
export function SaveLater({ busy, disabled, onSave }: { busy: boolean; disabled: boolean; onSave: () => void }) {
  const tx = useT();
  return <button type="button" onClick={onSave} disabled={busy || disabled} className="btn mt-4 border border-ground/30 text-ground hover:bg-ground/10">{tx('Save for later')}</button>;
}

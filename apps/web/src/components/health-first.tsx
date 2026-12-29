'use client';
import { useEffect, useState } from 'react';
import { HealthScreening } from '@/components/health-screening';
import { Modal } from '@/components/modal';
import { type HealthAsk, healthOk, onHealthAsk } from '@/lib/health-first';
import { useT } from '@/lib/i18n';

/** Shows the health check when a start asks for it (lib/health-first.ts). One of these stands in the layout. */
export function HealthFirst() {
  const tx = useT(), [ask, setAsk] = useState<HealthAsk | null>(null);
  useEffect(() => { onHealthAsk(setAsk); return () => onHealthAsk(null); }, []);
  if (!ask) return null;
  const end = (ok: boolean) => { setAsk(null); ask.done(ok); };
  return (
    <Modal title="First the health check" onClose={() => end(false)}>
      <p className="mb-5 max-w-[60ch] text-muted">{tx('You train without a coach, so we ask this once before your first program. It takes a minute. Answer honestly.')}</p>
      <HealthScreening athleteId={ask.athlete} initial={ask.screening} next alone onSaved={(s) => { if (healthOk(s)) end(true); }} />
    </Modal>
  );
}

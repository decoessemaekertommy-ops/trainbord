'use client';
import { useState } from 'react';
import { friendly } from '@/lib/errors';
import { inApp, provider } from '@/lib/health';
import { useT } from '@/lib/i18n';
import { giveFile, programFile } from '@/lib/program-download';

/** "Download as PDF" for a program: as it is written, or with the dates of the person who follows it. */
export function DownloadProgram({ planId, assignment, minutes, className = 'btn btn-quiet min-h-9 px-3 text-sm' }: {
  planId: string; assignment?: Parameters<typeof programFile>[1]; minutes?: number | null; className?: string;
}) {
  const tx = useT();
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState<File | null>(null);   // made, but the phone asks for another tap before it opens its share sheet
  const [error, setError] = useState('');
  async function go() {
    setError('');
    if (ready) { await giveFile(ready); setReady(null); return; }
    // the Android app cannot save a file by itself yet
    if (inApp() && provider() === 'health_connect') return setError(tx('Open Trainbord in the browser of your phone to download a program.'));
    setBusy(true);
    try { const f = await programFile(planId, assignment, minutes); if (!(await giveFile(f))) setReady(f); }
    catch (e) { setError(friendly(e)); }
    setBusy(false);
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-3 print:hidden">
      <button type="button" onClick={go} disabled={busy} className={className}>{busy ? tx('Making the PDF…') : ready ? tx('PDF is ready: open it') : tx('Download as PDF')}</button>
      {error && <span role="alert" className="text-sm text-danger">{error}</span>}
    </span>
  );
}

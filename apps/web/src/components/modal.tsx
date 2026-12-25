'use client';
import { useT } from '@/lib/i18n';
import { useEffect, useRef } from 'react';
import { XIcon } from '@/components/icons';

/** Native <dialog> with a title bar; closes on Esc, the close button or ref.close(). */
export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const tx = useT();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} onClose={onClose} aria-label={tx(title)}
      className="m-auto max-h-[92dvh] w-[min(640px,calc(100vw-24px))] rounded-lg border border-line bg-surface p-0 text-ink backdrop:bg-black/60">
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-surface px-5 py-3">
        <h2 className="text-2xl">{tx(title)}</h2>
        <button onClick={() => ref.current?.close()} className="grid size-9 place-items-center rounded-md text-muted hover:bg-raised" aria-label={tx('Close')}><XIcon size={18} /></button>
      </div>
      <div className="p-5">{children}</div>
    </dialog>
  );
}

'use client';
import { useT } from '@/lib/i18n';
// A password field with an eye button to show or hide what you typed.
import { useState } from 'react';

export function PasswordInput({ className = 'field', ...input }: Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'>) {
  const tx = useT();
  const [show, setShow] = useState(false);
  return (
    <span className="relative block" data-field-wrap>
      <input {...input} type={show ? 'text' : 'password'} autoCapitalize="none" autoCorrect="off" spellCheck={false} className={`${className} pr-12`} />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? tx('Hide password') : tx('Show password')}
        aria-pressed={show}
        title={show ? tx('Hide password') : tx('Show password')}
        className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-md text-muted hover:text-ink focus-visible:text-ink"
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
          <circle cx="12" cy="12" r="3" />
          {/* the strike is drawn through the eye */}
          <path d="M3 3l18 18" pathLength={1} strokeDasharray="1 2" className="transition-[stroke-dashoffset] duration-300" style={{ strokeDashoffset: show ? 0 : 1.1 }} />
        </svg>
      </button>
    </span>
  );
}

'use client';
// The submit button of every form. While the form's action runs it is disabled and shows a spinner (aria-busy),
// so a form cannot be sent twice; when the action ends, with or without an error, it works again.
// `busy` covers forms that track their own request (onSubmit handlers). The global guard in <UxHelpers> also drops
// a second submit that arrives before the button has re-rendered (a double click, Enter held down).
import { TextMorph } from '@/components/motion';
import { useEffect, useRef } from 'react';
import { useFormStatus } from 'react-dom';

export function SubmitButton({ busy, disabled, children, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { busy?: boolean }) {
  const { pending } = useFormStatus();
  const on = pending || !!busy;
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const form = ref.current?.form;
    if (!form) return;
    if (on) form.dataset.busy = '1'; else delete form.dataset.busy;
  }, [on]);
  return (
    <button ref={ref} type="submit" {...rest} disabled={disabled || on} aria-busy={on || undefined}>
      {typeof children === 'string' ? <TextMorph>{children}</TextMorph> : children}
    </button>
  );
}

'use client';
import { t as tr, useT } from '@/lib/i18n';
// App-wide behaviour that every page gets without code of its own (mounted once, in the root layout):
//  - fields are checked when the person leaves them, with the message under the field (never before they typed)
//  - a form cannot be sent twice (see also <SubmitButton>)
//  - on a phone, the focused field stays visible when the keyboard opens
//  - the theme follows the device when the person chose "Same as device"
//  - toasts: paused while hovered, focused or touched, dismissable
import { useEffect, useRef, useState } from 'react';
import { applyTheme, readTheme } from '@/lib/theme';
import { TOAST_EVENT, type Toast } from '@/lib/toast';
import { XIcon } from '@/components/icons';

type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
const isField = (el: EventTarget | null): el is Field =>
  el instanceof HTMLInputElement || el instanceof HTMLSelectElement || el instanceof HTMLTextAreaElement;
const SKIP = new Set(['hidden', 'submit', 'button', 'reset', 'checkbox', 'radio', 'file', 'range', 'color']);

/** One clear sentence per kind of problem, the same everywhere in the app. */
function messageFor(el: Field): string {
  const v = el.validity;
  if (el.dataset.error) return el.dataset.error;
  const type = el instanceof HTMLInputElement ? el.type : '';
  if (v.valueMissing) return type === 'email' ? tr('Enter your e-mail address.') : type === 'password' ? tr('Enter a password.') : el instanceof HTMLSelectElement ? tr('Choose one.') : tr('Fill this in.');
  if (v.typeMismatch) return type === 'email' ? 'Enter an e-mail address like name@example.com.' : type === 'url' ? tr('Enter a web address that starts with https://.') : tr('This does not have the right format.');
  if (v.tooShort) return tr('Use at least {a} characters (now {b}).', { a: (el as HTMLInputElement).minLength, b: el.value.length });
  if (v.tooLong) return tr('Use at most {a} characters.', { a: (el as HTMLInputElement).maxLength });
  if (v.badInput) return type === 'date' || type === 'time' ? tr('Enter a complete date or time.') : tr('Enter a number.');
  if (v.rangeUnderflow) return tr('Use {a} or more.', { a: (el as HTMLInputElement).min });
  if (v.rangeOverflow) return tr('Use {a} or less.', { a: (el as HTMLInputElement).max });
  if (v.stepMismatch) return tr('Use steps of {a}.', { a: (el as HTMLInputElement).step });
  if (v.patternMismatch) return el.title || tr('This does not have the right format.');
  return el.validationMessage;
}

function errorNode(el: Field) {
  const id = el.dataset.errId || (el.dataset.errId = `fe-${Math.random().toString(36).slice(2, 9)}`);
  return { id, node: document.getElementById(id) };
}

/** Shows or clears the message for one field. The message sits right after the field (inside its label when it has one). */
function check(el: Field) {
  if (!el.willValidate || SKIP.has((el as HTMLInputElement).type)) return;
  const { id, node } = errorNode(el);
  const describedBy = (el.getAttribute('aria-describedby') ?? '').split(' ').filter((x) => x && x !== id);
  if (el.validity.valid) {   // validity, not checkValidity(): that fires 'invalid' again and would loop
    el.removeAttribute('aria-invalid');
    node?.remove();
    if (describedBy.length) el.setAttribute('aria-describedby', describedBy.join(' ')); else el.removeAttribute('aria-describedby');
    return;
  }
  el.setAttribute('aria-invalid', 'true');
  el.setAttribute('aria-describedby', [...describedBy, id].join(' '));
  const p = node ?? Object.assign(document.createElement('span'), { id, className: 'field-error' });
  p.textContent = messageFor(el);
  p.dataset.for = id;
  if (!node) {
    // a field placed straight in a grid or flex row: the message takes a full row of its own instead of a cell
    const at = el.closest<HTMLElement>('[data-field-wrap]') ?? el;   // e.g. a password field with its show button
    const parent = at.parentElement, d = parent ? getComputedStyle(parent).display : '';
    if (!at.closest('label') && /grid|flex/.test(d)) { p.style.gridColumn = '1 / -1'; p.style.flexBasis = '100%'; }
    at.insertAdjacentElement('afterend', p);
  }
}

function useFieldChecks() {
  useEffect(() => {
    const touched = new WeakSet<Field>();
    const onInput = (e: Event) => {
      if (!isField(e.target)) return;
      touched.add(e.target);
      if (e.target.getAttribute('aria-invalid') === 'true') check(e.target);   // clear as soon as it is right again
    };
    const onLeave = (e: FocusEvent) => { if (isField(e.target) && touched.has(e.target)) check(e.target); };
    // a submit with problems: the browser points at the first one; show every message
    const onInvalid = (e: Event) => { if (isField(e.target)) { touched.add(e.target); check(e.target); } };
    // a form that was sent is empty again on purpose: no complaint about that
    const onReset = (e: Event) => {
      for (const el of Array.from((e.target as HTMLFormElement).elements)) if (isField(el)) {
        touched.delete(el); el.removeAttribute('aria-invalid'); const { id, node } = errorNode(el); node?.remove();
        const rest = (el.getAttribute('aria-describedby') ?? '').split(' ').filter((x) => x && x !== id); if (rest.length) el.setAttribute('aria-describedby', rest.join(' ')); else el.removeAttribute('aria-describedby');
      }
    };
    // messages of fields that left the page go with them
    const sweep = () => document.querySelectorAll<HTMLElement>('.field-error').forEach((n) => {
      if (!document.querySelector(`[data-err-id="${n.id}"]`)) n.remove();
    });
    const t = window.setInterval(sweep, 4000);
    document.addEventListener('input', onInput, true);
    document.addEventListener('change', onInput, true);
    document.addEventListener('reset', onReset, true);
    document.addEventListener('focusout', onLeave, true);
    document.addEventListener('invalid', onInvalid, true);
    return () => {
      window.clearInterval(t);
      document.removeEventListener('input', onInput, true);
      document.removeEventListener('change', onInput, true);
      document.removeEventListener('reset', onReset, true);
      document.removeEventListener('focusout', onLeave, true);
      document.removeEventListener('invalid', onInvalid, true);
    };
  }, []);
}

/** A second submit of the same form while the first is still running, or within a moment of it, is dropped. */
function useSubmitGuard() {
  useEffect(() => {
    const last = new WeakMap<HTMLFormElement, number>();
    const onSubmit = (e: SubmitEvent) => {
      const f = e.target as HTMLFormElement;
      const now = Date.now();
      if (f.dataset.busy === '1' || now - (last.get(f) ?? 0) < 700) { e.preventDefault(); e.stopImmediatePropagation(); return; }
      last.set(f, now);
    };
    document.addEventListener('submit', onSubmit, true);
    return () => document.removeEventListener('submit', onSubmit, true);
  }, []);
}

/**
 * Enter in a one-line field that is not in a form (these save when you leave them, like a program's name): leave the
 * field, which saves it. Fields with their own Enter handling (search boxes, chat) are left alone; textareas never react.
 */
function useEnterToCommit() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target;
      if (e.key !== 'Enter' || e.defaultPrevented || e.isComposing || !(el instanceof HTMLInputElement) || el.form) return;
      if (SKIP.has(el.type) || el.getAttribute('role') === 'combobox' || el.list) return;
      el.blur();
    };
    document.addEventListener('keydown', onKey);   // bubble: after React's own handlers
    return () => document.removeEventListener('keydown', onKey);
  }, []);
}

/** On a phone, keep the focused field in view when the keyboard opens or the field is near the bottom. */
function useKeyboardVisibility() {
  useEffect(() => {
    if (!matchMedia('(pointer: coarse)').matches) return;
    const vv = window.visualViewport;
    const show = () => {
      const el = document.activeElement;
      if (!isField(el)) return;
      const r = el.getBoundingClientRect(), h = vv?.height ?? window.innerHeight;
      if (r.bottom > h - 12 || r.top < 64) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    };
    const onFocus = (e: FocusEvent) => { if (isField(e.target)) window.setTimeout(show, 300); };
    document.addEventListener('focusin', onFocus);
    vv?.addEventListener('resize', show);
    return () => { document.removeEventListener('focusin', onFocus); vv?.removeEventListener('resize', show); };
  }, []);
}

/** "Same as device": follow the device when it switches between light and dark. */
function useSystemTheme() {
  useEffect(() => {
    const mq = matchMedia('(prefers-color-scheme: dark)');
    const on = () => { if (readTheme() === 'system') applyTheme('system'); };
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
}

/** Edge glow: tells the card under the mouse or finger where the light is. */
function useEdgeGlow() {
  useEffect(() => {
    let lit: HTMLElement | null = null;
    const off = () => { lit?.removeAttribute('data-glow'); lit = null; };
    const on = (e: PointerEvent) => {
      const el = e.target instanceof Element ? e.target.closest<HTMLElement>('.glow') : null;
      if (el !== lit) { off(); lit = el; el?.setAttribute('data-glow', ''); }
      if (!el) return;
      const r = el.getBoundingClientRect(); el.style.setProperty('--gx', `${Math.round(e.clientX - r.left)}px`); el.style.setProperty('--gy', `${Math.round(e.clientY - r.top)}px`);
    };
    const up = (e: PointerEvent) => { if (e.pointerType !== 'mouse') window.setTimeout(off, 350); };   // a finger leaves: the light fades
    document.addEventListener('pointermove', on, { passive: true }); document.addEventListener('pointerdown', on, { passive: true });
    document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up); document.documentElement.addEventListener('pointerleave', off);
    return () => { document.removeEventListener('pointermove', on); document.removeEventListener('pointerdown', on); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up); document.documentElement.removeEventListener('pointerleave', off); };
  }, []);
}

export function UxHelpers() {
  useEdgeGlow();
  useFieldChecks();
  useSubmitGuard();
  useEnterToCommit();
  useKeyboardVisibility();
  useSystemTheme();
  return <Toaster />;
}

// ── toasts ─────────────────────────────────────────────────────────────────────────────────────────────────────────
function Toaster() {
  const [list, setList] = useState<Toast[]>([]);
  useEffect(() => {
    const on = (e: Event) => setList((l) => [...l.slice(-2), (e as CustomEvent<Toast>).detail]);   // at most 3 at once
    window.addEventListener(TOAST_EVENT, on);
    return () => window.removeEventListener(TOAST_EVENT, on);
  }, []);
  const close = (id: number) => setList((l) => l.filter((t) => t.id !== id));
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-[60] flex flex-col items-center gap-2 px-4 lg:bottom-6 lg:items-end lg:px-6">
      {list.map((t) => <ToastItem key={t.id} t={t} onClose={() => close(t.id)} />)}
    </div>
  );
}

function ToastItem({ t, onClose }: { t: Toast; onClose: () => void }) {
  const tx = useT();
  // the timer counts down only while nothing holds the toast (hover, keyboard focus or a finger on it)
  const left = useRef(t.ms);
  const holds = useRef(new Set<string>());
  const timer = useRef<number | undefined>(undefined);
  const started = useRef(0);
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });
  const run = () => { started.current = Date.now(); timer.current = window.setTimeout(() => close.current(), left.current); };
  const hold = (why: string) => {
    if (!holds.current.size && timer.current !== undefined) { window.clearTimeout(timer.current); timer.current = undefined; left.current = Math.max(1200, left.current - (Date.now() - started.current)); }
    holds.current.add(why);
  };
  const release = (why: string) => { holds.current.delete(why); if (!holds.current.size && timer.current === undefined) run(); };
  useEffect(() => { run(); return () => window.clearTimeout(timer.current); }, []);

  return (
    <div role={t.kind === 'error' ? 'alert' : 'status'}
      onMouseEnter={() => hold('hover')} onMouseLeave={() => release('hover')}
      onFocus={() => hold('focus')} onBlur={() => release('focus')}
      onTouchStart={() => hold('touch')} onTouchEnd={() => window.setTimeout(() => release('touch'), 1500)}
      className={`pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-lg border bg-surface py-3 pl-4 pr-1 text-sm text-ink shadow-lg ${t.kind === 'error' ? 'border-danger' : 'border-line'}`}>
      <span aria-hidden="true" className={`mt-1.5 size-2 shrink-0 rounded-full ${t.kind === 'error' ? 'bg-danger' : t.kind === 'success' ? 'bg-turf' : 'bg-muted'}`} />
      <p className="min-w-0 flex-1 py-0.5">{tx(t.text)}</p>
      <button type="button" onClick={onClose} aria-label={tx('Dismiss')} className="-my-1 grid size-9 shrink-0 place-items-center rounded-md text-muted hover:text-ink"><XIcon /></button>
    </div>
  );
}

'use client';
import { LANGS, type Lang, setLang, useLang, useT } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';

/** Save the choice on this device and, when signed in, in the profile (so a new phone starts in the same language). */
export async function chooseLang(l: Lang) {
  setLang(l);
  const { data } = await supabase.auth.getSession();
  if (data.session) await supabase.from('profiles').update({ locale: l }).eq('id', data.session.user.id);
}

/** Nederlands · English · Français as three buttons, or as a small menu for a page header. */
export function LanguagePicker({ compact = false }: { compact?: boolean }) {
  const lang = useLang();
  const tx = useT();
  if (compact) {
    return (
      <label className="relative inline-flex items-center text-sm text-muted">
        <span className="sr-only">{tx('Language')}</span>
        <select value={lang} onChange={(e) => { void chooseLang(e.target.value as Lang); }}
          className="min-h-9 cursor-pointer appearance-none rounded-md bg-transparent px-2 font-medium uppercase hover:text-ink">
          {LANGS.map((o) => <option key={o.v} value={o.v}>{o.v.toUpperCase()}</option>)}
        </select>
      </label>
    );
  }
  return (
    <div role="radiogroup" aria-label={tx('Language')} className="grid max-w-md grid-cols-3 gap-2">
      {LANGS.map((o) => (
        <label key={o.v} lang={o.v} className="flex min-h-12 cursor-pointer items-center justify-center rounded-md border border-line bg-surface px-2 text-center text-sm font-semibold has-checked:border-ink has-checked:bg-raised has-focus-visible:ring-2 has-focus-visible:ring-ink">
          <input type="radio" name="lang" value={o.v} checked={lang === o.v} onChange={() => { void chooseLang(o.v); }} className="sr-only" />{o.l}
        </label>
      ))}
    </div>
  );
}

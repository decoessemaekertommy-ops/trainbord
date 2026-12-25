import { t } from '@/lib/i18n';
// What a person reads when something fails: never a database, network or code message.
// Errors the app throws itself are written for people and pass through; anything technical becomes a plain sentence.
const TECHNICAL = /violates|relation |column |function |constraint|duplicate key|null value|syntax|permission denied|jwt|pgrst|postgres|sql|uuid|undefined|cannot read|is not a function|unexpected token|json|schema|rpc|42\d{3}|23\d{3}|P0001|stack/i;
const OFFLINE = /failed to fetch|networkerror|network request failed|load failed|fetch failed|timeout/i;

export function friendly(e: unknown, fallback = 'That did not work. Try again in a moment.'): string {
  const m = e instanceof Error ? e.message : typeof e === 'string' ? e : (e as { message?: string } | null)?.message ?? '';
  if (!m) return t(fallback);
  if (OFFLINE.test(m)) return t('No connection. Check your internet and try again.');
  if (TECHNICAL.test(m) || m.length > 240) return t(fallback);
  return t(m);
}

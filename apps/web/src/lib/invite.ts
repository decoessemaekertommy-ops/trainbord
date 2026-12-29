'use client';
import { forgetRecent } from '@/lib/cache';
import { t as tr } from '@/lib/i18n';
import { basePath, supabase } from './supabase';
import { friendly } from '@/lib/errors';
import { toast } from '@/lib/toast';

const KEY = 'trainbord.invite';

export const inviteUrl = (token: string) => `${location.origin}${basePath}/join/?t=${token}`;

/** Remember the token across sign-up and e-mail confirmation (the confirmation link may land elsewhere). */
export function rememberInvite(token: string) {
  try { localStorage.setItem(KEY, token); } catch {}
}

export function pendingInvite(): string | null {
  try { return localStorage.getItem(KEY); } catch { return null; }
}

/** Accept an invite for the signed-in user. Returns an error message, or '' on success. */
export async function acceptInvite(token: string): Promise<string> {
  const { error } = await supabase.rpc('accept_coach_invite', { p_token: token });
  if (!error) for (const k of ['alone', 'my-links', 'my-coaching']) forgetRecent(k);
  // a used or unknown token will never work: forget it either way, except on network trouble
  if (!error || !/fetch|network/i.test(error.message)) {
    try { localStorage.removeItem(KEY); } catch {}
  }
  return error ? friendly(error, tr('The invite could not be accepted. Ask your coach for a new link.')) : '';
}

// ---- company codes and invite links ----------------------------------------------------------------
const CODE_KEY = 'trainbord.code';

/** The link a coach shares: opening it signs you up (or in) and joins you to their company. */
export const codeUrl = (code: string) => `${location.origin}${basePath}/join/?c=${encodeURIComponent(code)}`;

export function rememberCode(code: string) {
  try { localStorage.setItem(CODE_KEY, code); } catch {}
}
export function pendingCode(): string | null {
  try { return localStorage.getItem(CODE_KEY); } catch { return null; }
}
export function forgetCode() {
  try { localStorage.removeItem(CODE_KEY); } catch {}
}

export type Joined = { company_id: string; company: string; coach: string; client_id: string; joined: boolean; team?: boolean; role?: 'coach' | 'admin' };

/** Join the company behind a coach code or invite code. Returns what was joined, or an error message. */
export async function redeemCode(code: string): Promise<{ ok: Joined } | { error: string }> {
  const { data, error } = await supabase.rpc('redeem_code', { p_code: code.trim() });
  if (error) {
    if (/fetch|network/i.test(error.message)) return { error: tr('No connection. Check your internet and try again.') };
    forgetCode();
    return { error: friendly(error, tr('The code could not be checked. Try again.')) };
  }
  forgetCode();
  const r = data as unknown as Joined & { error?: string };
  return r.error ? { error: r.error } : { ok: r };
}

/** Share a link with the phone's share sheet where there is one, else copy it. Returns what happened. */
/** Shares a link (the phone's share sheet) or copies it, and says so in a toast. */
export async function shareLink(url: string, title: string): Promise<'shared' | 'copied' | 'failed'> {
  try {
    if (navigator.share) { await navigator.share({ title, text: title, url }); return 'shared'; }
  } catch (e) { if ((e as Error).name === 'AbortError') return 'failed'; }
  try { await navigator.clipboard.writeText(url); toast(tr('Link copied. Paste it in a message, an e-mail or your bio.')); return 'copied'; }
  catch { toast(tr('The link could not be copied. Select it and copy it yourself.'), 'error'); return 'failed'; }
}

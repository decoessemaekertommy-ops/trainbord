'use client';
import { basePath, supabase } from './supabase';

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
  // a used or unknown token will never work: forget it either way, except on network trouble
  if (!error || !/fetch|network/i.test(error.message)) {
    try { localStorage.removeItem(KEY); } catch {}
  }
  return error ? error.message : '';
}

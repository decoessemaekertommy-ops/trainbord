'use client';
import { shareLink } from '@/lib/invite';
import { t as tr } from '@/lib/i18n';
import { friendly } from '@/lib/errors';
import { basePath, supabase } from '@/lib/supabase';

const KEY = 'trainbord.buddy';
export const rememberBuddy = (t: string) => { try { localStorage.setItem(KEY, t); } catch { /* the link still works */ } };
export const pendingBuddy = (): string | null => { try { return localStorage.getItem(KEY); } catch { return null; } };
export const forgetBuddy = () => { try { localStorage.removeItem(KEY); } catch { /* nothing kept */ } };

/** Makes a link and opens the share sheet. Returns an error to show, or ''. */
export async function inviteBuddy(plan?: { id: string; title: string }): Promise<string> {
  const { data, error } = await supabase.rpc('create_buddy_invite', plan ? { p_plan: plan.id } : {});
  if (error) return friendly(error);
  await shareLink(`${location.origin}${basePath}/join/?b=${data}`, plan ? tr('Train along with me? I do "{p}" on Trainbord.', { p: plan.title }) : tr('Train along with me on Trainbord?'));
  return '';
}

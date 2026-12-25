'use client';
// Minors and their parents. The database decides what is allowed (see the guardian_consent migration);
// this only shows the state and makes the link a parent opens.
import { t as tr } from '@/lib/i18n';
import { basePath, supabase } from './supabase';

export type GuardianStatus = {
  birth_date: string | null; age: number | null; minor: boolean; under13: boolean;
  account_ok: boolean; health_ok: boolean;
  consent: { guardian_name: string; relation: string; granted_at: string; health: boolean } | null;
  pending: { hint: string; expires_at: string } | null;
};

export async function guardianStatus(): Promise<GuardianStatus | null> {
  const { data } = await supabase.rpc('my_guardian_status');
  return (data as unknown as GuardianStatus) ?? null;
}

export const parentUrl = (token: string) => `${location.origin}${basePath}/parent/?t=${token}`;

export async function makeParentLink(): Promise<{ url: string } | { error: string }> {
  const { data, error } = await supabase.rpc('request_guardian_consent');
  if (error || !data) return { error: error?.message.includes('5 links') ? error.message : tr('The link could not be made. Try again.') };
  return { url: parentUrl((data as { token: string }).token) };
}

/** A save refused because a parent has not agreed yet. */
export const needsParent = (e: { message?: string } | null | undefined) => !!e?.message?.includes('parent_consent_needed');

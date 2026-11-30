'use server';
import { refresh } from 'next/cache';
import { requireUser } from '@/lib/supabase/server';

export type AddState = { error?: string; added?: string } | undefined;

export async function addAthlete(_: AddState, form: FormData): Promise<AddState> {
  const first = String(form.get('first_name') ?? '').trim();
  const last = String(form.get('last_name') ?? '').trim();
  const email = String(form.get('email') ?? '').trim();
  if (!first) return { error: 'Enter a first name.' };
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { error: 'That e-mail address does not look right.' };
  const { db } = await requireUser();
  const { error } = await db.rpc('create_coached_athlete', { p_first_name: first, p_last_name: last, p_email: email });
  if (error) return { error: 'The athlete could not be saved. Try again.' };
  refresh();
  return { added: first };
}

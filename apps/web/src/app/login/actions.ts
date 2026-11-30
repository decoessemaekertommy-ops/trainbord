'use server';
import { redirect } from 'next/navigation';
import { supabase } from '@/lib/supabase/server';

export type AuthState = { error?: string; sent?: string } | undefined;

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim();

export async function signIn(_: AuthState, form: FormData): Promise<AuthState> {
  const db = await supabase();
  const { error } = await db.auth.signInWithPassword({ email: str(form, 'email'), password: String(form.get('password') ?? '') });
  if (error) return { error: error.code === 'email_not_confirmed' ? 'Confirm your e-mail address first. The link is in your inbox.' : 'That e-mail address and password do not match.' };
  redirect('/app');
}

export async function signUp(_: AuthState, form: FormData): Promise<AuthState> {
  const email = str(form, 'email'), firstName = str(form, 'first_name');
  const password = String(form.get('password') ?? '');
  if (!firstName) return { error: 'Enter your first name.' };
  if (password.length < 10) return { error: 'Use a password of at least 10 characters.' };
  const db = await supabase();
  const { data, error } = await db.auth.signUp({
    email,
    password,
    options: {
      data: { first_name: firstName, role: form.get('role') === 'athlete' ? 'athlete' : 'coach' },
      emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/confirm`,
    },
  });
  if (error) return { error: error.code === 'weak_password' ? 'This password is too easy to guess or appeared in a data breach. Choose another.' : error.message };
  if (data.session) redirect('/app');
  return { sent: email };
}

export async function signOut() {
  const db = await supabase();
  await db.auth.signOut();
  redirect('/login');
}

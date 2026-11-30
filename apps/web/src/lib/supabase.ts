'use client';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@trainbord/db';

export const supabase = createClient<Database>(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
);

export const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';

/** Current user id; the /app layout only renders pages once a session exists. */
export async function userId() {
  const { data } = await supabase.auth.getSession();
  return data.session!.user.id;
}

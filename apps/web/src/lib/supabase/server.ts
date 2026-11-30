import 'server-only';
import { createServerClient } from '@supabase/ssr';
import type { Database } from '@trainbord/db';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

export async function supabase() {
  const store = await cookies();
  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => store.getAll(),
        setAll: (list) => {
          // shortcut: Server Components cannot set cookies; proxy.ts refreshes the session instead
          try { list.forEach(({ name, value, options }) => store.set(name, value, options)); } catch {}
        },
      },
    },
  );
}

/** Signed-in user or a redirect to /login. Always verified with Supabase Auth (getUser), never trusted from the cookie alone. */
export async function requireUser() {
  const db = await supabase();
  const { data } = await db.auth.getUser();
  if (!data.user) redirect('/login');
  return { db, user: data.user };
}

import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

// Keeps the Supabase session fresh and sends signed-out visitors of /app to /login.
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const db = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (list) => {
          list.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );
  const { data } = await db.auth.getUser();
  const path = request.nextUrl.pathname;
  if (!data.user && path.startsWith('/app')) return NextResponse.redirect(new URL('/login', request.url));
  if (data.user && path === '/login') return NextResponse.redirect(new URL('/app', request.url));
  return response;
}

export const config = { matcher: ['/app/:path*', '/login'] };

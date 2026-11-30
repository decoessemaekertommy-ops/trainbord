import type { EmailOtpType } from '@supabase/supabase-js';
import { NextResponse, type NextRequest } from 'next/server';
import { supabase } from '@/lib/supabase/server';

// Target of the confirmation link in the sign-up e-mail.
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const token_hash = url.searchParams.get('token_hash');
  const type = url.searchParams.get('type') as EmailOtpType | null;
  const code = url.searchParams.get('code');
  const db = await supabase();
  const { error } = token_hash && type
    ? await db.auth.verifyOtp({ token_hash, type })
    : code ? await db.auth.exchangeCodeForSession(code) : { error: true };
  return NextResponse.redirect(new URL(error ? '/login?error=link' : '/app', url.origin));
}

import type { EmailOtpType } from '@supabase/supabase-js';
import { NextResponse, type NextRequest } from 'next/server';
import { userDb } from '@/lib/supabase/server';

export async function GET(req: NextRequest) {
  const query = req.nextUrl.searchParams;
  const code = query.get('code');
  const tokenHash = query.get('token_hash');
  const type = query.get('type') as EmailOtpType | null;
  const next = type === 'recovery' ? '/portal/password' : '/portal';
  const db = await userDb();
  const { error } = code
    ? await db.auth.exchangeCodeForSession(code)
    : tokenHash && type
      ? await db.auth.verifyOtp({ token_hash: tokenHash, type })
      : { error: new Error('Missing confirmation code.') };

  return NextResponse.redirect(new URL(error ? '/login?expired=1' : next, req.nextUrl.origin));
}

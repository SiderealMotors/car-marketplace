import type { EmailOtpType } from '@supabase/supabase-js';
import { NextResponse, type NextRequest } from 'next/server';
import { userDb } from '@/lib/supabase/server';

// Where the links in sign-up and reset emails land.
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams, code = q.get('code'), hash = q.get('token_hash'), type = q.get('type') as EmailOtpType | null;
  const next = q.get('next') === '/portal/password' || type === 'recovery' ? '/portal/password' : '/portal';
  const db = await userDb();
  const { error } = code ? await db.auth.exchangeCodeForSession(code) : hash && type ? await db.auth.verifyOtp({ token_hash: hash, type }) : { error: new Error('missing') };
  return NextResponse.redirect(new URL(error ? '/login?expired=1' : next, req.nextUrl.origin));
}

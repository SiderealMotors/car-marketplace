import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { SUPABASE_KEY, SUPABASE_URL, connected } from '@/lib/supabase/env';

// Keeps dealers logged in by refreshing their session.
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  if (!connected) return response;
  const db = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookieOptions: { secure: process.env.NODE_ENV === 'production' },
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: list => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  await db.auth.getUser();
  return response;
}
export const config = { matcher: ['/portal/:path*', '/admin/:path*', '/login', '/auth/:path*'] };

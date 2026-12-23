import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { SUPABASE_KEY, SUPABASE_URL, connected } from './env';
import type { Dealer } from '../types';

// For public pages: no login, so it can only ever see what the public can see.
export const publicDb = () => createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });

// For signed-in pages: acts as the person who is logged in.
export async function userDb() {
  const jar = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookieOptions: { secure: process.env.NODE_ENV === 'production' },
    cookies: {
      getAll: () => jar.getAll(),
      setAll: list => { try { list.forEach(({ name, value, options }) => jar.set(name, value, options)); } catch { /* pages can't set cookies; proxy.ts refreshes them */ } },
    },
  });
}

export async function requireUser() {
  if (!connected) redirect('/dealers');
  const db = await userDb();
  const { data: { user } } = await db.auth.getUser();
  if (!user) redirect('/login');
  return { db, user };
}

export async function requireDealer() {
  const { db, user } = await requireUser();
  const { data } = await db.from('dealers').select('id,name,omvic,city,status').eq('owner', user.id).maybeSingle<Dealer>();
  if (!data) redirect('/portal/join');
  return { db, user, dealer: data };
}

export async function isAdmin() {
  const { db, user } = await requireUser();
  const { data } = await db.from('admins').select('user_id').eq('user_id', user.id).maybeSingle();
  return { db, user, admin: !!data };
}

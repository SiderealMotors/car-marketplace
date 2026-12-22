import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Foot, Top } from '@/components/Chrome';
import { LoginForm } from '@/components/LoginForm';
import { connected } from '@/lib/supabase/env';
import { userDb } from '@/lib/supabase/server';
export const metadata: Metadata = { title: 'Log in', robots: { index: false } };

export default async function Login({ searchParams }: { searchParams: Promise<{ new?: string; expired?: string }> }) {
  if (!connected) redirect('/dealers');
  const { data: { user } } = await (await userDb()).auth.getUser();
  if (user) redirect('/portal');
  const q = await searchParams;
  return <><Top><Link href="/">Cars for sale</Link></Top><main className="wrap page"><LoginForm start={q.new ? 'up' : 'in'} notice={q.expired ? 'That link has expired or was opened in a different browser. Log in, or ask for a new one.' : undefined} /></main><Foot /></>;
}

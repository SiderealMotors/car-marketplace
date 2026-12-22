'use server';
import { revalidatePath } from 'next/cache';
import { notFound } from 'next/navigation';
import { isAdmin } from '@/lib/supabase/server';
const text = (f: FormData, k: string) => String(f.get(k) ?? '');
async function gate() { const { db, admin } = await isAdmin(); if (!admin) notFound(); return db; }
const check = (r: { error: { message: string } | null }) => { if (r.error) throw new Error(r.error.message); };

export async function setDealer(f: FormData) {
  const db = await gate(), status = text(f, 'status');
  if (!['approved', 'suspended', 'pending'].includes(status)) return;
  check(await db.from('dealers').update({ status }).eq('id', text(f, 'id'))); revalidatePath('/admin');
}
export async function setReport(f: FormData) {
  const db = await gate(), status = text(f, 'status');
  if (!['open', 'asked', 'closed'].includes(status)) return;
  check(await db.from('reports').update({ status }).eq('id', text(f, 'id'))); revalidatePath('/admin');
}
export async function setHidden(f: FormData) {
  const db = await gate(), hide = text(f, 'hide') === '1';
  check(await db.from('cars').update({ status: hide ? 'hidden' : 'live' }).eq('id', text(f, 'car')).eq('status', hide ? 'live' : 'hidden')); revalidatePath('/admin');
}

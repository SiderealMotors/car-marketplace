'use server';
import { publicDb } from '@/lib/supabase/server';
import { connected } from '@/lib/supabase/env';
import { tellDealer } from '@/lib/notify';

export type FormState = { ok: boolean; message: string } | null;
const text = (f: FormData, k: string) => String(f.get(k) ?? '').trim();
const uuid = /^[0-9a-f-]{36}$/i;
// Messages written by our own database rules are safe to show. Anything else is not.
const say = (e: { code?: string; message: string }) => { if (e.code === 'P0001') return e.message; console.error(e.code, e.message); return 'Something went wrong. Please try again.'; };

export async function requestVisit(_: FormState, f: FormData): Promise<FormState> {
  if (!connected) return { ok: false, message: 'This is a sample car, so there is no dealer to ask yet.' };
  if (text(f, 'website')) return { ok: true, message: 'Sent.' };
  const car = text(f, 'car'), day = text(f, 'day');
  if (!uuid.test(car)) return { ok: false, message: 'This car is no longer listed.' };
  if (!/^\d{4}-\d\d-\d\d$/.test(day)) return { ok: false, message: 'Pick a day.' };
  if (!text(f, 'part')) return { ok: false, message: 'Pick a time of day.' };
  const { data, error } = await publicDb().rpc('request_visit', { car, name: text(f, 'name'), contact: text(f, 'contact'), day, part: text(f, 'part'), message: text(f, 'message') });
  if (error) return { ok: false, message: say(error) };
  await tellDealer(data as string);
  return { ok: true, message: 'Sent. The dealer will contact you to confirm the time.' };
}

export async function reportPrice(_: FormState, f: FormData): Promise<FormState> {
  if (!connected) return { ok: false, message: 'This is a sample car, so there is nothing to report.' };
  if (text(f, 'website')) return { ok: true, message: 'Thank you.' };
  const car = text(f, 'car'), quoted = Number(text(f, 'quoted').replace(/[^\d.]/g, ''));
  if (!uuid.test(car)) return { ok: false, message: 'This car is no longer listed.' };
  if (!quoted) return { ok: false, message: 'Add the price you were quoted.' };
  const { error } = await publicDb().rpc('report_price', { car, quoted: Math.round(quoted), contact: text(f, 'contact'), note: text(f, 'note') });
  return error ? { ok: false, message: say(error) } : { ok: true, message: 'Thank you. We will look into it and follow up.' };
}

export async function addView(id: string) {
  if (connected && uuid.test(id)) await publicDb().rpc('add_view', { car: id });
}

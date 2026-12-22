import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { SUPABASE_URL } from './supabase/env';
import { site, siteUrl } from './site';

// Emails the dealer about a new visit request. Does nothing unless all three settings exist.
export async function tellDealer(requestId: string) {
  const { RESEND_API_KEY, EMAIL_FROM, SUPABASE_SECRET_KEY } = process.env;
  if (!RESEND_API_KEY || !EMAIL_FROM || !SUPABASE_SECRET_KEY) return;
  try {
    const db = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
    const { data: r } = await db.from('requests').select('name,day,part,dealer_id,cars(year,make,model)').eq('id', requestId).single();
    if (!r) return;
    const { data: d } = await db.from('dealer_private').select('email').eq('dealer_id', r.dealer_id).single();
    if (!d) return;
    const car = r.cars as unknown as { year: number; make: string; model: string };
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: EMAIL_FROM, to: d.email, subject: `Visit request: ${car.year} ${car.make} ${car.model}`, text: `${r.name} would like to see the ${car.year} ${car.make} ${car.model} on ${r.day}, ${r.part.toLowerCase()}.\n\nConfirm or decline: ${siteUrl}/portal\n\n${site.name}` }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) console.error('Dealer email failed', res.status);
  } catch (e) { console.error('Dealer email failed', e instanceof Error ? e.message : ''); }
}

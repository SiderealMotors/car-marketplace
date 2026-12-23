import { redirect } from 'next/navigation';
import { DealerTop } from '@/components/DealerTop';
import { JoinForm } from '@/components/PortalForms';
import { requireUser } from '@/lib/supabase/server';
export default async function Join() {
  const { db, user } = await requireUser();
  const { data: d } = await db.from('dealers').select('id,name,omvic,city,status').eq('owner', user.id).maybeSingle();
  if (d && d.status !== 'pending') redirect('/portal');
  const { data: p } = d ? await db.from('dealer_private').select('phone,postal_code').eq('dealer_id', d.id).maybeSingle() : { data: null };
  return <><DealerTop /><main className="wrap page" style={{ gap: 24 }}><div><h1>Tell us about your dealership</h1><p className="soft" style={{ marginTop: 10, maxWidth: 560 }}>We check the registration number against OMVIC&rsquo;s public record before your first car goes live.</p></div><JoinForm was={{ name: d?.name, omvic: d?.omvic, city: d?.city, phone: p?.phone, postalCode: p?.postal_code }} /></main></>;
}

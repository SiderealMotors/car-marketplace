import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { DealerTop } from '@/components/DealerTop';
import { DealerSettingsForm } from '@/components/PortalForms';
import { requireDealer } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Dealership settings', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function DealerSettings() {
  const { db, dealer, user } = await requireDealer();
  const [privateDetails, admin] = await Promise.all([
    db.from('dealer_private').select('phone,postal_code').eq('dealer_id', dealer.id).maybeSingle(),
    db.from('admins').select('user_id').eq('user_id', user.id).maybeSingle(),
  ]);
  if (privateDetails.error || admin.error) throw new Error(privateDetails.error?.message ?? admin.error?.message);
  if (!privateDetails.data) notFound();

  return <><DealerTop admin={!!admin.data} /><main className="wrap page">
    <div className="stack" style={{ maxWidth: 700 }}><p className="soft">DEALER WORKSPACE</p><h1>Dealership settings</h1><p className="soft">Keep your public market location and private buyer contact number up to date. Your registered business name and OMVIC number stay locked after approval.</p><div className="row"><span className="tag">{dealer.status === 'approved' ? 'Approved' : dealer.status === 'pending' ? 'Under review' : 'Suspended'}</span><span className="soft">{dealer.name} · OMVIC {dealer.omvic}</span></div></div>
    <DealerSettingsForm city={dealer.city} phone={privateDetails.data.phone} postalCode={privateDetails.data.postal_code} />
    <p><Link href="/portal">Back to dealer dashboard</Link></p>
  </main></>;
}

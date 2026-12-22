import Link from 'next/link';
import { DealerTop } from '@/components/DealerTop';
import { VinForm } from '@/components/PortalForms';
import { requireDealer } from '@/lib/supabase/server';
export default async function NewCar() {
  await requireDealer();
  return <><DealerTop /><main className="wrap page" style={{ gap: 24 }}><div><h1>Enter the VIN</h1><p className="soft" style={{ marginTop: 10, maxWidth: 560 }}>It&rsquo;s on the dash by the windshield, or on the driver&rsquo;s door frame. We fill in what we can.</p></div><VinForm /><p><Link href="/portal">Back</Link></p></main></>;
}

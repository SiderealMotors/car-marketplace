import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CarEditor } from '@/components/CarEditor';
import { DealerTop } from '@/components/DealerTop';
import { requireDealer } from '@/lib/supabase/server';
import type { Car } from '@/lib/types';
export default async function EditCar({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ vin?: string }> }) {
  const { db, dealer } = await requireDealer(), { id } = await params, { vin } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { data } = await db.from('cars').select('*').eq('id', id).eq('dealer_id', dealer.id).maybeSingle<Car>();
  if (!data) notFound();
  const car = { ...data, finance_apr: data.finance_apr === null ? null : Number(data.finance_apr) };
  return <><DealerTop /><main className="wrap page" style={{ gap: 20 }}><p><Link href="/portal">Your cars</Link></p><CarEditor key={car.id} start={car} dealer={dealer.id} approved={dealer.status === 'approved'} vin={vin} /></main></>;
}

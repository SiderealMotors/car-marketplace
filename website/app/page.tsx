import Link from 'next/link';
import { Foot, Top } from '@/components/Chrome';
import { DealerBand, PriceAnatomy } from '@/components/HomeSections';
import { Search } from '@/components/Search';
import { isDemoInventory, liveCars } from '@/lib/cars';
import { connected } from '@/lib/supabase/env';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const cars = await liveCars();
  const example = cars.find(car => car.photos.length && car.cash_price) ?? cars[0];
  return (
    <>
      <Top><Link href="/cars">Browse cars</Link><Link href="/dealers">For dealers</Link>{connected && <Link href="/login">Log in</Link>}<Link className="btn" href="/dealers">List your cars</Link></Top>
      <main>
        <Search cars={cars} demoInventory={isDemoInventory(cars)} />
        <PriceAnatomy car={example} />
        <DealerBand connected={connected} />
      </main>
      <Foot credit={!connected} />
    </>
  );
}

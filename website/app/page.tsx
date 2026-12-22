import Link from 'next/link';
import { Foot, Top } from '@/components/Chrome';
import { Search } from '@/components/Search';
import { liveCars } from '@/lib/cars';
import { connected } from '@/lib/supabase/env';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const cars = await liveCars();
  return (
    <div className="dark" style={{ minHeight: '100vh' }}>
      <Top><Link href="/cars">Browse cars</Link><Link href="/dealers">For dealers</Link></Top>
      <main><Search cars={cars} /></main>
      <Foot dark credit={!connected} />
    </div>
  );
}

import Link from 'next/link';
import { Foot, Top } from '@/components/Chrome';
import { Search } from '@/components/Search';
import { liveCars } from '@/lib/cars';
import { site } from '@/lib/site';
import { connected } from '@/lib/supabase/env';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const cars = await liveCars();
  return (
    <div className="dark" style={{ minHeight: '100vh' }}>
      <Top><Link href="/dealers">For dealers</Link></Top>
      <main>{cars.length ? <Search cars={cars} /> : (
        <div className="wrap page"><h1>{site.tagline}</h1><p className="soft" style={{ fontSize: 18, maxWidth: 560 }}>The first cars are being added now. Every one will show its full cash price, with dealer fees included.</p><p><Link className="btn" href="/dealers">I&rsquo;m a dealer</Link></p></div>
      )}</main>
      <Foot dark credit={!connected} />
    </div>
  );
}

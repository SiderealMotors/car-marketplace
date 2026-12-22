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
      <Top><Link href="/cars">Browse cars</Link><Link href="/dealers">For dealers</Link></Top>
      <main>{cars.length ? <Search cars={cars} /> : (
        <>
          <section className="buyer-landing dark">
            <div className="wrap buyer-hero">
              <p className="eyebrow">A clearer way to shop used</p>
              <h1>{site.tagline}</h1>
              <p className="buyer-lede">Every car starts with its full cash price. Dealer fees included. HST shown before you make the trip.</p>
              <div className="row buyer-actions"><Link className="btn" href="/cars">Browse available cars</Link><Link className="buyer-text-link" href="/dealers">Selling cars? Learn about listing</Link></div>
            </div>
          </section>
          <section className="wrap buyer-points" aria-label="How Plainlot works">
            <div><h2>Know the real price</h2><p className="soft">See the cash price with dealer fees included, plus the total with {site.taxLabel}.</p></div>
            <div><h2>Search for your needs</h2><p className="soft">Compare cars by what matters to you, from winter traction to family space.</p></div>
            <div><h2>See it in person</h2><p className="soft">Choose a time to visit the dealer directly from a car listing.</p></div>
          </section>
        </>
      )}</main>
      <Foot dark credit={!connected} />
    </div>
  );
}

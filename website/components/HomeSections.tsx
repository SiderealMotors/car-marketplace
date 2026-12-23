import Image from 'next/image';
import Link from 'next/link';
import type { Car } from '@/lib/types';
import { carName, money, photoUrl } from '@/lib/format';
import { total } from '@/lib/search';
import { site } from '@/lib/site';

export function Tick() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10" /><path d="m7.5 12.5 3 3 6-6.5" /></svg>;
}

export function PriceAnatomy({ car }: { car?: Car }) {
  if (!car) return null;
  const cash = car.cash_price ?? 0;
  return (
    <section className="wrap section" aria-labelledby="anatomy-title" style={{ paddingTop: 0 }}>
      <div className="anatomy">
        <div className="anatomy-copy">
          <p className="eyebrow">Price you can trust</p>
          <h2 id="anatomy-title">The number on the listing is the number you pay.</h2>
          <p>Dealers on {site.name} have to include admin, prep, and every other fee in the cash price. We add {site.taxLabel} for you, so there&apos;s nothing left to discover at the desk.</p>
          <Link href="/cars" className="arrow-link">Browse all inventory</Link>
        </div>
        <div className="receipt" aria-label={`Price breakdown for ${carName(car)}`}>
          <div className="receipt-car">
            {car.photos[0] && <img src={photoUrl(car.photos[0].path, true)} alt="" />}
            <div><strong>{carName(car)}</strong><div className="soft small">{car.dealers?.city ?? 'Ontario'}</div></div>
          </div>
          <div className="receipt-line"><span>Cash price</span><span className="num">{money(cash)}</span></div>
          <div className="receipt-line"><span>Dealer fees</span><span>Included<span className="tag ok">$0 extra</span></span></div>
          <div className="receipt-line"><span>{site.taxLabel} ({Math.round(site.taxRate * 100)}%)</span><span className="num">{money(cash * site.taxRate)}</span></div>
          <div className="receipt-total"><span className="soft">All-in total</span><strong className="num">{money(total(car))}</strong></div>
          <p className="soft tiny" style={{ marginTop: 8 }}>Licensing extra. Example uses a live listing.</p>
        </div>
      </div>
    </section>
  );
}

export function DealerBand({ connected }: { connected: boolean }) {
  return (
    <section className="wrap" aria-labelledby="dealer-band-title" style={{ paddingBottom: 'clamp(56px,8vw,96px)' }}>
      <div className="dealer-band dark">
        <div className="dealer-band-inner">
          <div className="dealer-band-copy">
            <p className="eyebrow">For dealers</p>
            <h2 id="dealer-band-title">List in minutes. Meet buyers who already trust your price.</h2>
            <ul className="ticks">
              <li><Tick /><span><strong>VIN in, listing out</strong><span className="soft">Decode the specs, drop in photos, set a cash price.</span></span></li>
              <li><Tick /><span><strong>Ranking can&apos;t be bought</strong><span className="soft">Results follow what the buyer asked for, then price.</span></span></li>
              <li><Tick /><span><strong>Your leads stay yours</strong><span className="soft">Every visit request goes straight to you, never to other dealers.</span></span></li>
            </ul>
            <div className="row" style={{ gap: 12 }}>
              <Link className="btn" href={connected ? '/login?new=1' : '/dealers'}>List your inventory</Link>
              <Link className="btn line" href="/dealers">How it works</Link>
            </div>
          </div>
          <div className="dealer-band-media">
            <Image src="/brand/dealer.png" alt="A dealer photographing a car on a modern lot at dusk" fill sizes="(max-width: 900px) 100vw, 640px" />
          </div>
        </div>
      </div>
    </section>
  );
}

import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Foot, Top } from '@/components/Chrome';
import { CountView, ReportForm, VisitForm } from '@/components/CarForms';
import { Gallery } from '@/components/Gallery';
import { PayCompare } from '@/components/PayCompare';
import { isDemoCar, liveCar } from '@/lib/cars';
import { carName, daysSince, drive, money, num, photoUrl, withTax } from '@/lib/format';
import { site, siteUrl } from '@/lib/site';
import { connected } from '@/lib/supabase/env';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await liveCar((await params).id);
  if (!found) return { title: 'Car not found' };
  const { car } = found, title = `${carName(car)}, ${money(car.cash_price ?? 0)} cash`;
  return { title, description: `${num(car.km ?? 0)} km in ${car.dealers?.city ?? 'Ontario'}. ${money(withTax(car.cash_price ?? 0))} with ${site.taxLabel}, dealer fees included.`, alternates: { canonical: `/cars/${car.id}` }, openGraph: { title, images: car.photos[0] ? [photoUrl(car.photos[0].path)] : [] } };
}

function nextDays() {
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Toronto' });
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + i);
    return { value: d.toISOString().slice(0, 10), a: i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : d.toLocaleDateString('en-CA', { weekday: 'long', timeZone: 'UTC' }), b: d.toLocaleDateString('en-CA', { month: 'short', day: 'numeric', timeZone: 'UTC' }) };
  });
}

export default async function CarPage({ params }: Props) {
  const found = await liveCar((await params).id);
  if (!found) notFound();
  const { car, prices } = found, name = carName(car), cash = car.cash_price ?? 0, demo = isDemoCar(car.id);
  const drop = prices.length > 1 ? prices[prices.length - 2].price - prices[prices.length - 1].price : 0;
  const facts = [['Kilometres', num(car.km ?? 0)], ['Body', car.body], ['Drivetrain', car.drivetrain], ['Fuel', car.fuel], ['Transmission', car.transmission], ['Colour', car.colour], ['Seats', car.seats], ['VIN', car.vin]].filter(f => f[1]);
  const condition = [['Tires', car.tires], ['Brakes', car.brakes], ['Battery', car.battery], ['History', car.history]].filter(c => c[1]);
  const ld = { '@context': 'https://schema.org', '@type': 'Car', name, url: `${siteUrl}/cars/${car.id}`, brand: car.make, model: car.model, vehicleModelDate: String(car.year), mileageFromOdometer: { '@type': 'QuantitativeValue', value: car.km, unitCode: 'KMT' }, vehicleIdentificationNumber: car.vin ?? undefined, image: car.photos.map(p => photoUrl(p.path)), itemCondition: 'https://schema.org/UsedCondition', offers: { '@type': 'Offer', price: cash, priceCurrency: 'CAD', availability: 'https://schema.org/InStock' } };
  return (
    <>
      {connected && !demo && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }} />}
      {!demo && <CountView id={car.id} />}
      <Top><Link href="/cars">Browse cars</Link><Link href="/">Search</Link></Top>
      <main>
        <div className="dark">
          <Gallery photos={car.photos} name={name} features={car.features}>
            <div className="row between end" style={{ gap: '20px 40px', paddingTop: 14 }}>
              <div className="grow"><h1>{name}</h1><p className="soft" style={{ marginTop: 8, fontSize: 17 }}>{[`${num(car.km ?? 0)} km`, drive(car.drivetrain), car.dealers?.city && `in ${car.dealers.city}`].filter(Boolean).join(', ')}</p></div>
              <div className="small"><div className="soft">Cash price, fees included</div><div className="num" style={{ fontSize: 40, lineHeight: 1.15, fontWeight: 500, letterSpacing: '-.03em' }}>{money(cash)}</div><div className="soft num">{money(withTax(cash))} with {site.taxLabel}. Licensing extra.</div></div>
              {car.finance_price && <div className="small"><div className="soft">With dealer&rsquo;s loan only</div><div className="num" style={{ fontSize: 40, lineHeight: 1.15, fontWeight: 500, letterSpacing: '-.03em' }}>{money(car.finance_price)}</div><div className="soft num">{Number(car.finance_apr).toFixed(2)}% APR over {car.finance_term} months, plus tax</div></div>}
              <a className="btn" href="#visit">Ask to see it</a>
            </div>
          </Gallery>
        </div>
        <div className="wrap two" style={{ paddingBlock: 52 }}>
          <div>
            {car.finance_price && car.finance_term && <PayCompare cash={cash} finance={car.finance_price} apr0={Number(car.finance_apr)} term0={car.finance_term} />}
            <section className="stack"><h2>About this car</h2><dl className="facts">{facts.map(f => <div key={f[0]} style={f[0] === 'VIN' ? { gridColumn: 'span 2' } : undefined}><dt>{f[0]}</dt><dd>{f[1]}</dd></div>)}</dl>{car.description && <p style={{ whiteSpace: 'pre-line', maxWidth: 680, fontSize: 17 }}>{car.description}</p>}</section>
            {(condition.length > 0 || car.history_url) && <section className="stack"><h2>Condition, from the dealer</h2>{condition.length > 0 && <div className="list">{condition.map(c => <div key={c[0]} className="row" style={{ gap: '4px 24px' }}><span style={{ flex: '0 0 92px', fontSize: 17, fontWeight: 500 }}>{c[0]}</span><span className="soft grow">{c[1]}</span></div>)}</div>}{car.history_url && <p><a className="btn line" href={car.history_url} target="_blank" rel="noopener noreferrer nofollow">Open the history report</a></p>}</section>}
          </div>
          <aside className="stack sticky">
            <div className="card" id="visit">{demo ? <div className="stack"><h2 style={{ fontSize: 22 }}>Preview this listing</h2><p className="soft" role="status">This is sample inventory. Visit requests are disabled and no dealer will be contacted.</p></div> : <VisitForm car={car.id} days={nextDays()} />}</div>
            <div className="card stack"><div><div style={{ fontWeight: 500 }}>{car.dealers?.name}</div><div className="soft small">{car.dealers?.city}, OMVIC registration {car.dealers?.omvic}</div>
              {car.published_at && <div className="soft small">Listed {daysSince(car.published_at) === 0 ? 'today' : `${daysSince(car.published_at)} day${daysSince(car.published_at) === 1 ? '' : 's'} ago`}.{drop > 0 ? ` Price last cut by ${money(drop)}.` : ''}</div>}</div>{demo ? <p className="soft small" role="status">Price reports are disabled for sample listings.</p> : <ReportForm car={car.id} />}</div>
          </aside>
        </div>
      </main>
      <Foot credit={!connected} />
    </>
  );
}

import type { Metadata } from 'next';
import Link from 'next/link';
import { Foot, Top } from '@/components/Chrome';
import { isDemoInventory, liveCars } from '@/lib/cars';
import { carName, money, num, photoUrl } from '@/lib/format';
import { total } from '@/lib/search';
import { site } from '@/lib/site';
import type { Car } from '@/lib/types';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Browse used cars',
  description: `Browse used cars with the full cash price and ${site.taxLabel} shown upfront.`,
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
type Props = { searchParams: SearchParams };
const single = (value: string | string[] | undefined) => Array.isArray(value) ? value[0] : value ?? '';
const pageSize = 36;

function matches(car: Car, query: string, make: string, body: string, maxPrice: number | null) {
  const haystack = [car.year, car.make, car.model, car.trim, car.body, car.drivetrain, car.fuel, car.transmission, car.dealers?.city].filter(Boolean).join(' ').toLowerCase();
  return (!query || haystack.includes(query.toLowerCase()))
    && (!make || car.make?.toLowerCase() === make.toLowerCase())
    && (!body || car.body?.toLowerCase() === body.toLowerCase())
    && (maxPrice === null || total(car) <= maxPrice);
}

function hrefFor(values: Record<string, string>, page: number) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) if (value) params.set(key, value);
  if (page > 1) params.set('page', String(page));
  const query = params.toString();
  return query ? `/cars?${query}` : '/cars';
}

export default async function BrowseCars({ searchParams }: Props) {
  const params = await searchParams;
  const query = single(params.q).trim().slice(0, 100);
  const make = single(params.make).slice(0, 80);
  const body = single(params.body).slice(0, 40);
  const sort = ['price', 'newest', 'km'].includes(single(params.sort)) ? single(params.sort) : 'price';
  const parsedPrice = Number(single(params.max));
  const maxPrice = Number.isFinite(parsedPrice) && parsedPrice > 0 ? Math.min(parsedPrice, 1_000_000) : null;
  const allCars = await liveCars();
  const demoInventory = isDemoInventory(allCars);
  const makes = [...new Set(allCars.map(car => car.make).filter((value): value is string => Boolean(value)))].sort((a, b) => a.localeCompare(b));
  const bodies = [...new Set(allCars.map(car => car.body).filter((value): value is string => Boolean(value)))].sort((a, b) => a.localeCompare(b));
  const values = { q: query, make, body, max: single(params.max).slice(0, 12), sort };
  const results = allCars.filter(car => matches(car, query, make, body, maxPrice));
  results.sort((a, b) => sort === 'newest'
    ? (b.published_at ?? '').localeCompare(a.published_at ?? '')
    : sort === 'km'
      ? (a.km ?? Number.MAX_SAFE_INTEGER) - (b.km ?? Number.MAX_SAFE_INTEGER)
      : total(a) - total(b));
  const requestedPage = Number.parseInt(single(params.page), 10);
  const pageCount = Math.max(1, Math.ceil(results.length / pageSize));
  const page = Number.isFinite(requestedPage) ? Math.min(Math.max(1, requestedPage), pageCount) : 1;
  const cars = results.slice((page - 1) * pageSize, page * pageSize);

  return (
    <>
      <Top><Link href="/">Search</Link><Link href="/dealers">For dealers</Link></Top>
      <main className="wrap inventory-page">
        <header className="inventory-intro">
          <p className="eyebrow">Plainlot inventory</p>
          <h1>Browse used cars</h1>
          <p className="soft">Compare cash prices with dealer fees included. See the total with {site.taxLabel} before you visit.</p>
          {demoInventory && <p className="demo-inventory-note" role="status">Sample vehicles are shown for preview only. No dealer has listed these cars.</p>}
        </header>
        <form className="inventory-search-form" action="/cars" method="get">
          <label className="inventory-filter-field">Search<input name="q" type="search" defaultValue={query} placeholder="Make, model, AWD, city…" maxLength={100} /></label>
          <label className="inventory-filter-field">Make<select name="make" defaultValue={make}><option value="">All makes</option>{makes.map(value => <option key={value} value={value}>{value}</option>)}</select></label>
          <label className="inventory-filter-field">Body style<select name="body" defaultValue={body}><option value="">All styles</option>{bodies.map(value => <option key={value} value={value}>{value}</option>)}</select></label>
          <label className="inventory-filter-field">Max total price<input name="max" type="number" min="1" max="1000000" step="500" defaultValue={single(params.max)} placeholder="Any price" /></label>
          <label className="inventory-filter-field">Sort by<select name="sort" defaultValue={sort}><option value="price">Lowest total</option><option value="newest">Recently listed</option><option value="km">Lowest kilometres</option></select></label>
          <button className="btn inventory-filter-submit" type="submit">Show cars</button>
        </form>
        <p className="inventory-summary soft" aria-live="polite">{results.length} {results.length === 1 ? 'car' : 'cars'} found{results.length ? ` · Showing ${((page - 1) * pageSize) + 1}–${Math.min(page * pageSize, results.length)}` : ''}</p>
        {cars.length ? <>
          <div className="inventory-grid">
            {cars.map(car => (
              <Link className="inventory-card" href={`/cars/${car.id}`} key={car.id}>
                {car.photos[0] && <img src={photoUrl(car.photos[0].path, true)} alt={carName(car)} loading="lazy" />}
                <div className="inventory-card-body">
                  <span className="inventory-card-name">{carName(car)}</span>
                  <span className="inventory-card-meta">{[car.km != null ? `${num(car.km)} km` : null, car.body, car.dealers?.city].filter(Boolean).join(' · ')}</span>
                  <span className="inventory-card-price">{money(total(car))} <span className="inventory-card-meta">with {site.taxLabel}</span></span>
                  <span className="inventory-card-meta">{money(car.cash_price ?? 0)} cash · fees included</span>
                </div>
              </Link>
            ))}
          </div>
          {pageCount > 1 && <nav className="inventory-pagination" aria-label="Inventory pages">
            {page > 1 ? <Link className="btn line" href={hrefFor(values, page - 1)}>Previous</Link> : <span />}
            <span className="soft small">Page {page} of {pageCount}</span>
            {page < pageCount ? <Link className="btn line" href={hrefFor(values, page + 1)}>Next</Link> : <span />}
          </nav>}
        </> : <section className="browse-empty">
          <h2>{allCars.length ? 'No cars match those filters' : 'No cars listed just yet'}</h2>
          <p className="soft">{allCars.length ? 'Try a broader search or clear a filter to see more inventory.' : `New listings will appear here with their full cash price and ${site.taxLabel} shown upfront.`}</p>
          <p style={{ marginTop: 16 }}><Link className="btn line" href="/cars">Clear filters</Link></p>
        </section>}
      </main>
      <Foot />
    </>
  );
}

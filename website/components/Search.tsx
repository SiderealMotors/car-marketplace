'use client';
import Link from 'next/link';
import { useActionState, useMemo, useState } from 'react';
import { searchNearby, type NearbySearchState } from '@/app/nearby-actions';
import type { Car } from '@/lib/types';
import { carName, money, num, photoUrl } from '@/lib/format';
import { NEEDS, rank, reason, total, type Filter, type Need } from '@/lib/search';
import { site } from '@/lib/site';

function BuyerCarCard({ car, isMatch, reasonText }: { car: Car; isMatch: boolean; reasonText: string }) {
  const photo = car.photos[0];
  return (
    <Link href={`/cars/${car.id}`} className="buyer-car-card">
      <div className="buyer-car-image">
        {photo ? <img src={photoUrl(photo.path, true)} alt={carName(car)} loading="lazy" /> : <span>Photos coming soon</span>}
        <span className="buyer-car-fit">{isMatch ? 'Fits your brief' : 'Closest fit'}</span>
      </div>
      <div className="buyer-car-body">
        <div className="buyer-car-title-row"><h3>{carName(car)}</h3><span className="buyer-car-year">{car.year}</span></div>
        <p className="buyer-car-specs">{[car.km != null ? `${num(car.km)} km` : null, car.body, car.drivetrain, car.distanceKm != null ? `About ${car.distanceKm} km away` : car.dealers?.city].filter(Boolean).join(' · ')}</p>
        <p className="buyer-car-reason">{reasonText}</p>
        <div className="buyer-car-price"><span>Total with {site.taxLabel}</span><strong className="num">{money(total(car))}</strong></div>
        <p className="buyer-car-cash">{money(car.cash_price ?? 0)} cash · dealer fees included</p>
      </div>
    </Link>
  );
}

const emptyNearbyState: NearbySearchState = { location: null, error: null };

export function Search({ cars, demoInventory }: { cars: Car[]; demoInventory: boolean }) {
  const { floor, ceil } = useMemo(() => {
    const prices = cars.map(total);
    if (!prices.length) return { floor: 0, ceil: 1000 };
    const floor = Math.floor(Math.min(...prices) / 1000) * 1000;
    return { floor, ceil: Math.max(floor + 1000, Math.ceil(Math.max(...prices) / 1000) * 1000) };
  }, [cars]);
  const [nearbyState, nearbyAction, nearbyBusy] = useActionState(searchNearby, emptyNearbyState);
  const [postalCode, setPostalCode] = useState('');
  const [radiusKm, setRadiusKm] = useState(50);
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [minYear, setMinYear] = useState('');
  const [maxYear, setMaxYear] = useState('');
  const [maxKm, setMaxKm] = useState('');
  const [body, setBody] = useState('');
  const [fuel, setFuel] = useState('');
  const [drivetrain, setDrivetrain] = useState('');
  const [transmission, setTransmission] = useState('');
  const [picked, setPicked] = useState<Need[]>([]);
  const [chosenLimit, setChosenLimit] = useState<number | null>(null);
  const limit = chosenLimit ?? ceil;
  const step = Math.max(500, Math.round((ceil - floor) / 60 / 500) * 500);
  const limited = limit < ceil;
  const makes = useMemo(() => [...new Set(cars.map(car => car.make).filter((value): value is string => !!value))].sort(), [cars]);
  const models = useMemo(() => [...new Set(cars.filter(car => !make || car.make === make).map(car => car.model).filter((value): value is string => !!value))].sort(), [cars, make]);
  const years = useMemo(() => [...new Set(cars.map(car => car.year).filter((value): value is number => value !== null))].sort((a, b) => b - a), [cars]);
  const advancedCount = [minYear, maxYear, maxKm, body, fuel, drivetrain, transmission].filter(Boolean).length;
  const filters = useMemo<Filter[]>(() => {
    const result: Filter[] = [];
    if (make) result.push({ label: make, test: car => car.make === make });
    if (model) result.push({ label: model, test: car => car.model === model });
    if (minYear) result.push({ label: `${minYear}+`, test: car => (car.year ?? 0) >= Number(minYear) });
    if (maxYear) result.push({ label: `Through ${maxYear}`, test: car => (car.year ?? Infinity) <= Number(maxYear) });
    if (maxKm) result.push({ label: `Under ${num(Number(maxKm))} km`, test: car => (car.km ?? Infinity) <= Number(maxKm) });
    if (body) result.push({ label: body, test: car => car.body === body });
    if (fuel) result.push({ label: fuel, test: car => car.fuel === fuel });
    if (drivetrain) result.push({ label: drivetrain, test: car => car.drivetrain === drivetrain });
    if (transmission) result.push({ label: transmission, test: car => car.transmission === transmission });
    return result;
  }, [make, model, minYear, maxYear, maxKm, body, fuel, drivetrain, transmission]);
  const nearbyCars = useMemo(() => {
    if (!nearbyState.location) return cars;
    const distances = new Map(nearbyState.location.dealers.map(dealer => [dealer.dealerId, dealer.distanceKm]));
    return cars.flatMap(car => {
      const distanceKm = distances.get(car.dealer_id);
      return distanceKm === undefined ? [] : [{ ...car, distanceKm }];
    });
  }, [cars, nearbyState.location]);
  const { good, near, fits } = nearbyCars.length
    ? rank(nearbyCars, picked, limit, filters)
    : { good: [] as Car[], near: [] as Car[], fits: () => false };
  const matches = good.length ? [...good] : [...near];
  if (nearbyState.location) matches.sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity));

  return (
    <>
      <section className="buyer-search-hero dark">
        <div className="wrap buyer-search-content">
          <div className="buyer-search-intro">
            <p className="eyebrow">The smarter way to shop</p>
            <h1>Find the right car. See the real price.</h1>
          </div>
          <div className="buyer-search-panel">
            {cars.length ? <form action={nearbyAction} className="buyer-search-form">
              <div className="buyer-primary-grid">
                <label className="buyer-filter-field">
                  <span>Postal code</span>
                  <input name="postalCode" value={postalCode} onChange={event => setPostalCode(event.target.value.toUpperCase())} maxLength={7} autoComplete="postal-code" placeholder="e.g., M5V 2T6" />
                  <small>Used only for this search; not saved.</small>
                </label>
                <label className="buyer-filter-field">
                  <span>Within</span>
                  <select name="radius" value={radiusKm} onChange={event => setRadiusKm(Number(event.target.value))}>
                    <option value={25}>25 km</option><option value={50}>50 km</option><option value={100}>100 km</option>
                  </select>
                </label>
                <label className="buyer-filter-field">
                  <span>Make</span>
                  <select value={make} onChange={event => { setMake(event.target.value); setModel(''); }}>
                    <option value="">Any make</option>{makes.map(value => <option key={value} value={value}>{value}</option>)}
                  </select>
                </label>
                <label className="buyer-filter-field">
                  <span>Model</span>
                  <select value={model} onChange={event => setModel(event.target.value)} disabled={!models.length}>
                    <option value="">Any model</option>{models.map(value => <option key={value} value={value}>{value}</option>)}
                  </select>
                </label>
                <label className="buyer-filter-field buyer-search-budget">
                  <span><span>Maximum total price</span><strong className="num">{limited ? money(limit) : 'No limit'}</strong></span>
                  <input type="range" min={floor} max={ceil} step={step} value={limit} aria-label={`Maximum total price ${limited ? money(limit) : 'no limit'}`} onChange={event => setChosenLimit(Number(event.target.value))} />
                </label>
              </div>
              <div className="buyer-search-actions">
                <button className="btn buyer-search-submit" type="submit" disabled={nearbyBusy || !postalCode.trim()}>{nearbyBusy ? 'Finding nearby cars' : nearbyState.location ? 'Update nearby search' : 'Find nearby cars'}</button>
                {nearbyState.location && <button className="btn line buyer-search-clear" type="submit" name="clearNearby" value="1" disabled={nearbyBusy} onClick={() => setPostalCode('')}>Clear location</button>}
              </div>
              <details className="buyer-advanced">
                <summary><strong>Advanced</strong><span>{advancedCount ? `${advancedCount} filters active` : 'Year, mileage, body and powertrain'}</span></summary>
                <div className="buyer-advanced-fields">
                  <label className="buyer-filter-field"><span>Year from</span><select value={minYear} onChange={event => setMinYear(event.target.value)}><option value="">Any year</option>{years.map(value => <option key={value} value={value}>{value}</option>)}</select></label>
                  <label className="buyer-filter-field"><span>Year to</span><select value={maxYear} onChange={event => setMaxYear(event.target.value)}><option value="">Any year</option>{years.map(value => <option key={value} value={value}>{value}</option>)}</select></label>
                  <label className="buyer-filter-field"><span>Maximum mileage</span><select value={maxKm} onChange={event => setMaxKm(event.target.value)}><option value="">Any mileage</option><option value="50000">50,000 km</option><option value="100000">100,000 km</option><option value="150000">150,000 km</option><option value="200000">200,000 km</option></select></label>
                  <label className="buyer-filter-field"><span>Body type</span><select value={body} onChange={event => setBody(event.target.value)}><option value="">Any body type</option>{['SUV', 'Sedan', 'Hatchback', 'Truck', 'Van', 'Wagon', 'Coupe', 'Convertible'].map(value => <option key={value} value={value}>{value}</option>)}</select></label>
                  <label className="buyer-filter-field"><span>Fuel</span><select value={fuel} onChange={event => setFuel(event.target.value)}><option value="">Any fuel</option>{['Gas', 'Diesel', 'Hybrid', 'Plug-in hybrid', 'Electric'].map(value => <option key={value} value={value}>{value}</option>)}</select></label>
                  <label className="buyer-filter-field"><span>Drivetrain</span><select value={drivetrain} onChange={event => setDrivetrain(event.target.value)}><option value="">Any drivetrain</option>{['AWD', '4WD', 'FWD', 'RWD'].map(value => <option key={value} value={value}>{value}</option>)}</select></label>
                  <label className="buyer-filter-field"><span>Transmission</span><select value={transmission} onChange={event => setTransmission(event.target.value)}><option value="">Any transmission</option><option value="Automatic">Automatic</option><option value="Manual">Manual</option></select></label>
                </div>
              </details>
              <fieldset className="buyer-needs">
                <legend>It has to be good for</legend>
                <div className="buyer-need-chips">{NEEDS.map(need => <button key={need.id} type="button" className="chip" aria-pressed={picked.includes(need.id)} onClick={() => setPicked(current => current.includes(need.id) ? current.filter(item => item !== need.id) : [...current, need.id])}>{need.label}</button>)}</div>
              </fieldset>
              <p className="buyer-search-feedback" role="status" aria-live="polite">
                {nearbyState.error ? `${nearbyState.error} ${nearbyState.location ? 'Your previous nearby results remain selected.' : 'Showing all inventory.'}` : nearbyState.location ? `Showing listings within ${nearbyState.location.radiusKm} km of ${nearbyState.location.postalCode}. Distances are approximate postal-area estimates.` : 'Choose your vehicle priorities; use Advanced for additional filters.'}
              </p>
            </form> : <p className="buyer-query-empty">Search opens as soon as the first car is listed.</p>}
          </div>
          <div className="buyer-vehicle-stage" aria-label="A closer look at your next car">
            <img src="/samples/a4.webp" alt="Sleek silver car against a dark studio background" fetchPriority="high" />
            <div className="buyer-stage-caption"><span>Better decisions start here.</span><Link href="/cars">Explore the inventory <span aria-hidden="true">↗</span></Link></div>
          </div>
        </div>
      </section>
      <section className="wrap buyer-results" aria-label="Car search results">
        <div className="buyer-results-heading">
          <div>
            <p className="eyebrow">{demoInventory ? 'Sample inventory · preview only' : 'Live inventory'}</p>
            <h2>{nearbyState.location ? 'Cars near you' : cars.length ? (good.length ? 'Cars that fit' : 'Closest matches') : 'Your search starts here'}</h2>
          </div>
          {cars.length > 0 && <div className="buyer-results-meta" aria-live="polite">{nearbyState.location ? `${nearbyCars.length} within ${nearbyState.location.radiusKm} km` : good.length ? `${good.length} ${good.length === 1 ? 'match' : 'matches'}` : `Showing ${matches.length} closest ${matches.length === 1 ? 'option' : 'options'}`}<span>{nearbyState.location ? 'Sorted by distance' : 'Sorted by total price'}</span></div>}
        </div>
        {cars.length === 0 ? (
          <div className="buyer-empty-state">
            <span className="buyer-empty-index">01 / Inventory</span>
            <h3>No cars listed just yet.</h3>
            <p>When a dealer publishes a car, it will appear here with its full cash price and {site.taxLabel} total. No sample listings, no guesswork.</p>
            <Link href="/dealers" className="buyer-empty-link">Are you a dealer? List a car <span aria-hidden="true">↗</span></Link>
          </div>
        ) : nearbyState.location && nearbyCars.length === 0 ? (
          <div className="buyer-empty-state">
            <span className="buyer-empty-index">Nearby / {nearbyState.location.radiusKm} km</span>
            <h3>No cars within {nearbyState.location.radiusKm} km yet.</h3>
            <p>{demoInventory ? 'Sample listings do not include dealer locations, so nearby search only shows live inventory.' : 'Nearby results appear when dealers add a private postal code. Dealer codes are never shown; distances are approximate.'}</p>
          </div>
        ) : matches.length ? (
          <div className="buyer-results-grid">
            {matches.slice(0, 60).map(car => <BuyerCarCard key={car.id} car={car} isMatch={fits(car)} reasonText={reason(car, picked, limit, limited)} />)}
          </div>
        ) : (
          <div className="buyer-empty-state">
            <span className="buyer-empty-index">Refine / Search</span>
            <h3>No exact match this time.</h3>
            <p>Try widening your budget or removing a priority. The closest available cars will stay ready to compare.</p>
            <button type="button" className="buyer-empty-link" onClick={() => window.location.assign('/')}>Clear search <span aria-hidden="true">↗</span></button>
          </div>
        )}
      </section>
    </>
  );
}

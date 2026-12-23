'use client';
import Image from 'next/image';
import { useActionState, useMemo, useState } from 'react';
import { searchNearby, type NearbySearchState } from '@/app/nearby-actions';
import type { Car } from '@/lib/types';
import { money, num } from '@/lib/format';
import { NEEDS, rank, reason, total, type Filter, type Need } from '@/lib/search';
import { site } from '@/lib/site';
import { CarCard } from './CarCard';

const emptyNearbyState: NearbySearchState = { location: null, error: null };
const BODIES = ['SUV', 'Sedan', 'Hatchback', 'Truck', 'Van', 'Wagon', 'Coupe', 'Convertible'];
const FUELS = ['Gas', 'Diesel', 'Hybrid', 'Plug-in hybrid', 'Electric'];
const DRIVES = ['AWD', '4WD', 'FWD', 'RWD'];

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
  const [moreOpen, setMoreOpen] = useState(false);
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
  const toggleNeed = (id: Need) => setPicked(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id]);
  const feedback = nearbyState.error
    ? `${nearbyState.error} ${nearbyState.location ? 'Your previous nearby results remain selected.' : 'Showing all inventory.'}`
    : nearbyState.location
      ? `Showing listings within ${nearbyState.location.radiusKm} km of ${nearbyState.location.postalCode}. Distances are approximate.`
      : 'Results update as you choose. Add a postal code to sort by distance.';

  return (
    <>
      <section className="wrap hx" aria-labelledby="hero-title">
        <div className="hx-stage">
          <Image src="/brand/hero.png" alt="" fill priority sizes="(max-width: 1320px) 100vw, 1320px" />
          <div className="hx-copy">
            <span className="hx-pill"><b>New</b>Every price includes dealer fees</span>
            <h1 id="hero-title">Every dealer. Every car. <em>One honest price.</em></h1>
            <p className="hx-lede">Search used cars from registered Ontario dealers and see the real all-in total, with {site.taxLabel}, before you ever leave home.</p>
          </div>
        </div>

        <div className="finder">
          {cars.length ? (
            <form action={nearbyAction}>
              <div className="finder-row">
                <label className="finder-cell">
                  <span>Postal code</span>
                  <input name="postalCode" value={postalCode} onChange={event => setPostalCode(event.target.value.toUpperCase())} maxLength={7} autoComplete="postal-code" placeholder="M5V 2T6" aria-describedby="finder-feedback" />
                </label>
                <label className="finder-cell">
                  <span>Within</span>
                  <select name="radius" value={radiusKm} onChange={event => setRadiusKm(Number(event.target.value))}>
                    <option value={25}>25 km</option><option value={50}>50 km</option><option value={100}>100 km</option>
                  </select>
                </label>
                <label className="finder-cell">
                  <span>Make</span>
                  <select value={make} onChange={event => { setMake(event.target.value); setModel(''); }}>
                    <option value="">Any make</option>{makes.map(value => <option key={value} value={value}>{value}</option>)}
                  </select>
                </label>
                <label className="finder-cell">
                  <span>Model</span>
                  <select value={model} onChange={event => setModel(event.target.value)} disabled={!models.length}>
                    <option value="">Any model</option>{models.map(value => <option key={value} value={value}>{value}</option>)}
                  </select>
                </label>
                <label className="finder-cell finder-budget">
                  <span>Max all-in price<strong className="num">{limited ? money(limit) : 'Any'}</strong></span>
                  <input type="range" min={floor} max={ceil} step={step} value={limit} aria-valuetext={limited ? money(limit) : 'No limit'} onChange={event => setChosenLimit(Number(event.target.value))} />
                </label>
                <div className="finder-go">
                  {nearbyState.location && <button className="btn line" type="submit" name="clearNearby" value="1" disabled={nearbyBusy} onClick={() => setPostalCode('')}>Clear</button>}
                  <button className="btn" type="submit" disabled={nearbyBusy || !postalCode.trim()}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
                    {nearbyBusy ? 'Searching' : nearbyState.location ? 'Update' : 'Search nearby'}
                  </button>
                </div>
              </div>

              <div className="finder-sub">
                <fieldset className="finder-needs">
                  <legend>Good for</legend>
                  {NEEDS.map(need => <button key={need.id} type="button" className="chip" aria-pressed={picked.includes(need.id)} onClick={() => toggleNeed(need.id)}>{need.label}</button>)}
                </fieldset>
                <button type="button" className="finder-toggle" aria-expanded={moreOpen} aria-controls="finder-adv" onClick={() => setMoreOpen(open => !open)}>
                  More filters{advancedCount > 0 && <b>{advancedCount}</b>}
                </button>
              </div>
              {moreOpen && <AdvancedFilters
                years={years}
                values={{ minYear, maxYear, maxKm, body, fuel, drivetrain, transmission }}
                set={{ setMinYear, setMaxYear, setMaxKm, setBody, setFuel, setDrivetrain, setTransmission }}
              />}
              <p id="finder-feedback" className={nearbyState.error ? 'finder-feedback bad' : 'finder-feedback'} role="status" aria-live="polite">{feedback}</p>
            </form>
          ) : <p className="finder-empty">Search opens as soon as the first car is listed.</p>}
        </div>
      </section>

      <section className="wrap section" aria-labelledby="results-title">
        <div className="results-head">
          <div>
            <p className="eyebrow">{demoInventory ? 'Sample inventory, preview only' : 'Live inventory'}</p>
            <h2 id="results-title">{nearbyState.location ? 'Cars near you' : cars.length ? (good.length ? 'Cars that fit' : 'Closest matches') : 'Your search starts here'}</h2>
          </div>
          {cars.length > 0 && <div className="results-meta" aria-live="polite">
            {nearbyState.location ? `${nearbyCars.length} within ${nearbyState.location.radiusKm} km` : good.length ? `${good.length} ${good.length === 1 ? 'match' : 'matches'}` : `${matches.length} closest ${matches.length === 1 ? 'option' : 'options'}`}
            <span>{nearbyState.location ? 'Sorted by distance' : 'Sorted by all-in price'}</span>
          </div>}
        </div>
        {cars.length === 0 ? (
          <div className="empty-state">
            <h3>No cars listed just yet.</h3>
            <p>When a dealer publishes a car, it appears here with its full cash price and {site.taxLabel} total.</p>
            <a href="/dealers" className="arrow-link">Are you a dealer? List a car</a>
          </div>
        ) : nearbyState.location && nearbyCars.length === 0 ? (
          <div className="empty-state">
            <h3>No cars within {nearbyState.location.radiusKm} km yet.</h3>
            <p>{demoInventory ? 'Sample listings do not include dealer locations, so nearby search only shows live inventory.' : 'Try a wider radius. Nearby results appear when dealers add a private postal code, and distances are approximate.'}</p>
          </div>
        ) : matches.length ? (
          <div className="car-grid">
            {matches.slice(0, 60).map(car => <CarCard key={car.id} car={car} badge={fits(car) ? 'Fits your search' : 'Close match'} highlight={fits(car)} reason={reason(car, picked, limit, limited)} />)}
          </div>
        ) : (
          <div className="empty-state">
            <h3>No exact match this time.</h3>
            <p>Try widening your budget or removing a priority. The closest cars will stay ready to compare.</p>
            <button type="button" className="arrow-link" onClick={() => window.location.assign('/')}>Clear search</button>
          </div>
        )}
      </section>
    </>
  );
}

type AdvValues = { minYear: string; maxYear: string; maxKm: string; body: string; fuel: string; drivetrain: string; transmission: string };
type AdvSetters = { [K in keyof AdvValues as `set${Capitalize<K>}`]: (value: string) => void };

function AdvancedFilters({ years, values, set }: { years: number[]; values: AdvValues; set: AdvSetters }) {
  return (
    <div id="finder-adv" className="finder-adv fade" aria-label="Advanced filters" role="group">
      <label>Year from<select value={values.minYear} onChange={e => set.setMinYear(e.target.value)}><option value="">Any year</option>{years.map(v => <option key={v} value={v}>{v}</option>)}</select></label>
      <label>Year to<select value={values.maxYear} onChange={e => set.setMaxYear(e.target.value)}><option value="">Any year</option>{years.map(v => <option key={v} value={v}>{v}</option>)}</select></label>
      <label>Max kilometres<select value={values.maxKm} onChange={e => set.setMaxKm(e.target.value)}><option value="">Any mileage</option>{[50000, 100000, 150000, 200000].map(v => <option key={v} value={v}>{num(v)} km</option>)}</select></label>
      <label>Body type<select value={values.body} onChange={e => set.setBody(e.target.value)}><option value="">Any body</option>{BODIES.map(v => <option key={v} value={v}>{v}</option>)}</select></label>
      <label>Fuel<select value={values.fuel} onChange={e => set.setFuel(e.target.value)}><option value="">Any fuel</option>{FUELS.map(v => <option key={v} value={v}>{v}</option>)}</select></label>
      <label>Drivetrain<select value={values.drivetrain} onChange={e => set.setDrivetrain(e.target.value)}><option value="">Any drivetrain</option>{DRIVES.map(v => <option key={v} value={v}>{v}</option>)}</select></label>
      <label>Transmission<select value={values.transmission} onChange={e => set.setTransmission(e.target.value)}><option value="">Any</option><option value="Automatic">Automatic</option><option value="Manual">Manual</option></select></label>
    </div>
  );
}

'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import type { Car } from '@/lib/types';
import { carName, money, num, photoUrl } from '@/lib/format';
import { NEEDS, parse, rank, reason, total, type Need } from '@/lib/search';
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
        <p className="buyer-car-specs">{[car.km != null ? `${num(car.km)} km` : null, car.body, car.drivetrain, car.dealers?.city].filter(Boolean).join(' · ')}</p>
        <p className="buyer-car-reason">{reasonText}</p>
        <div className="buyer-car-price"><span>Total with {site.taxLabel}</span><strong className="num">{money(total(car))}</strong></div>
        <p className="buyer-car-cash">{money(car.cash_price ?? 0)} cash · dealer fees included</p>
      </div>
    </Link>
  );
}

export function Search({ cars, demoInventory }: { cars: Car[]; demoInventory: boolean }) {
  const { floor, ceil } = useMemo(() => {
    const prices = cars.map(total);
    if (!prices.length) return { floor: 0, ceil: 1000 };
    const floor = Math.floor(Math.min(...prices) / 1000) * 1000;
    return { floor, ceil: Math.max(floor + 1000, Math.ceil(Math.max(...prices) / 1000) * 1000) };
  }, [cars]);
  const [text, setText] = useState('');
  const [picked, setPicked] = useState<Need[]>([]);
  const [chosenLimit, setChosenLimit] = useState<number | null>(null);
  const limit = chosenLimit ?? ceil;
  const said = useMemo(() => parse(text, cars), [text, cars]);
  const { good, near, fits } = cars.length
    ? rank(cars, picked, limit, said.filters)
    : { good: [] as Car[], near: [] as Car[], fits: () => false };
  const matches = good.length ? good : near;
  const step = Math.max(500, Math.round((ceil - floor) / 60 / 500) * 500);
  const limited = limit < ceil;

  function updateQuery(value: string) {
    const parsed = parse(value, cars);
    setText(value);
    setPicked(parsed.needs);
    setChosenLimit(parsed.budget ? Math.min(Math.max(parsed.budget, floor), ceil) : null);
  }

  function clearSearch() {
    setText('');
    setPicked([]);
    setChosenLimit(null);
  }

  return (
    <>
      <section className="buyer-search-hero dark">
        <div className="wrap buyer-search-content">
          <div className="buyer-search-intro">
            <p className="eyebrow">The smarter way to shop</p>
            <h1>Find the right car. See the real price.</h1>
          </div>
          <div className="buyer-search-panel">
            <div className={`buyer-search-controls${cars.length ? '' : ' buyer-search-controls-empty'}`}>
              <div className="buyer-query-block">
                <label className="buyer-query-label" htmlFor="car-search-query">What are you looking for?</label>
                {cars.length ? (
                  <input id="car-search-query" className="buyer-query-input" type="search" value={text} onChange={event => updateQuery(event.target.value)} placeholder="Good in snow, under $28k" enterKeyHint="search" autoComplete="off" maxLength={200} />
                ) : (
                  <p className="buyer-query-empty">Search opens as soon as the first car is listed.</p>
                )}
              </div>
              {cars.length > 0 && <label className="buyer-budget">
                <span>Most you’ll pay, {site.taxLabel} in<strong className="num">{limited ? money(limit) : 'No limit'}</strong></span>
                <input type="range" min={floor} max={ceil} step={step} value={limit} aria-label={`Maximum total price ${limited ? money(limit) : 'no limit'}`} onChange={event => setChosenLimit(Number(event.target.value))} />
              </label>}
            </div>
            {cars.length > 0 && <fieldset className="buyer-needs">
              <legend>It has to be good for</legend>
              <div className="buyer-need-chips">{NEEDS.map(need => <button key={need.id} type="button" className="chip" aria-pressed={picked.includes(need.id)} onClick={() => setPicked(current => current.includes(need.id) ? current.filter(item => item !== need.id) : [...current, need.id])}>{need.label}</button>)}</div>
            </fieldset>}
            {cars.length > 0 && text.trim().length > 2 && !said.filters.length && !said.needs.length && !said.budget && <p className="buyer-search-hint">Try a make, a price, or what you need the car for.</p>}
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
            <h2>{cars.length ? (good.length ? 'Cars that fit' : 'Closest matches') : 'Your search starts here'}</h2>
          </div>
          {cars.length > 0 && <div className="buyer-results-meta" aria-live="polite">{good.length ? `${good.length} ${good.length === 1 ? 'match' : 'matches'}` : `Showing ${matches.length} closest ${matches.length === 1 ? 'option' : 'options'}`}<span>Sorted by total price</span></div>}
        </div>
        {cars.length === 0 ? (
          <div className="buyer-empty-state">
            <span className="buyer-empty-index">01 / Inventory</span>
            <h3>No cars listed just yet.</h3>
            <p>When a dealer publishes a car, it’ll appear here with its full cash price and {site.taxLabel} total. No sample listings, no guesswork.</p>
            <Link href="/dealers" className="buyer-empty-link">Are you a dealer? List a car <span aria-hidden="true">↗</span></Link>
          </div>
        ) : matches.length ? (
          <div className="buyer-results-grid">
            {matches.slice(0, 60).map(car => <BuyerCarCard key={car.id} car={car} isMatch={fits(car)} reasonText={reason(car, picked, limit, limited)} />)}
          </div>
        ) : (
          <div className="buyer-empty-state">
            <span className="buyer-empty-index">Refine / Search</span>
            <h3>No exact match this time.</h3>
            <p>Try widening your budget or removing a priority. We’ll keep the closest available cars ready to compare.</p>
            <button type="button" className="buyer-empty-link" onClick={clearSearch}>Clear search <span aria-hidden="true">↗</span></button>
          </div>
        )}
      </section>
    </>
  );
}

'use client';

import Link from 'next/link';
import { useMemo, useState, useTransition } from 'react';
import { setStatus } from '@/app/portal/actions';
import { money, num } from '@/lib/format';
import type { CarStatus } from '@/lib/types';

type InventoryListing = {
  id: string;
  name: string;
  status: CarStatus;
  year: number | null;
  km: number | null;
  cashPrice: number | null;
  image: string | null;
  publishedAt: string | null;
  createdAt: string;
  views: number;
  canPublish: boolean;
};

type Filter = 'all' | CarStatus;
type Sort = 'recent' | 'oldest' | 'price-low' | 'price-high' | 'views';

const filters: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All stock' },
  { value: 'live', label: 'Live' },
  { value: 'draft', label: 'Drafts' },
  { value: 'sold', label: 'Sold' },
  { value: 'hidden', label: 'Hidden' },
];

const statusLabel: Record<CarStatus, string> = {
  draft: 'Draft',
  live: 'Live',
  sold: 'Sold',
  hidden: 'Hidden after a price report',
};

const sortDate = (listing: InventoryListing) =>
  new Date(listing.publishedAt ?? listing.createdAt).getTime();

export function InventoryManager({ listings }: { listings: InventoryListing[] }) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [sort, setSort] = useState<Sort>('recent');
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [isPending, startTransition] = useTransition();

  const counts = useMemo(() => {
    const result: Record<Filter, number> = {
      all: listings.length,
      draft: 0,
      live: 0,
      sold: 0,
      hidden: 0,
    };
    for (const listing of listings) result[listing.status] += 1;
    return result;
  }, [listings]);

  const visible = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    const matches = listings.filter(listing => {
      const matchesStatus = filter === 'all' || listing.status === filter;
      const searchable = `${listing.name} ${listing.year ?? ''} ${listing.km ?? ''}`.toLocaleLowerCase();
      return matchesStatus && (!needle || searchable.includes(needle));
    });

    return matches.sort((a, b) => {
      if (sort === 'price-low') return (a.cashPrice ?? Number.MAX_SAFE_INTEGER) - (b.cashPrice ?? Number.MAX_SAFE_INTEGER);
      if (sort === 'price-high') return (b.cashPrice ?? -1) - (a.cashPrice ?? -1);
      if (sort === 'views') return b.views - a.views || sortDate(b) - sortDate(a);
      return sort === 'recent' ? sortDate(b) - sortDate(a) : sortDate(a) - sortDate(b);
    });
  }, [filter, listings, query, sort]);

  function changeStatus(listing: InventoryListing, status: 'live' | 'sold') {
    setPendingId(listing.id);
    setNotice('');
    startTransition(async () => {
      try {
        const result = await setStatus(listing.id, status);
        setNotice(result.message);
      } catch {
        setNotice('Could not update this listing. Please try again.');
      } finally {
        setPendingId(null);
      }
    });
  }

  return (
    <section className="stack inventory" aria-labelledby="inventory-heading">
      <div className="inventory-header">
        <div>
          <h2 id="inventory-heading">Inventory</h2>
          <p className="soft inventory-summary">Search, filter and update the cars in your account.</p>
        </div>
        <span className="tag">{listings.length} {listings.length === 1 ? 'car' : 'cars'}</span>
      </div>

      <div className="inventory-controls">
        <label className="field inventory-search">
          Search your cars
          <input
            type="search"
            value={query}
            onChange={event => setQuery(event.target.value)}
            placeholder="Make, model, year or kilometres"
          />
        </label>
        <label className="field inventory-sort">
          Sort by
          <select value={sort} onChange={event => setSort(event.target.value as Sort)}>
            <option value="recent">Recently listed</option>
            <option value="oldest">Oldest listed</option>
            <option value="price-low">Price: low to high</option>
            <option value="price-high">Price: high to low</option>
            <option value="views">Most viewed</option>
          </select>
        </label>
      </div>

      <div className="inventory-filters" role="group" aria-label="Filter inventory by status">
        {filters.map(item => (
          <button
            key={item.value}
            type="button"
            className="inventory-filter"
            aria-label={`${item.label}, ${counts[item.value]} ${counts[item.value] === 1 ? 'car' : 'cars'}`}
            aria-pressed={filter === item.value}
            onClick={() => setFilter(item.value)}
          >
            {item.label}{' '}<span className="inventory-filter-count">{counts[item.value]}</span>
          </button>
        ))}
      </div>

      <p className="inventory-feedback soft small" role="status" aria-live="polite">
        {notice || `${visible.length} ${visible.length === 1 ? 'car' : 'cars'} shown`}
      </p>

      {visible.length ? (
        <ul className="inventory-list" aria-busy={isPending || pendingId !== null}>
          {visible.map(listing => {
            const busy = pendingId === listing.id;
            return (
              <li className="inventory-item" key={listing.id}>
                {listing.image ? <img className="inventory-thumb" src={listing.image} alt="" loading="lazy" /> : <div className="inventory-thumb inventory-no-photo" aria-hidden="true">No photo</div>}
                <div className="inventory-details">
                  <Link className="inventory-name" href={`/portal/cars/${listing.id}`}>{listing.name}</Link>
                  <p className="soft small inventory-meta">
                    {listing.year ?? 'Year not set'}{listing.km !== null ? ` · ${num(listing.km)} km` : ''}{listing.cashPrice !== null ? ` · ${money(listing.cashPrice)}` : ' · Price not set'}
                  </p>
                  <div className="row inventory-badges">
                    <span className={`tag${listing.status === 'live' ? ' on' : listing.status === 'hidden' ? ' bad' : ''}`}>{statusLabel[listing.status]}</span>
                    {listing.status === 'live' && <span className="soft small">{listing.views} {listing.views === 1 ? 'view' : 'views'}</span>}
                  </div>
                </div>
                <div className="inventory-actions">
                  <Link className="inventory-edit" href={`/portal/cars/${listing.id}`}>Edit listing</Link>
                  {listing.status === 'live' && (
                    <button className="btn line inventory-action" type="button" aria-label={`Mark ${listing.name} as sold`} disabled={pendingId !== null} onClick={() => void changeStatus(listing, 'sold')}>
                      {busy ? 'Updating' : 'Mark sold'}
                    </button>
                  )}
                  {(listing.status === 'draft' || listing.status === 'sold') && listing.canPublish && (
                    <button className="btn inventory-action" type="button" aria-label={`${listing.status === 'sold' ? 'Relist' : 'Publish'} ${listing.name}`} disabled={pendingId !== null} onClick={() => void changeStatus(listing, 'live')}>
                      {busy ? 'Updating' : listing.status === 'sold' ? 'Relist' : 'Publish'}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="inventory-empty">
          <p className="soft">{listings.length ? 'No cars match these filters.' : 'Your inventory is empty. Add a car to get started.'}</p>
          {(query || filter !== 'all') && <button className="linkish" type="button" onClick={() => { setQuery(''); setFilter('all'); }}>Clear filters</button>}
        </div>
      )}
    </section>
  );
}

import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { setDealer, setHidden, setReport } from './actions';
import { DealerTop } from '@/components/DealerTop';
import { carName, daysSince, money, photoUrl } from '@/lib/format';
import { isAdmin } from '@/lib/supabase/server';
import type { Car, Dealer, PriceReport } from '@/lib/types';
export const metadata: Metadata = { title: 'Owner', robots: { index: false } };
export const dynamic = 'force-dynamic';

function Act({ run, data, label, main }: { run: (f: FormData) => Promise<void>; data: Record<string, string>; label: string; main?: boolean }) {
  return <form action={run}>{Object.entries(data).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}<button className={main ? 'btn' : 'btn line'}>{label}</button></form>;
}

export default async function Admin({ searchParams }: { searchParams: Promise<{ q?: string | string[]; status?: string | string[] }> }) {
  const { db, admin } = await isAdmin(); if (!admin) notFound();
  const filters = await searchParams;
  const search = (typeof filters.q === 'string' ? filters.q : '').trim().slice(0, 80).toLocaleLowerCase();
  const statusValue = typeof filters.status === 'string' ? filters.status : '';
  const statusFilter = ['pending', 'approved', 'suspended'].includes(statusValue) ? statusValue : 'all';
  const since = new Date(Date.now() - 30 * 86400000).toISOString();
  const [d, r, c, q] = await Promise.all([
    db.from('dealers').select('id,name,omvic,city,status,created_at,dealer_private(phone,email)').order('created_at').limit(1000),
    db.from('reports').select('*,cars(id,year,make,model,trim,status,photos,dealers(name))').neq('status', 'closed').order('created_at').limit(200),
    db.from('cars').select('id,status,dealer_id').limit(1000), db.from('requests').select('dealer_id,status').gte('created_at', since).limit(1000),
  ]);
  const e = d.error ?? r.error ?? c.error ?? q.error; if (e) throw new Error(e.message);
  type D = Dealer & { created_at: string; dealer_private: { phone: string; email: string } | null };
  type R = PriceReport & { cars: Pick<Car, 'id' | 'year' | 'make' | 'model' | 'trim' | 'status' | 'photos'> & { dealers: { name: string } } };
  const dealers = d.data as unknown as D[], reports = r.data as unknown as R[], cars = c.data as { status: string; dealer_id: string }[], asks = q.data as { dealer_id: string; status: string }[];
  const waiting = dealers.filter(x => x.status === 'pending' && x.dealer_private), n = waiting.length + reports.filter(x => x.status === 'open' || x.dealer_reply).length;
  const liveCars = cars.filter(x => x.status === 'live').length, newLeads = asks.filter(x => x.status === 'new').length;
  const byDealer = new Map<string, { live: number; leads: number }>();
  dealers.forEach(x => byDealer.set(x.id, { live: 0, leads: 0 }));
  cars.filter(x => x.status === 'live').forEach(x => { const row = byDealer.get(x.dealer_id); if (row) row.live++; });
  asks.filter(x => x.status === 'new').forEach(x => { const row = byDealer.get(x.dealer_id); if (row) row.leads++; });
  const visibleDealers = dealers.filter(x => (statusFilter === 'all' || x.status === statusFilter) && (!search || `${x.name} ${x.city} ${x.omvic}`.toLocaleLowerCase().includes(search)));
  const cityOf = new Map(dealers.map(x => [x.id, x.city.trim()])), towns = new Map<string, { cars: number; asks: number }>(), town = (id: string) => { const k = cityOf.get(id) ?? 'Unknown'; if (!towns.has(k)) towns.set(k, { cars: 0, asks: 0 }); return towns.get(k)!; };
  cars.filter(x => x.status === 'live').forEach(x => town(x.dealer_id).cars++); asks.forEach(x => town(x.dealer_id).asks++);
  const top = [...towns].sort((a, b) => b[1].cars - a[1].cars), most = Math.max(1, ...top.map(t => t[1].cars));
  return (
    <><DealerTop /><main className="wrap page">
      <section className="stack">
        <div><p className="soft" style={{ marginBottom: 10 }}>PLAINLOT · MASTER ADMIN</p><h1>Marketplace control</h1><p className="soft" style={{ marginTop: 10, maxWidth: 700 }}>A live view of dealer onboarding, inventory quality, and buyer activity across the marketplace.</p></div>
        <div className="stats"><div><strong>{dealers.length}</strong><span className="soft">registered dealers</span></div><div><strong>{dealers.filter(x => x.status === 'pending').length}</strong><span className="soft">awaiting review</span></div><div><strong>{liveCars}</strong><span className="soft">cars live</span></div><div><strong>{newLeads}</strong><span className="soft">new buyer requests · 30 days</span></div></div>
        <nav className="row" aria-label="Master admin sections"><a href="#attention">Needs attention</a><a href="#dealers">Dealer directory</a><a href="#markets">Market activity</a></nav>
      </section>
      <section id="attention" className="stack" style={{ gap: 24 }}><div><h2>Needs your attention</h2><p className="soft" style={{ marginTop: 8 }}>{n === 0 ? 'No dealer applications or price reports need a decision right now.' : n === 1 ? 'One application or report needs your decision.' : `${n} applications and reports need your decision.`}</p></div>
        {(reports.length > 0 || waiting.length > 0) && <div className="card jobs">
          {reports.map(x => <article key={x.id}>{x.cars.photos[0] && <img src={photoUrl(x.cars.photos[0].path, true)} alt="" />}<div className="grow"><h3>{x.quoted > x.advertised ? `A buyer was quoted ${money(x.quoted - x.advertised)} more than the ad` : 'A buyer reported a different price'}</h3><p className="soft">{carName(x.cars)}, {x.cars.dealers.name}. Ad {money(x.advertised)}, quoted {money(x.quoted)}. {x.note} Buyer: {x.contact}.</p>{x.dealer_reply ? <p style={{ marginTop: 6 }}>Dealer: &ldquo;{x.dealer_reply}&rdquo;</p> : x.status === 'asked' && <p style={{ marginTop: 6 }}>Waiting for the dealer to reply.</p>}</div>
            <div className="row" style={{ gap: 8 }}>{x.status === 'open' && <Act run={setReport} data={{ id: x.id, status: 'asked' }} label="Ask the dealer why" main />}{x.cars.status === 'live' && <Act run={setHidden} data={{ car: x.cars.id, hide: '1' }} label="Hide the ad" />}{x.cars.status === 'hidden' && <Act run={setHidden} data={{ car: x.cars.id, hide: '0' }} label="Show the ad again" />}<Act run={setReport} data={{ id: x.id, status: 'closed' }} label="Close it" /></div></article>)}
          {waiting.map(x => <article key={x.id}><div className="grow"><h3>{x.name} wants to join</h3><p className="soft">{x.city}. OMVIC registration {x.omvic}. {x.dealer_private?.phone}, {x.dealer_private?.email}. Applied {daysSince(x.created_at) === 0 ? 'today' : `${daysSince(x.created_at)} days ago`}. <a href="https://www.omvic.ca" target="_blank" rel="noopener noreferrer">Check it with OMVIC</a> first.</p></div><div className="row" style={{ gap: 8 }}><Act run={setDealer} data={{ id: x.id, status: 'approved' }} label="Approve" main /><Act run={setDealer} data={{ id: x.id, status: 'suspended' }} label="Turn down" /></div></article>)}
        </div>}</section>
      <section id="markets" className="stack"><div><h2>Cars and interest by city</h2><p className="soft" style={{ marginTop: 6 }}>Many requests and few cars means that&rsquo;s where to sign up dealers next. Requests are from the last 30 days.</p></div>
        {top.length ? <div className="list num">{top.map(([k, v]) => <div key={k} className="row" style={{ gap: '6px 20px' }}><span style={{ flex: '0 0 130px', fontWeight: 500 }}>{k}</span><span className="grow" aria-hidden><i style={{ display: 'block', height: 14, borderRadius: 3, background: 'var(--ink)', width: `${Math.max(1, (v.cars / most) * 100)}%` }} /></span><span className="soft">{v.cars} car{v.cars === 1 ? '' : 's'}, {v.asks} request{v.asks === 1 ? '' : 's'}</span></div>)}</div> : <p className="soft">No cars are live yet.</p>}</section>
      <section id="dealers" className="stack"><div><h2>Dealer directory</h2><p className="soft" style={{ marginTop: 8 }}>Search business name, city, or OMVIC registration. Review active inventory and new buyer interest at a glance.</p></div>
        <form method="get" className="row end" role="search" aria-label="Filter dealers">
          <label className="field" style={{ flex: '2 1 280px' }}>Search dealers<input type="search" name="q" maxLength={80} defaultValue={typeof filters.q === 'string' ? filters.q : ''} placeholder="Name, city, or registration" /></label>
          <label className="field" style={{ flex: '1 1 180px' }}>Account status<select name="status" defaultValue={statusFilter}><option value="all">All statuses</option><option value="pending">Waiting</option><option value="approved">Approved</option><option value="suspended">Suspended</option></select></label>
          <button className="btn" type="submit">Apply filters</button>{(search || statusFilter !== 'all') && <Link className="btn line" href="/admin#dealers">Clear</Link>}
        </form>
        <p className="soft">Showing {visibleDealers.length} of {dealers.length} dealers</p>
        {visibleDealers.length ? <div className="scroll"><table><thead><tr><th scope="col">Dealer</th><th scope="col">City</th><th scope="col">OMVIC</th><th scope="col" className="r">Live cars</th><th scope="col" className="r">New leads · 30d</th><th scope="col">Status</th><th scope="col"><span className="soft">Change</span></th></tr></thead><tbody>{visibleDealers.map(x => { const counts = byDealer.get(x.id) ?? { live: 0, leads: 0 }; return <tr key={x.id}><th scope="row">{x.name}</th><td>{x.city}</td><td>{x.omvic}</td><td className="r">{counts.live}</td><td className="r">{counts.leads}</td><td>{{ pending: 'Waiting', approved: 'Approved', suspended: 'Suspended' }[x.status]}</td><td>{x.status === 'approved' ? <Act run={setDealer} data={{ id: x.id, status: 'suspended' }} label="Suspend" /> : x.status === 'suspended' ? <Act run={setDealer} data={{ id: x.id, status: 'approved' }} label="Approve" /> : <div className="row" style={{ gap: 8 }}><Act run={setDealer} data={{ id: x.id, status: 'approved' }} label="Approve" main /><Act run={setDealer} data={{ id: x.id, status: 'suspended' }} label="Turn down" /></div>}</td></tr>; })}</tbody></table></div> : <p className="soft">No dealers match those filters.</p>}
      </section>
      <p><Link href="/">See the site</Link></p>
    </main></>
  );
}

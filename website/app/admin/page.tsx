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

export default async function Admin() {
  const { db, admin } = await isAdmin(); if (!admin) notFound();
  const since = new Date(Date.now() - 30 * 86400000).toISOString();
  const [d, r, c, q] = await Promise.all([
    db.from('dealers').select('id,name,omvic,city,status,created_at,dealer_private(phone,email)').order('created_at').limit(1000),
    db.from('reports').select('*,cars(id,year,make,model,trim,status,photos,dealers(name))').neq('status', 'closed').order('created_at').limit(200),
    db.from('cars').select('id,status,dealer_id').in('status', ['live', 'hidden']).limit(1000), db.from('requests').select('dealer_id').gte('created_at', since).limit(1000),
  ]);
  const e = d.error ?? r.error ?? c.error ?? q.error; if (e) throw new Error(e.message);
  type D = Dealer & { created_at: string; dealer_private: { phone: string; email: string } | null };
  type R = PriceReport & { cars: Pick<Car, 'id' | 'year' | 'make' | 'model' | 'trim' | 'status' | 'photos'> & { dealers: { name: string } } };
  const dealers = d.data as unknown as D[], reports = r.data as unknown as R[], cars = c.data as { status: string; dealer_id: string }[], asks = q.data as { dealer_id: string }[];
  const waiting = dealers.filter(x => x.status === 'pending' && x.dealer_private), n = waiting.length + reports.filter(x => x.status === 'open' || x.dealer_reply).length;
  const cityOf = new Map(dealers.map(x => [x.id, x.city.trim()])), towns = new Map<string, { cars: number; asks: number }>(), town = (id: string) => { const k = cityOf.get(id) ?? 'Unknown'; if (!towns.has(k)) towns.set(k, { cars: 0, asks: 0 }); return towns.get(k)!; };
  cars.filter(x => x.status === 'live').forEach(x => town(x.dealer_id).cars++); asks.forEach(x => town(x.dealer_id).asks++);
  const top = [...towns].sort((a, b) => b[1].cars - a[1].cars), most = Math.max(1, ...top.map(t => t[1].cars));
  return (
    <><DealerTop /><main className="wrap page">
      <section className="stack" style={{ gap: 24 }}><h1>{n === 0 ? 'Nothing needs you right now' : n === 1 ? 'One thing needs your decision' : `${n} things need your decision`}</h1>
        {(reports.length > 0 || waiting.length > 0) && <div className="card jobs">
          {reports.map(x => <article key={x.id}>{x.cars.photos[0] && <img src={photoUrl(x.cars.photos[0].path, true)} alt="" />}<div className="grow"><h3>{x.quoted > x.advertised ? `A buyer was quoted ${money(x.quoted - x.advertised)} more than the ad` : 'A buyer reported a different price'}</h3><p className="soft">{carName(x.cars)}, {x.cars.dealers.name}. Ad {money(x.advertised)}, quoted {money(x.quoted)}. {x.note} Buyer: {x.contact}.</p>{x.dealer_reply ? <p style={{ marginTop: 6 }}>Dealer: &ldquo;{x.dealer_reply}&rdquo;</p> : x.status === 'asked' && <p style={{ marginTop: 6 }}>Waiting for the dealer to reply.</p>}</div>
            <div className="row" style={{ gap: 8 }}>{x.status === 'open' && <Act run={setReport} data={{ id: x.id, status: 'asked' }} label="Ask the dealer why" main />}{x.cars.status === 'live' && <Act run={setHidden} data={{ car: x.cars.id, hide: '1' }} label="Hide the ad" />}{x.cars.status === 'hidden' && <Act run={setHidden} data={{ car: x.cars.id, hide: '0' }} label="Show the ad again" />}<Act run={setReport} data={{ id: x.id, status: 'closed' }} label="Close it" /></div></article>)}
          {waiting.map(x => <article key={x.id}><div className="grow"><h3>{x.name} wants to join</h3><p className="soft">{x.city}. OMVIC registration {x.omvic}. {x.dealer_private?.phone}, {x.dealer_private?.email}. Applied {daysSince(x.created_at) === 0 ? 'today' : `${daysSince(x.created_at)} days ago`}. <a href="https://www.omvic.ca" target="_blank" rel="noopener noreferrer">Check it with OMVIC</a> first.</p></div><div className="row" style={{ gap: 8 }}><Act run={setDealer} data={{ id: x.id, status: 'approved' }} label="Approve" main /><Act run={setDealer} data={{ id: x.id, status: 'suspended' }} label="Turn down" /></div></article>)}
        </div>}</section>
      <section className="stack"><div><h2>Cars and interest by city</h2><p className="soft" style={{ marginTop: 6 }}>Many requests and few cars means that&rsquo;s where to sign up dealers next. Requests are from the last 30 days.</p></div>
        {top.length ? <div className="list num">{top.map(([k, v]) => <div key={k} className="row" style={{ gap: '6px 20px' }}><span style={{ flex: '0 0 130px', fontWeight: 500 }}>{k}</span><span className="grow" aria-hidden><i style={{ display: 'block', height: 14, borderRadius: 3, background: 'var(--ink)', width: `${Math.max(1, (v.cars / most) * 100)}%` }} /></span><span className="soft">{v.cars} car{v.cars === 1 ? '' : 's'}, {v.asks} request{v.asks === 1 ? '' : 's'}</span></div>)}</div> : <p className="soft">No cars are live yet.</p>}</section>
      <section className="stack"><h2>Dealers</h2>{dealers.length ? <div className="scroll"><table><thead><tr><th scope="col">Dealer</th><th scope="col">City</th><th scope="col">OMVIC</th><th scope="col" className="r">Live cars</th><th scope="col">Status</th><th scope="col"><span className="soft">Change</span></th></tr></thead><tbody>{dealers.map(x => <tr key={x.id}><th scope="row">{x.name}</th><td>{x.city}</td><td>{x.omvic}</td><td className="r">{cars.filter(y => y.dealer_id === x.id && y.status === 'live').length}</td><td>{{ pending: 'Waiting', approved: 'Approved', suspended: 'Suspended' }[x.status]}</td><td>{x.status === 'approved' ? <Act run={setDealer} data={{ id: x.id, status: 'suspended' }} label="Suspend" /> : x.status === 'suspended' ? <Act run={setDealer} data={{ id: x.id, status: 'approved' }} label="Approve" /> : null}</td></tr>)}</tbody></table></div> : <p className="soft">No dealers yet.</p>}</section>
      <p><Link href="/">See the site</Link></p>
    </main></>
  );
}

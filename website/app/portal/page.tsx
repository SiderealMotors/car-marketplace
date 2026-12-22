import Link from 'next/link';
import { answerRequest } from './actions';
import { DealerTop } from '@/components/DealerTop';
import { ReplyForm } from '@/components/PortalForms';
import { carName, daysSince, money, niceDay, photoUrl } from '@/lib/format';
import { checks } from '@/lib/rules';
import { site } from '@/lib/site';
import { requireDealer } from '@/lib/supabase/server';
import type { Car, PriceReport, VisitRequest } from '@/lib/types';

const reach = (c: string) => c.includes('@') ? `mailto:${c}` : `tel:${c.replace(/[^\d+]/g, '')}`;

export default async function Portal() {
  const { db, user, dealer } = await requireDealer();
  const [cars, reqs, reps, views, admin] = await Promise.all([
    db.from('cars').select('*').eq('dealer_id', dealer.id).order('created_at', { ascending: false }).limit(500),
    db.from('requests').select('*').eq('dealer_id', dealer.id).order('created_at', { ascending: false }).limit(200),
    db.rpc('my_reports'), db.from('car_views').select('car_id,n'), db.from('admins').select('user_id').eq('user_id', user.id).maybeSingle(),
  ]);
  const err = cars.error ?? reqs.error ?? reps.error; if (err) throw new Error(err.message);
  const all = cars.data as Car[], requests = reqs.data as VisitRequest[], reports = reps.data as PriceReport[], by = new Map(all.map(c => [c.id, c]));
  const seen = new Map((views.data ?? []).map(v => [v.car_id as string, v.n as number]));
  const live = all.filter(c => c.status === 'live').sort((a, b) => daysSince(b.published_at) - daysSince(a.published_at)), rest = all.filter(c => c.status !== 'live');
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Toronto' });
  const fresh = requests.filter(r => r.status === 'new'), booked = requests.filter(r => r.status === 'confirmed' && r.day >= today).sort((a, b) => a.day.localeCompare(b.day));
  const old = live.filter(c => daysSince(c.published_at) > site.targetDays), thin = live.filter(c => c.photos.length < 5), ready = rest.filter(c => c.status === 'draft' && checks(c).every(x => x.ok));
  const jobs = fresh.length + reports.filter(r => !r.dealer_reply).length + old.length + thin.length + ready.length;
  const Pic = ({ c }: { c?: Car }) => c?.photos[0] ? <img src={photoUrl(c.photos[0].path, true)} alt="" /> : null;
  const week = requests.filter(r => daysSince(r.created_at) < 7).length;
  return (
    <><DealerTop admin={!!admin.data} />
      <main className="wrap page">
        {dealer.status === 'pending' && <div className="msg row between"><span>We&rsquo;re checking your OMVIC registration. Add your cars now, and publish them once you&rsquo;re approved.</span><Link href="/portal/join">Edit your details</Link></div>}
        {dealer.status === 'suspended' && <p className="msg bad">Your account is suspended, so your cars are off the site. Write to {site.contactEmail}.</p>}
        <section className="stack" style={{ gap: 24 }}>
          <div className="row between"><h1>{!all.length ? 'Add your first car' : jobs === 0 ? 'Nothing to do right now' : jobs === 1 ? 'One thing to do' : `${jobs} things to do`}</h1><Link className="btn" href="/portal/new">Add a car</Link></div>
          {(jobs > 0 || reports.length > 0) && <div className="card jobs">
            {reports.map(r => <article key={r.id}><Pic c={by.get(r.car_id)} /><div className="grow"><h3>A buyer was quoted {money(r.quoted)}, but the ad said {money(r.advertised)}</h3><p className="soft">{by.has(r.car_id) ? carName(by.get(r.car_id)!) : ''}. {r.note || 'No other details.'} {r.dealer_reply ? 'You replied. We\u2019re looking at it.' : 'Tell us what happened.'}</p></div><ReplyForm id={r.id} was={r.dealer_reply} /></article>)}
            {fresh.map(r => <article key={r.id}><Pic c={by.get(r.car_id)} /><div className="grow"><h3>{r.name} wants to see the {carName(by.get(r.car_id)!)}</h3><p className="soft">{niceDay(r.day)}, {r.part.toLowerCase()}. <a href={reach(r.contact)}>{r.contact}</a>{r.message ? `. \u201c${r.message}\u201d` : ''}</p></div>
              <div className="row" style={{ gap: 8 }}><form action={answerRequest}><input type="hidden" name="id" value={r.id} /><button className="btn" name="status" value="confirmed">I&rsquo;ve confirmed it</button></form><form action={answerRequest}><input type="hidden" name="id" value={r.id} /><button className="btn line" name="status" value="declined">Decline</button></form></div></article>)}
            {ready.map(c => <article key={c.id}><Pic c={c} /><div className="grow"><h3>The {carName(c)} is ready to publish</h3><p className="soft">Every check passes.</p></div><Link className="btn" href={`/portal/cars/${c.id}`}>Open it</Link></article>)}
            {old.map(c => <article key={c.id}><Pic c={c} /><div className="grow"><h3>The {carName(c)} has been listed {daysSince(c.published_at)} days</h3><p className="soft">It&rsquo;s past your {site.targetDays}-day target at {money(c.cash_price ?? 0)}. Look at the price and photos.</p></div><Link className="btn line" href={`/portal/cars/${c.id}`}>Review it</Link></article>)}
            {thin.map(c => <article key={`p${c.id}`}><Pic c={c} /><div className="grow"><h3>The {carName(c)} has {c.photos.length} photo{c.photos.length === 1 ? '' : 's'}</h3><p className="soft">Add the back, both sides, the inside and the odometer.</p></div><Link className="btn line" href={`/portal/cars/${c.id}`}>Add photos</Link></article>)}
          </div>}
        </section>
        {booked.length > 0 && <section className="stack"><h2>Coming in</h2><div className="list">{booked.map(r => <div key={r.id} className="row between"><span><strong style={{ fontWeight: 500 }}>{niceDay(r.day)}, {r.part.toLowerCase()}</strong>. {r.name}, {by.has(r.car_id) ? carName(by.get(r.car_id)!) : ''}</span><a href={reach(r.contact)}>{r.contact}</a></div>)}</div></section>}
        {live.length > 0 && <section className="stack"><h2>On the site</h2><div className="scroll"><table><thead><tr><th scope="col">Car</th><th scope="col" className="r">Cash price</th><th scope="col">Days listed, target {site.targetDays}</th><th scope="col" className="r">Views</th><th scope="col" className="r">Requests</th></tr></thead><tbody>
          {live.map(c => { const d = daysSince(c.published_at); return <tr key={c.id}><th scope="row"><Link href={`/portal/cars/${c.id}`}>{carName(c)}</Link></th><td className="r">{money(c.cash_price ?? 0)}</td><td><span className="age"><span>{d}</span><span className="t" aria-hidden><i className={d > site.targetDays ? 'late' : ''} style={{ width: `${Math.min(100, (d / (site.targetDays * 2)) * 100)}%` }} /><b /></span></span></td><td className="r">{seen.get(c.id) ?? 0}</td><td className="r">{requests.filter(r => r.car_id === c.id).length}</td></tr>; })}
        </tbody></table></div></section>}
        {rest.length > 0 && <section className="stack"><h2>Not on the site</h2><div className="list">{rest.map(c => <div key={c.id} className="row between"><Link href={`/portal/cars/${c.id}`} style={{ fontWeight: 500 }}>{carName(c)}</Link><span className={`tag${c.status === 'hidden' ? ' bad' : ''}`}>{{ draft: 'Draft', sold: 'Sold', hidden: 'Hidden after a price report', live: '' }[c.status]}</span></div>)}</div></section>}
        {live.length > 0 && <section className="stats"><div><strong>{live.length}</strong><span className="soft">on the site</span></div><div><strong>{live.reduce((n, c) => n + (seen.get(c.id) ?? 0), 0)}</strong><span className="soft">views of those cars so far</span></div><div><strong>{week}</strong><span className="soft">visit requests in 7 days</span></div></section>}
      </main></>
  );
}

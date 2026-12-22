'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import type { Car } from '@/lib/types';
import { carName, money, num, photoUrl } from '@/lib/format';
import { NEEDS, parse, rank, reason, total, type Need } from '@/lib/search';
import { site } from '@/lib/site';

export function Search({ cars }: { cars: Car[] }) {
  const { floor, ceil } = useMemo(() => {
    const t = cars.map(total);
    return { floor: Math.floor(Math.min(...t) / 1000) * 1000, ceil: Math.ceil(Math.max(...t) / 1000) * 1000 };
  }, [cars]);
  const [text, setText] = useState('');
  const [picked, setPicked] = useState<Need[]>([]);
  const [limit, setLimit] = useState(ceil);
  const [sel, setSel] = useState<string | null>(null);

  const said = useMemo(() => parse(text, cars), [text, cars]);
  const { good, near, fits } = rank(cars, picked, limit, said.filters);
  const list = good.length ? good : near;
  const top = cars.find(c => c.id === sel) ?? list[0];
  const first = top.photos[0];
  const step = Math.max(500, Math.round((ceil - floor) / 60 / 500) * 500);

  function type(v: string) {
    const p = parse(v, cars);
    setText(v); setSel(null); setPicked(p.needs);
    setLimit(p.budget ? Math.min(Math.max(p.budget, floor), ceil) : ceil);
  }
  const kms = cars.map(c => c.km ?? 0), k0 = Math.min(...kms), k1 = Math.max(...kms), kp = Math.max(5000, (k1 - k0) * 0.12), kl = Math.max(0, k0 - kp), kr = k1 + kp;
  const pad = Math.max(1000, (ceil - floor) * 0.12), y = (v: number) => ((v - floor + pad) / (ceil - floor + 2 * pad)) * 100;

  return (
    <>
      <div className="wrap" style={{ paddingTop: 20 }}>
        <h1>{site.tagline}</h1>
        <div className="bar">
          <label className="ask">What are you looking for?<input type="text" value={text} onChange={e => type(e.target.value)} placeholder="Good in snow, under 28k" enterKeyHint="search" autoComplete="off" maxLength={200} /></label>
          <label className="most"><span style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>Most you&rsquo;ll pay, {site.taxLabel} in <strong className="num" style={{ fontWeight: 500, fontSize: 16, color: 'var(--pale)' }}>{limit >= ceil ? 'No limit' : money(limit)}</strong></span>
            <input type="range" min={floor} max={ceil} step={step} value={limit} onChange={e => { const v = Number(e.target.value); setLimit(v + step > ceil ? ceil : v); setSel(null); }} /></label>
          <fieldset><legend>It has to be good for</legend><div className="chips">
            {NEEDS.map(n => <button key={n.id} type="button" className="chip" aria-pressed={picked.includes(n.id)} onClick={() => { setPicked(p => p.includes(n.id) ? p.filter(x => x !== n.id) : [...p, n.id]); setSel(null); }}>{n.label}</button>)}
          </div></fieldset>
        </div>
        {text.trim().length > 2 && !said.filters.length && !said.needs.length && !said.budget && <p className="soft small" style={{ marginTop: 12 }}>We didn&rsquo;t catch that. Try a make, a price or what you need it for.</p>}
        {said.filters.length > 0 && <p className="soft small" style={{ marginTop: 12 }}>Also looking for: {said.filters.map(f => f.label).join(', ')}</p>}
        <div className={first?.studio ? 'stage' : 'stage has-lot'}>{first && <img key={top.id} className={first.studio ? 'studio fade' : 'lot fade'} src={photoUrl(first.path)} alt={carName(top)} />}</div>
        <div className="row between end" style={{ paddingTop: 14, gap: '20px 40px' }}>
          <div className="grow"><h2 style={{ fontSize: 26 }}>{carName(top)}</h2><p className="soft" style={{ marginTop: 6, maxWidth: 480 }} aria-live="polite">{reason(top, picked, limit, limit < ceil)}</p></div>
          <div className="small"><div className="soft">Cash total with {site.taxLabel}</div><div className="num" style={{ fontSize: 44, lineHeight: 1.08, fontWeight: 500, letterSpacing: '-.04em' }}>{money(total(top))}</div><div className="soft">{money(top.cash_price ?? 0)} plus tax. Licensing extra.</div></div>
          <Link className="btn" href={`/cars/${top.id}`}>Inspect this car</Link>
        </div>
      </div>
      <div className="wrap results">
        <section className="stack">
          <h2 style={{ fontSize: 22 }}>{good.length ? (good.length === 1 ? '1 car fits' : `${good.length} cars fit, cheapest first`) : 'Nothing fits exactly. These come closest'}</h2>
          <div className="cars">
            {list.slice(0, 60).map(c => (
              <Link key={c.id} href={`/cars/${c.id}`} className="car" style={{ textDecoration: 'none' }}>
                {c.photos[0] && <img src={photoUrl(c.photos[0].path, true)} alt="" loading="lazy" />}
                <span><span><span style={{ fontWeight: 500 }}>{carName(c)}</span><br /><span className="soft tiny num">{num(c.km ?? 0)} km{c.dealers?.city ? `, ${c.dealers.city}` : ''}</span></span><span className="num" style={{ textAlign: 'right' }}><span style={{ fontSize: 20, fontWeight: 500 }}>{money(total(c))}</span><br /><span className="soft tiny">with {site.taxLabel}</span></span></span>
              </Link>
            ))}
          </div>
          {list.length > 60 && <p className="soft">Showing the 60 cheapest. Narrow your search to see the rest.</p>}
        </section>
        {cars.length > 2 && <section className="stack">
          <h2 style={{ fontSize: 22 }}>Price against distance driven</h2>
          <div className="plot">
            {limit < ceil && <><div className="limit" style={{ height: `${y(limit)}%` }} /><span className="lbl" style={{ bottom: `${y(limit)}%` }}>Your limit</span></>}
            {cars.slice(0, 150).map(c => { const x = (((c.km ?? 0) - kl) / (kr - kl)) * 100, on = c.id === top.id; return (
              <button key={c.id} type="button" className={`dot${fits(c) ? ' fit' : ''}${x > 60 ? ' flip' : ''}`} aria-pressed={on} aria-label={`${carName(c)}, ${money(total(c))}, ${num(c.km ?? 0)} km`} onClick={() => { setSel(c.id); window.scrollTo({ top: 0 }); }} style={{ left: `${x}%`, bottom: `${y(total(c))}%` }}><i />{on && <b>{[c.make, c.model].join(' ')}</b>}</button>); })}
          </div>
          <div className="row between tiny soft num" style={{ marginTop: -8 }}><span>{num(Math.round(kl / 1000) * 1000)} km</span><span>{num(Math.round(kr / 1000) * 1000)} km</span></div>
          <p className="soft">Lower costs less. Further left has been driven less. Select a point to bring that car up.</p>
        </section>}
      </div>
    </>
  );
}

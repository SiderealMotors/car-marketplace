'use client';
import { useRef, useState } from 'react';
import type { Feature, Photo } from '@/lib/types';
import { photoUrl } from '@/lib/format';

export function Gallery({ photos, name, features, children }: { photos: Photo[]; name: string; features: Feature[]; children: React.ReactNode }) {
  const [i, setI] = useState(0);
  const x = useRef<number | null>(null), view = useRef<HTMLDivElement>(null);
  const cur = photos[i], many = photos.length > 1;
  const step = (d: number) => setI(v => (v + d + photos.length) % photos.length);
  const show = (p: string) => { const k = photos.findIndex(f => f.path === p); if (k >= 0) { setI(k); view.current?.scrollIntoView({ block: 'start' }); } };
  return (
    <>
      <div className="wrap stack" style={{ paddingBottom: 40, gap: 14 }}>
        <div ref={view} className="view" onPointerDown={e => { x.current = e.clientX; }} onPointerUp={e => { if (x.current === null || !many) return; const d = e.clientX - x.current; x.current = null; if (Math.abs(d) > 40) step(d < 0 ? 1 : -1); }}>
          {cur && <img key={cur.path} className={cur.studio ? 'studio fade' : 'fade'} src={photoUrl(cur.path)} alt={`${name}, photo ${i + 1} of ${photos.length}`} draggable={false} />}
          {many && <><button type="button" className="arrow" style={{ left: 14 }} aria-label="Previous photo" onClick={() => step(-1)}><svg aria-hidden width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12.5 4 6.5 10l6 6" /></svg></button><button type="button" className="arrow" style={{ right: 14 }} aria-label="Next photo" onClick={() => step(1)}><svg aria-hidden width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="m7.5 4 6 6-6 6" /></svg></button></>}
        </div>
        {cur?.studio && <p className="soft small">The dealer replaced the background in this photo.</p>}
        {many && <div className="strip">{photos.map((p, k) => <button key={p.path} type="button" aria-pressed={k === i} aria-label={`Show photo ${k + 1}`} onClick={() => setI(k)}><img src={photoUrl(p.path, true)} alt="" loading="lazy" /></button>)}</div>}
        {children}
      </div>
      {features.length > 0 && <div style={{ background: 'var(--paper)', color: 'var(--ink)' }}><div className="wrap" style={{ paddingTop: 52 }}>
        <h2>Features</h2>{features.some(f => f.p) && <p style={{ marginTop: 6, color: 'var(--soft)' }}>Select one with a picture and we show you where it is.</p>}
        <div className="list" style={{ marginTop: 18, columnGap: 48, display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,300px),1fr))' }}>
          {features.map(f => f.p && photos.some(p => p.path === f.p) ? <button key={f.t} type="button" onClick={() => show(f.p!)}><img src={photoUrl(f.p, true)} alt="" loading="lazy" /><span style={{ fontWeight: 500 }}>{f.t}</span></button> : <div key={f.t} style={{ fontWeight: 500 }}>{f.t}</div>)}
        </div>
      </div></div>}
    </>
  );
}

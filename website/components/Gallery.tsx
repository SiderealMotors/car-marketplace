'use client';
import { useRef, useState } from 'react';
import type { Feature, Photo } from '@/lib/types';
import { photoUrl } from '@/lib/format';

type ViewMode = 'exterior' | 'interior';

export function Gallery({ photos, name, features, children }: { photos: Photo[]; name: string; features: Feature[]; children: React.ReactNode }) {
  const [mode, setMode] = useState<ViewMode>('exterior'), [i, setI] = useState(0);
  const x = useRef<number | null>(null), view = useRef<HTMLDivElement>(null);
  const frames = photos.filter(photo => (photo.view ?? 'exterior') === mode), interior = photos.some(photo => photo.view === 'interior');
  const index = Math.min(i, Math.max(0, frames.length - 1)), cur = frames[index], many = frames.length > 1;
  const step = (d: number) => setI(v => (v + d + frames.length) % frames.length);
  const show = (path: string) => {
    const photo = photos.find(item => item.path === path);
    if (!photo) return;
    const nextMode = photo.view ?? 'exterior';
    setMode(nextMode); setI(photos.filter(item => (item.view ?? 'exterior') === nextMode).findIndex(item => item.path === path));
    view.current?.scrollIntoView({ block: 'start' });
  };
  return (
    <>
      <div className="wrap stack" style={{ paddingBottom: 40, gap: 14 }}>
        <div className="seg vehicle-views" role="group" aria-label="Photo view">
          <button type="button" aria-pressed={mode === 'exterior'} onClick={() => { setMode('exterior'); setI(0); }}>Exterior</button>
          <button type="button" aria-label={interior ? 'Interior' : 'Interior photos not available'} aria-pressed={mode === 'interior'} onClick={() => { setMode('interior'); setI(0); }} disabled={!interior}>Interior</button>
        </div>
        <div ref={view} className="view turntable" onPointerDown={e => { x.current = e.clientX; }} onPointerUp={e => { if (x.current === null || !many) return; const d = e.clientX - x.current; x.current = null; if (Math.abs(d) > 40) step(d < 0 ? 1 : -1); }}>
          {cur ? <img key={cur.path} className="fade" src={photoUrl(cur.path)} alt={`${name}, ${mode} angle ${index + 1} of ${frames.length}`} draggable={false} /> : <p className="vehicle-view-empty">{mode === 'interior' ? 'Interior photos aren’t available yet.' : 'Photos aren’t available yet.'}</p>}
          {many && <><button type="button" className="arrow" style={{ left: 14 }} aria-label="Previous angle" onClick={() => step(-1)}><svg aria-hidden width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12.5 4 6.5 10l6 6" /></svg></button><button type="button" className="arrow" style={{ right: 14 }} aria-label="Next angle" onClick={() => step(1)}><svg aria-hidden width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="m7.5 4 6 6-6 6" /></svg></button></>}
        </div>
        {cur?.studio && <p className="soft small">Studio-prepared photo.</p>}
        {mode === 'exterior' && many && <label className="vehicle-rotation">Rotate exterior view
          <input type="range" min={0} max={frames.length - 1} step={1} value={index} aria-valuetext={`Angle ${index + 1} of ${frames.length}`} onChange={event => setI(Number(event.target.value))} />
          <span className="soft small">Angle {index + 1} of {frames.length} · Drag the slider to move through the uploaded angles</span>
        </label>}
        {many && <div className="strip">{frames.map((photo, k) => <button key={photo.path} type="button" aria-pressed={k === index} aria-label={`Show ${mode} angle ${k + 1}`} onClick={() => setI(k)}><img src={photoUrl(photo.path, true)} alt="" loading="lazy" /></button>)}</div>}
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

'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { deleteDraft, removeCarPhotoBackground, saveCar, setStatus } from '@/app/portal/actions';
import { carName, money, photoUrl, withTax } from '@/lib/format';
import { checks } from '@/lib/rules';
import { site } from '@/lib/site';
import { browserDb } from '@/lib/supabase/client';
import { BODIES, DRIVETRAINS, FEATURES, FUELS, TRANSMISSIONS, type Car, type CarStatus } from '@/lib/types';

// Shrinks a phone photo before upload. Redrawing it also removes the GPS location phones store inside.
async function shrink(file: File, max: number): Promise<Blob> {
  const img = await createImageBitmap(file, { imageOrientation: 'from-image' }), k = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  const g = c.getContext('2d')!; g.fillStyle = '#0D0F11'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height); img.close();
  const make = (type: string) => new Promise<Blob | null>(r => c.toBlob(r, type, 0.84));
  const webp = await make('image/webp');
  const out = webp?.type === 'image/webp' ? webp : await make('image/jpeg');
  if (!out) throw new Error('unreadable'); return out;
}

export function CarEditor({ start, dealer, approved, vin }: { start: Car; dealer: string; approved: boolean; vin?: string }) {
  const [car, setCar] = useState(start), [state, setState] = useState<'saved' | 'saving' | 'error'>('saved'), [note, setNote] = useState(''), [up, setUp] = useState(''), [busy, setBusy] = useState(false), [draggingPhoto, setDraggingPhoto] = useState<string | null>(null), [photoOrderMessage, setPhotoOrderMessage] = useState('');
  const latest = useRef(start), timer = useRef<ReturnType<typeof setTimeout> | null>(null), queue = useRef<Promise<boolean>>(Promise.resolve(true));
  const hidden = car.status === 'hidden';

  function flush() {
    if (timer.current) { clearTimeout(timer.current); timer.current = null; }
    setState('saving');
    queue.current = queue.current.then(async () => {
      const sent = latest.current;
      try { const r = await saveCar(sent.id, sent); if (latest.current === sent) { setState(r.ok ? 'saved' : 'error'); setNote(r.ok ? '' : r.message); } return r.ok; }
      catch { setState('error'); setNote('You seem to be offline. Your last change isn\u2019t saved yet.'); return false; }
    });
    return queue.current;
  }
  function put(change: Partial<Car>) {
    latest.current = { ...latest.current, ...change }; setCar(latest.current); setState('saving');
    if (timer.current) clearTimeout(timer.current); timer.current = setTimeout(() => void flush(), 900);
  }
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (timer.current || state !== 'saved') e.preventDefault(); };
    addEventListener('beforeunload', warn); return () => removeEventListener('beforeunload', warn);
  }, [state]);

  async function status(s: CarStatus) {
    setBusy(true); setNote('');
    if (!(timer.current || state !== 'saved') || await flush()) {
      const r = await setStatus(car.id, s);
      if (r.ok) { latest.current = { ...latest.current, status: s }; setCar(latest.current); } setNote(r.message);
    }
    setBusy(false);
  }
  async function add(files: FileList | null) {
    if (!files?.length) return;
    const room = 40 - latest.current.photos.length, list = [...files].slice(0, room), store = browserDb().storage.from('car-photos'); let bad = 0, backgroundErrors = 0;
    for (const [k, f] of list.entries()) {
      setUp(`Adding photo ${k + 1} of ${list.length}`);
      const uploaded: string[] = [];
      try {
        const [big, small] = [await shrink(f, 1920), await shrink(f, 480)], ext = big.type === 'image/webp' ? 'webp' : 'jpg', base = `${dealer}/${car.id}/${crypto.randomUUID()}`, path = `${base}.${ext}`;
        for (const [p, b] of [[path, big], [`${base}_s.${ext}`, small]] as const) { const { error } = await store.upload(p, b, { contentType: b.type, cacheControl: '31536000' }); if (error) throw error; uploaded.push(p); }
        put({ photos: [...latest.current.photos, { path, view: 'exterior' }] });
        if (!await flush()) { backgroundErrors++; continue; }
        setUp(`Removing background ${k + 1} of ${list.length}`);
        try {
          const result = await removeCarPhotoBackground(car.id, path);
          if (result.ok && result.photoPath) {
            put({ photos: latest.current.photos.map(photo => photo.path === path ? { ...photo, path: result.photoPath!, studio: true } : photo), features: latest.current.features.map(feature => feature.p === path ? { ...feature, p: result.photoPath! } : feature) });
          } else backgroundErrors++;
        } catch { backgroundErrors++; }
      } catch {
        if (uploaded.length) await store.remove(uploaded);
        bad++;
      }
    }
    setUp('');
    if (bad || backgroundErrors) setNote(`${bad ? `${bad} photo${bad > 1 ? 's' : ''} couldn’t be added. ` : ''}${backgroundErrors ? `Background removal didn’t finish for ${backgroundErrors} photo${backgroundErrors > 1 ? 's' : ''}; those originals are still available.` : ''}`);
  }

  async function removeBackground(path: string) {
    setUp('Removing background'); setNote('');
    try {
      if (!await flush()) { setNote('Save your latest changes before processing this photo.'); return; }
      const result = await removeCarPhotoBackground(car.id, path);
      if (result.ok && result.photoPath) {
        put({ photos: latest.current.photos.map(photo => photo.path === path ? { ...photo, path: result.photoPath!, studio: true } : photo), features: latest.current.features.map(feature => feature.p === path ? { ...feature, p: result.photoPath! } : feature) });
      } else setNote(result.message);
    } catch { setNote('Background removal didn’t finish. The photo is still available.'); }
    finally { setUp(''); }
  }
  const photos = car.photos;
  const move = (i: number, d: number) => {
    const next = i + d, current = latest.current.photos;
    if (next < 0 || next >= current.length) return;
    const reordered = [...current]; [reordered[i], reordered[next]] = [reordered[next], reordered[i]];
    put({ photos: reordered });
    setPhotoOrderMessage(`Photo moved to position ${next + 1} of ${current.length}.`);
  };
  const reorderPhotos = (fromPath: string, toPath: string) => {
    const current = latest.current.photos, from = current.findIndex(photo => photo.path === fromPath), to = current.findIndex(photo => photo.path === toPath);
    if (from < 0 || to < 0 || from === to) return;
    const reordered = [...current], [photo] = reordered.splice(from, 1); reordered.splice(to, 0, photo);
    put({ photos: reordered });
    setPhotoOrderMessage(`Photo moved to position ${to + 1} of ${current.length}.`);
  };
  const drop = (i: number) => { const gone = photos[i].path; put({ photos: photos.filter((_, k) => k !== i), features: car.features.map(f => f.p === gone ? { t: f.t } : f) }); };

  // Plain helpers, not components, so typing never loses focus.
  const words = (k: 'make' | 'model' | 'trim' | 'colour' | 'tires' | 'brakes' | 'battery' | 'history' | 'history_url', label: string, max: number, hint?: string) => <label className="field">{label}<input value={car[k] ?? ''} maxLength={max} placeholder={hint} onChange={e => put({ [k]: e.target.value })} /></label>;
  const digits = (k: 'year' | 'km' | 'seats' | 'cash_price' | 'finance_price' | 'finance_term' | 'safety_fee' | 'tires_cost' | 'brakes_cost' | 'battery_cost', label: string) => <label className="field">{label}<input inputMode="numeric" value={car[k] ?? ''} onChange={e => { const d = e.target.value.replace(/\D/g, '').slice(0, 7); put({ [k]: d ? Number(d) : null }); }} /></label>;
  const grade = (k: 'tires_status' | 'brakes_status' | 'battery_status', label: string) => <label className="field">{label} indication<select value={car[k] ?? ''} onChange={e => put({ [k]: e.target.value ? e.target.value as 'red' | 'yellow' | 'green' : null })}><option value="">Choose</option><option value="red">Red</option><option value="yellow">Yellow</option><option value="green">Green</option></select></label>;
  const wearItem = (key: 'tires' | 'brakes' | 'battery', gradeKey: 'tires_status' | 'brakes_status' | 'battery_status', costKey: 'tires_cost' | 'brakes_cost' | 'battery_cost', label: string, hint?: string) => <div className="condition-editor-row">{words(key, label, 160, hint)}{grade(gradeKey, label)}{digits(costKey, 'As-is estimate ($)')}</div>;
  const choose = (k: 'body' | 'drivetrain' | 'fuel' | 'transmission', label: string, list: string[]) => <label className="field">{label}<select value={car[k] ?? ''} onChange={e => put({ [k]: e.target.value || null })}><option value="">Choose</option>{list.map(x => <option key={x}>{x}</option>)}</select></label>;

  const list = checks(car), ready = list.every(c => c.ok) && approved;
  return (
    <div className="stack" style={{ gap: 28 }}>
      <div className="row between end"><div className="grow"><h1>{carName(car)}</h1><p className="soft" style={{ marginTop: 8 }} role="status">{state === 'saving' ? 'Saving' : state === 'saved' ? 'All changes saved' : 'Not saved'}</p></div><span className={`tag${car.status === 'live' ? ' on' : hidden ? ' bad' : ''}`}>{{ draft: 'Draft', live: 'Live', sold: 'Sold', hidden: 'Hidden after a price report' }[car.status]}</span></div>
      {vin === 'found' && <p className="msg">We filled in what the VIN told us. Check it, then add the rest.</p>}
      {vin === 'missing' && <p className="msg">We couldn&rsquo;t look that VIN up, so fill in the details below.</p>}
      <div className="two" style={{ gap: 32 }}>
        <div style={{ gap: 28 }}>
          <section className="card stack"><h2 style={{ fontSize: 22 }}>1. The car</h2>
            <div className="grid2">{digits('year', 'Year')}{words('make', 'Make', 40)}{words('model', 'Model', 60)}{words('trim', 'Trim', 60)}{digits('km', 'Kilometres')}{words('colour', 'Colour', 30)}{choose('body', 'Body', BODIES)}{choose('drivetrain', 'Drivetrain', DRIVETRAINS)}{choose('fuel', 'Fuel', FUELS)}{choose('transmission', 'Transmission', TRANSMISSIONS)}{digits('seats', 'Seats')}</div></section>
          <section className="card stack"><h2 style={{ fontSize: 22 }}>2. Photos</h2><p className="soft">New photos get an automatic background removal. Upload exterior angles in order around the car; buyers can step through them with the exterior slider. Label cabin shots Interior.</p>
            {photos.length < 40 && <label className="drop"><input type="file" accept="image/*" multiple disabled={!!up} onChange={e => { const el = e.currentTarget; void add(el.files).finally(() => { el.value = ''; }); }} /><strong style={{ fontWeight: 500 }}>{up || 'Add photos'}</strong><span className="soft small">Pick as many as you like, straight from your phone</span></label>}
            <p className="soft small">Drag photos to change their order. For keyboard users, focus a photo and press the arrow keys.</p>
            <div className="shots" role="list" aria-label="Listing photos">{photos.map((p, i) => <div key={p.path} className={`shot${draggingPhoto === p.path ? ' is-dragging' : ''}`} role="listitem" tabIndex={0} aria-label={`Photo ${i + 1}. Drag to reorder, or use the arrow keys.`} draggable={!up} onDragStart={e => { setDraggingPhoto(p.path); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', p.path); }} onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); const fromPath = e.dataTransfer.getData('text/plain') || draggingPhoto; if (fromPath) reorderPhotos(fromPath, p.path); setDraggingPhoto(null); }} onDragEnd={() => setDraggingPhoto(null)} onKeyDown={e => { if (!['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'].includes(e.key) || (e.target as HTMLElement).closest('select,button,input,textarea')) return; e.preventDefault(); move(i, e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 1); }}><img src={photoUrl(p.path, true)} alt={`Photo ${i + 1}`} /><div><label className="photo-category">View<select value={p.view ?? 'exterior'} onChange={e => put({ photos: photos.map((x, k) => k === i ? { ...x, view: e.target.value as 'exterior' | 'interior' } : x) })}><option value="exterior">Exterior angle</option><option value="interior">Interior</option></select></label>{p.studio ? <span className="soft">Background removed</span> : <button type="button" disabled={!!up} onClick={() => void removeBackground(p.path)}>Remove background</button>}<button type="button" aria-label={`Remove photo ${i + 1}`} onClick={() => drop(i)}>Remove</button></div></div>)}</div>
            <p className="sr-only" aria-live="polite">{photoOrderMessage}</p></section>
          <section className="card stack"><h2 style={{ fontSize: 22 }}>3. Price</h2>
            <div className="grid2" style={{ alignItems: 'end' }}>{digits('cash_price', 'Cash price before tax, all your fees in ($)')}{digits('finance_price', 'Lower price with your loan, if you have one ($)')}</div>
            {car.cash_price ? <p className="num">Buyers see {money(car.cash_price)}, or {money(withTax(car.cash_price))} with {site.taxLabel}.</p> : null}
            {car.finance_price !== null && <div className="grid2" style={{ alignItems: 'end' }}><Rate value={car.finance_apr} set={v => put({ finance_apr: v })} />{digits('finance_term', 'Loan length (months)')}</div>}{car.finance_price !== null && <p className="soft small">APR and loan length are optional and can be set independently.</p>}</section>
          <section className="card stack"><h2 style={{ fontSize: 22 }}>4. Features</h2><p className="soft">Tick what it has. Match one to a photo and buyers can tap to see it.</p>
            <div className="feat">{FEATURES.map(t => { const f = car.features.find(x => x.t === t); return <div key={t} className="r"><label><input type="checkbox" checked={!!f} onChange={e => put({ features: e.target.checked ? [...car.features, { t }] : car.features.filter(x => x.t !== t) })} />{t}</label>{f && photos.length > 0 && <select aria-label={`Photo showing ${t}`} value={f.p ?? ''} onChange={e => put({ features: car.features.map(x => x.t === t ? (e.target.value ? { t, p: e.target.value } : { t }) : x) })}><option value="">No photo</option>{photos.map((p, i) => <option key={p.path} value={p.path}>Photo {i + 1}</option>)}</select>}</div>; })}</div></section>
          <section className="card stack"><h2 style={{ fontSize: 22 }}>5. Condition</h2><p className="soft">Add plain-language notes, a red / yellow / green indication, and an optional as-is estimate. Buyers can compare these costs with dealer-provided safety.</p>
            <div className="stack condition-editor-list">{wearItem('tires', 'tires_status', 'tires_cost', 'Tires', 'Good for two more winters')}{wearItem('brakes', 'brakes_status', 'brakes_cost', 'Brakes', 'Replaced this fall')}{wearItem('battery', 'battery_status', 'battery_cost', 'Battery')}</div>
            <div className="safety-editor"><div className="grid2" style={{ alignItems: 'end' }}>{digits('safety_fee', 'Safety Certificate Fee ($)')}</div><div className="row between"><div><strong>Safety certificate included</strong><p className="soft small">If selected, buyers see the wear items as green and your dealership covers the fee.</p></div><button type="button" className={`btn${car.safety_included ? '' : ' line'}`} aria-pressed={car.safety_included} onClick={() => put({ safety_included: !car.safety_included })}>{car.safety_included ? 'Safety included' : 'Include safety'}</button></div></div>
            <div className="grid2">{words('history', 'History', 300, 'Two owners, one minor claim')}{words('history_url', 'Link to the history report', 500, 'https://')}</div>
            <label className="field">Description (optional)<textarea value={car.description} maxLength={4000} onChange={e => put({ description: e.target.value })} /></label></section>
        </div>
        <aside className="card stack sticky"><h2 style={{ fontSize: 22 }}>{car.status === 'live' ? 'On the site now' : 'Before it goes live'}</h2>
          {list.map(c => <div key={c.text} className="check"><span className={`tag${c.ok ? '' : ' bad'}`}>{c.ok ? 'OK' : 'Fix'}</span><span>{c.text}</span></div>)}
          {!approved && <div className="check"><span className="tag">Wait</span><span>We&rsquo;re checking your OMVIC registration. You can finish the car now and publish once you&rsquo;re approved.</span></div>}
          {note && <p className="msg" role="alert">{note}</p>}
          {!hidden && (car.status === 'live' ? <><Link className="btn" href={`/cars/${car.id}`}>See it on the site</Link><button type="button" className="btn line" disabled={busy} onClick={() => status('sold')}>Mark as sold</button><button type="button" className="btn line" disabled={busy} onClick={() => status('draft')}>Take it off the site</button></>
            : <button type="button" className="btn" disabled={!ready || busy || !!up} onClick={() => status('live')}>{busy ? 'One moment' : car.status === 'sold' ? 'List it again' : 'Publish'}</button>)}
          {car.status === 'draft' && !car.published_at && <button type="button" className="linkish soft small" onClick={() => { if (confirm('Delete this draft and its photos? This can\u2019t be undone.')) { latest.current = car; setState('saved'); void deleteDraft(car.id); } }}>Delete this draft</button>}
        </aside>
      </div>
    </div>
  );
}

// Keeps its own text so "8." doesn't turn into "8" while typing.
function Rate({ value, set }: { value: number | null; set: (v: number | null) => void }) {
  const [t, setT] = useState(value === null ? '' : String(value));
  return <label className="field">Interest rate (APR %)<input inputMode="decimal" value={t} onChange={e => { const v = e.target.value.replace(',', '.').replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1').slice(0, 6); setT(v); const n = parseFloat(v); set(Number.isFinite(n) ? n : null); }} /></label>;
}

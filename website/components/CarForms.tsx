'use client';
import { useEffect, useState } from 'react';
import { addView, reportPrice, requestVisit } from '@/app/cars/actions';
import { useForm } from './useForm';

export function CountView({ id }: { id: string }) {
  useEffect(() => {
    const k = `seen-${id}`;
    try { if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, '1'); } catch { /* storage can be off */ }
    void addView(id);
  }, [id]);
  return null;
}

const Trap = () => <label className="hp" aria-hidden="true">Website<input name="website" tabIndex={-1} autoComplete="off" /></label>;

export function VisitForm({ car, days }: { car: string; days: { value: string; a: string; b: string }[] }) {
  const [state, act, busy] = useForm(requestVisit);
  const [day, setDay] = useState(''), [part, setPart] = useState('');
  if (state?.ok) return <div className="stack"><h2 style={{ fontSize: 22 }}>Request sent</h2><p className="soft">{state.message}</p></div>;
  return (
    <form onSubmit={act} className="stack">
      <h2 style={{ fontSize: 22 }}>Choose a time to see it</h2>
      <input type="hidden" name="car" value={car} /><input type="hidden" name="day" value={day} /><input type="hidden" name="part" value={part} /><Trap />
      <div className="days" role="group" aria-label="Day">{days.map(d => <button key={d.value} type="button" className="pick" aria-pressed={day === d.value} onClick={() => setDay(d.value)}>{d.a}<br />{d.b}</button>)}</div>
      <div className="days" role="group" aria-label="Time of day">{['Morning', 'Afternoon', 'Evening'].map(p => <button key={p} type="button" className="pick" aria-pressed={part === p} onClick={() => setPart(p)}>{p}</button>)}</div>
      <label className="field">Your name<input name="name" required maxLength={80} autoComplete="name" /></label>
      <label className="field">Phone or email<input name="contact" required maxLength={120} autoComplete="email" /></label>
      <label className="field">Anything to ask? (optional)<input name="message" maxLength={500} /></label>
      {state && <p className="msg bad" role="alert">{state.message}</p>}
      <button className="btn" disabled={busy}>{busy ? 'Sending' : 'Ask for this time'}</button>
      <p className="soft tiny">We share this only with the dealer selling this car.</p>
    </form>
  );
}

export function ReportForm({ car }: { car: string }) {
  const [open, setOpen] = useState(false);
  const [state, act, busy] = useForm(reportPrice);
  if (state?.ok) return <p className="msg">{state.message}</p>;
  if (!open) return <button type="button" className="btn line" onClick={() => setOpen(true)}>I was quoted a different price</button>;
  return (
    <form onSubmit={act} className="stack">
      <h3>Tell us what you were quoted</h3><input type="hidden" name="car" value={car} /><Trap />
      <label className="field">Price before tax ($)<input name="quoted" inputMode="numeric" required /></label>
      <label className="field">Your phone or email<input name="contact" required maxLength={120} /></label>
      <label className="field">What happened? (optional)<textarea name="note" maxLength={1000} /></label>
      {state && <p className="msg bad" role="alert">{state.message}</p>}
      <button className="btn" disabled={busy}>{busy ? 'Sending' : 'Send report'}</button>
      <p className="soft tiny">The dealer sees the report, not your contact details.</p>
    </form>
  );
}

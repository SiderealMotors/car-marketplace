'use client';
import { join, newPassword, replyReport, saveDealerSettings, startCar } from '@/app/portal/actions';
import { useForm } from './useForm';

const Bad = ({ s }: { s: { ok: boolean; message: string } | null }) => s ? <p className={s.ok ? 'msg' : 'msg bad'} role="alert">{s.message}</p> : null;

export function DealerSettingsForm({ city, phone, postalCode }: { city: string; phone: string; postalCode: string | null }) {
  const [s, act, busy] = useForm(saveDealerSettings);
  return <form onSubmit={act} className="card stack" style={{ maxWidth: 560 }}>
    <label className="field">Public city<input name="city" required minLength={2} maxLength={60} defaultValue={city} autoComplete="address-level2" /></label>
    <p className="soft small">This city appears on your dealership profile and listings.</p>
    <label className="field">Dealership postal code<input name="postalCode" required maxLength={7} defaultValue={postalCode ?? ''} autoComplete="postal-code" placeholder="e.g., M5V 2T6" /></label>
    <p className="soft small">Kept private and used only to calculate approximate nearby-search distances.</p>
    <label className="field">Private contact phone<input name="phone" type="tel" required maxLength={30} defaultValue={phone} autoComplete="tel" /></label>
    <p className="soft small">Only you and marketplace administrators can see this number.</p>
    <Bad s={s} /><button className="btn" disabled={busy}>{busy ? 'Saving' : 'Save dealership details'}</button>
  </form>;
}

export function JoinForm({ was }: { was: { name?: string; omvic?: string; city?: string; phone?: string; postalCode?: string } }) {
  const [s, act, busy] = useForm(join);
  return (
    <form onSubmit={act} className="card stack" style={{ maxWidth: 520 }}>
      <label className="field">Dealership name<input name="name" required maxLength={80} defaultValue={was.name} autoComplete="organization" /></label>
      <label className="field">OMVIC registration number<input name="omvic" required maxLength={20} defaultValue={was.omvic} /></label>
      <label className="field">City<input name="city" required maxLength={60} defaultValue={was.city} autoComplete="address-level2" /></label>
      <label className="field">Dealership postal code<input name="postalCode" required maxLength={7} defaultValue={was.postalCode} autoComplete="postal-code" placeholder="e.g., M5V 2T6" /></label>
      <p className="soft small">Kept private and used only to calculate approximate nearby-search distances.</p>
      <label className="field">Phone, only we can see it<input name="phone" type="tel" required maxLength={30} defaultValue={was.phone} autoComplete="tel" /></label>
      <Bad s={s} /><button className="btn" disabled={busy}>{busy ? 'Saving' : 'Save and continue'}</button>
    </form>
  );
}

export function VinForm() {
  const [s, act, busy] = useForm(startCar);
  return (
    <div className="stack" style={{ maxWidth: 520 }}>
      <form onSubmit={act} className="stack">
        <label className="field">VIN<input name="vin" required maxLength={24} autoCapitalize="characters" autoComplete="off" spellCheck={false} style={{ fontSize: 22, letterSpacing: '.06em', textTransform: 'uppercase' }} /></label>
        <Bad s={s} /><button className="btn" disabled={busy}>{busy ? 'Looking it up' : 'Look it up'}</button>
      </form>
      <form onSubmit={act}><input type="hidden" name="skip" value="1" /><button className="btn line" disabled={busy}>Fill it in myself</button></form>
    </div>
  );
}

export function PasswordForm() {
  const [s, act, busy] = useForm(newPassword);
  return <form onSubmit={act} className="card stack" style={{ maxWidth: 440 }}><label className="field">New password, 10 characters or more<input name="password" type="password" minLength={10} required autoComplete="new-password" /></label><Bad s={s} /><button className="btn" disabled={busy}>Save password</button></form>;
}

export function ReplyForm({ id, was }: { id: string; was: string | null }) {
  const [s, act, busy] = useForm(replyReport);
  return <form onSubmit={act} className="stack grow" style={{ gap: 10 }}><input type="hidden" name="id" value={id} /><label className="field">Your side of it<textarea name="reply" required maxLength={1000} defaultValue={was ?? ''} style={{ minHeight: 80 }} /></label><Bad s={s} /><button className="btn" disabled={busy} style={{ alignSelf: 'flex-start' }}>{was ? 'Update reply' : 'Send reply'}</button></form>;
}

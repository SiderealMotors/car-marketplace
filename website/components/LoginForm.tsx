'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { browserDb } from '@/lib/supabase/client';

type Mode = 'in' | 'up' | 'reset';

function authMessage(error: { code?: string; message: string }, mode: Mode) {
  if (error.code === 'email_not_confirmed') return 'Confirm your email address before logging in.';
  if (error.code === 'weak_password') return 'Choose a stronger password with at least 10 characters.';
  if (error.code === 'over_email_send_rate_limit') return 'Too many email requests. Wait a little before trying again.';
  if (error.code === 'email_address_invalid') return 'Enter a valid email address.';
  if (error.code === 'email_address_not_authorized') return 'This project cannot send email to that address yet. Set up a verified sender before inviting users.';
  if (error.code === 'user_already_exists' || error.code === 'email_exists') return 'If an account already uses this email, try logging in or resetting the password.';
  if (mode === 'in' && (error.code === 'invalid_credentials' || error.message === 'Invalid login credentials')) return 'Email or password could not be verified. Try again or reset your password.';
  return 'We could not complete that request. Please try again.';
}

export function LoginForm({ start, notice }: { start: Mode; notice?: string }) {
  const [mode, setMode] = useState<Mode>(start), [busy, setBusy] = useState(false), [bad, setBad] = useState(notice ?? ''), [good, setGood] = useState('');
  const router = useRouter();
  async function go(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setBad(''); setGood('');
    const f = new FormData(e.currentTarget), email = String(f.get('email')).trim(), password = String(f.get('password') ?? ''), auth = browserDb().auth, callback = process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL ?? `${location.origin}/auth/callback`;
    if (mode === 'reset') { const { error } = await auth.resetPasswordForEmail(email, { redirectTo: callback }); if (error) setBad(authMessage(error, mode)); else setGood('If that email has an account, a reset link is on its way.'); }
    else if (mode === 'up') { const { data, error } = await auth.signUp({ email, password, options: { emailRedirectTo: callback } }); if (error) setBad(authMessage(error, mode)); else if (data.session) { router.push('/portal'); router.refresh(); return; } else setGood('Check your email and open the link to finish.'); }
    else { const { error } = await auth.signInWithPassword({ email, password }); if (error) setBad(authMessage(error, mode)); else { router.push('/portal'); router.refresh(); return; } }
    setBusy(false);
  }
  const swap = (m: Mode) => { setMode(m); setBad(''); setGood(''); };
  return (
    <form onSubmit={go} className="card stack" style={{ maxWidth: 440 }}>
      <h1 style={{ fontSize: 32 }}>{mode === 'in' ? 'Log in' : mode === 'up' ? 'Create a dealer account' : 'Reset your password'}</h1>
      <label className="field">Email<input name="email" type="email" required autoComplete="email" /></label>
      {mode !== 'reset' && <label className="field">Password{mode === 'up' ? ', 10 characters or more' : ''}<input name="password" type="password" required minLength={mode === 'up' ? 10 : 1} autoComplete={mode === 'up' ? 'new-password' : 'current-password'} /></label>}
      {bad && <p className="msg bad" role="alert">{bad}</p>}{good && <p className="msg" role="status">{good}</p>}
      <button className="btn" disabled={busy}>{busy ? 'One moment' : mode === 'in' ? 'Log in' : mode === 'up' ? 'Create account' : 'Send the link'}</button>
      <div className="row between small">{mode === 'in' ? <><button type="button" className="linkish" onClick={() => swap('up')}>Create an account</button><button type="button" className="linkish" onClick={() => swap('reset')}>Forgot password</button></> : <button type="button" className="linkish" onClick={() => swap('in')}>I already have an account</button>}</div>
    </form>
  );
}

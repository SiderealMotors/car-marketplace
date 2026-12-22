'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { browserDb } from '@/lib/supabase/client';

type Mode = 'in' | 'up' | 'reset';
export function LoginForm({ start, notice }: { start: Mode; notice?: string }) {
  const [mode, setMode] = useState<Mode>(start), [busy, setBusy] = useState(false), [bad, setBad] = useState(notice ?? ''), [good, setGood] = useState('');
  const router = useRouter();
  async function go(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setBad(''); setGood('');
    const f = new FormData(e.currentTarget), email = String(f.get('email')).trim(), password = String(f.get('password') ?? ''), auth = browserDb().auth, back = `${location.origin}/auth/confirm`;
    if (mode === 'reset') { const { error } = await auth.resetPasswordForEmail(email, { redirectTo: `${back}?next=/portal/password` }); if (error) setBad(error.message); else setGood('If that email has an account, a reset link is on its way.'); }
    else if (mode === 'up') { const { data, error } = await auth.signUp({ email, password, options: { emailRedirectTo: `${back}?next=/portal` } }); if (error) setBad(error.message); else if (data.session) { router.push('/portal'); router.refresh(); return; } else setGood('Check your email and open the link to finish.'); }
    else { const { error } = await auth.signInWithPassword({ email, password }); if (error) setBad(error.message === 'Invalid login credentials' ? 'That email and password don\u2019t match.' : error.message); else { router.push('/portal'); router.refresh(); return; } }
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

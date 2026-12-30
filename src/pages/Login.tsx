import { useState, type FormEvent } from 'react';
import { supabase } from '../lib/supabase';

type Mode = 'login' | 'signup' | 'link' | 'reset';

function friendly(msg: string): string {
  if (/invalid login/i.test(msg)) return "That email and password don't match. Try again, or use “Email me a login link”.";
  if (/email not confirmed/i.test(msg)) return 'Check your inbox and tap the confirmation link first, then log in.';
  if (/already registered/i.test(msg)) return 'You already have a login. Switch to “Log in”.';
  if (/rate limit/i.test(msg)) return 'Too many emails were sent in the last hour. Please wait a bit and try again.';
  if (/password/i.test(msg) && /characters/i.test(msg)) return 'Please use a password with at least 8 characters.';
  return msg;
}

export default function Login() {
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setInfo('');
    const redirect = window.location.origin;
    try {
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: redirect } });
        if (error) throw error;
        if (!data.session) setInfo('Check your email and tap the link to confirm. Then come back and log in.');
      } else if (mode === 'link') {
        const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: redirect } });
        if (error) throw error;
        setInfo('We emailed you a login link. Open it on this device.');
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: redirect });
        if (error) throw error;
        setInfo('We emailed you a link. After you open it, you can set a new password from the menu.');
      }
    } catch (err) {
      setError(friendly((err as Error).message || 'Something went wrong'));
    } finally {
      setBusy(false);
    }
  }

  const titles: Record<Mode, string> = {
    login: 'Welcome back',
    signup: 'Create your login',
    link: 'Get a login link',
    reset: 'Reset your password',
  };

  return (
    <div className="login">
      <form className="card stack" onSubmit={submit} style={{ gap: 16 }}>
        <div className="row">
          <div className="side-logo hrc" aria-hidden="true">
            HRC
          </div>
          <div>
            <div className="side-name">HRC Creative</div>
            <div className="side-sub">Your marketing, all in one place</div>
          </div>
        </div>
        <h1 style={{ fontSize: 30 }}>{titles[mode]}</h1>
        {mode === 'signup' && <p className="muted small">Use the email address Rachel has on file for you.</p>}
        <label className="field">
          Email
          <input className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        {(mode === 'login' || mode === 'signup') && (
          <label className="field">
            Password
            <input className="input" type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} />
            {mode === 'signup' && <span className="hint">At least 8 characters.</span>}
          </label>
        )}
        {error && <div className="error" role="alert">{error}</div>}
        {info && <div className="success" role="status">{info}</div>}
        <button className="btn hrc" type="submit" disabled={busy}>
          {busy ? 'One moment…' : mode === 'login' ? 'Log in' : mode === 'signup' ? 'Create login' : 'Send email'}
        </button>
        <div className="stack small" style={{ gap: 6 }}>
          {mode !== 'login' && (
            <button type="button" className="btn ghost small" onClick={() => setMode('login')}>
              I have a password, log in
            </button>
          )}
          {mode !== 'signup' && (
            <button type="button" className="btn ghost small" onClick={() => setMode('signup')}>
              First time here? Create your login
            </button>
          )}
          {mode !== 'link' && (
            <button type="button" className="btn ghost small" onClick={() => setMode('link')}>
              Email me a login link instead
            </button>
          )}
          {mode === 'login' && (
            <button type="button" className="btn ghost small" onClick={() => setMode('reset')}>
              Forgot password?
            </button>
          )}
        </div>
      </form>
    </div>
  );
}

import { useState, type FormEvent } from 'react';
import { useAuth } from '../lib/auth';
import { supabase } from '../lib/supabase';
import { Modal } from './Modal';
import { Icon } from './Icon';

export function PasswordModal({ onClose }: { onClose: () => void }) {
  const [pw, setPw] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  async function save(e: FormEvent) {
    e.preventDefault();
    setErr('');
    const { error } = await supabase.auth.updateUser({ password: pw });
    if (error) setErr(error.message);
    else setMsg('Saved. Use this password next time you log in.');
  }
  return (
    <Modal title="Set a new password" onClose={onClose} narrow>
      <form className="stack" onSubmit={save}>
        <label className="field">
          New password
          <input className="input" type="password" minLength={8} required autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} />
          <span className="hint">At least 8 characters.</span>
        </label>
        {err && <div className="error">{err}</div>}
        {msg && <div className="success">{msg}</div>}
        <div className="row">
          <button className="btn primary" type="submit">
            Save password
          </button>
          <button className="btn" type="button" onClick={onClose}>
            Close
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function AccountLinks() {
  const { profile, signOut } = useAuth();
  const [pwOpen, setPwOpen] = useState(false);
  return (
    <>
      <span className="small" style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
        {profile?.email}
      </span>
      <div className="row" style={{ gap: 6 }}>
        <button className="btn small" onClick={() => setPwOpen(true)}>
          Password
        </button>
        <button className="btn small" onClick={() => signOut()}>
          <Icon name="out" size={16} /> Log out
        </button>
      </div>
      {pwOpen && <PasswordModal onClose={() => setPwOpen(false)} />}
    </>
  );
}

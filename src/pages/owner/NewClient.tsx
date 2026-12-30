import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ClientForm, EMPTY_CLIENT } from '../../components/ClientForm';
import { createClientRecord, parseEmails } from '../../lib/clients';

export default function NewClient() {
  const nav = useNavigate();
  const [emails, setEmails] = useState('');
  return (
    <div>
      <div className="page-head">
        <div>
          <div className="eyebrow">Owner</div>
          <h1>Add a client</h1>
          <p>Set up their brand once. Their portal picks up their colors, and the people you list here can log in.</p>
        </div>
      </div>
      <ClientForm
        initial={EMPTY_CLIENT}
        submitLabel="Create their portal"
        onSubmit={async (d, logo) => {
          const id = await createClientRecord(d, logo, parseEmails(emails));
          nav(`/c/${id}`);
        }}
        extra={
          <div className="card stack">
            <h2>Who can log in</h2>
            <label className="field">
              Their email addresses
              <span className="hint">One per line. Each person goes to the portal address, taps “First time here? Create your login”, and uses this email.</span>
              <textarea className="input" value={emails} onChange={(e) => setEmails(e.target.value)} placeholder="owner@business.com" />
            </label>
          </div>
        }
      />
    </div>
  );
}

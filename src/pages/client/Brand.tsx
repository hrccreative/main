import { useEffect, useState } from 'react';
import { useClient } from '../../lib/useClient';
import { useAuth } from '../../lib/auth';
import { useFileUrl, downloadFile, extOf, safeName } from '../../lib/files';
import { supabase } from '../../lib/supabase';
import { addInvites, parseEmails, updateClientRecord } from '../../lib/clients';
import { ClientForm } from '../../components/ClientForm';
import { CopyButton } from '../../components/CopyButton';
import { Icon } from '../../components/Icon';

function Logins({ clientId }: { clientId: string }) {
  const [rows, setRows] = useState<{ email: string }[]>([]);
  const [add, setAdd] = useState('');
  const [err, setErr] = useState('');
  const load = () => supabase.from('invites').select('email').eq('client_id', clientId).order('email').then(({ data }) => setRows(data || []));
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientId]);
  return (
    <div className="card stack">
      <h2>Who can log in</h2>
      <p className="small muted">Each person goes to the portal address, taps “First time here? Create your login”, and uses the email listed here.</p>
      {rows.length === 0 && <p className="small">Nobody yet.</p>}
      {rows.map((r) => (
        <div key={r.email} className="row">
          <span style={{ flex: 1 }}>{r.email}</span>
          <button
            className="btn small danger"
            onClick={async () => {
              if (!window.confirm(`Remove ${r.email}? They won't be able to log in to this portal.`)) return;
              await supabase.from('invites').delete().eq('email', r.email);
              await supabase.from('profiles').update({ role: 'pending', client_id: null }).eq('email', r.email).eq('role', 'client');
              load();
            }}
          >
            Remove
          </button>
        </div>
      ))}
      <div className="row">
        <input className="input" style={{ flex: 1, minWidth: 200 }} type="email" placeholder="name@business.com" value={add} onChange={(e) => setAdd(e.target.value)} aria-label="Email to add" />
        <button
          className="btn hrc"
          onClick={async () => {
            setErr('');
            const emails = parseEmails(add);
            if (!emails.length) return setErr('That doesn’t look like an email address.');
            try {
              await addInvites(clientId, emails);
              setAdd('');
              load();
            } catch (e) {
              setErr((e as Error).message);
            }
          }}
        >
          Add login
        </button>
      </div>
      {err && <div className="error">{err}</div>}
    </div>
  );
}

export default function Brand() {
  const { client, reload } = useClient();
  const { profile } = useAuth();
  const isOwner = profile?.role === 'owner';
  const [editing, setEditing] = useState(false);
  const logo = useFileUrl('designs', client.logo_path);

  if (editing)
    return (
      <div>
        <div className="page-head">
          <h1>Edit brand kit</h1>
          <button className="btn" onClick={() => setEditing(false)}>
            Cancel
          </button>
        </div>
        <ClientForm
          initial={client}
          submitLabel="Save brand kit"
          onSubmit={async (d, file) => {
            await updateClientRecord(client.id, d, file);
            reload();
            setEditing(false);
          }}
        />
      </div>
    );

  const colors: [string, string, string][] = [
    ['Main', client.primary_color, 'Buttons, backgrounds, highlights'],
    ['Dark', client.dark_color, 'Headlines and text'],
    ['Accent', client.accent_color, 'Sparkle and gradients'],
  ];
  const links = [
    ['Instagram', client.instagram],
    ['Facebook', client.facebook],
    ['Website', client.website],
  ].filter(([, v]) => v) as [string, string][];

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Brand kit</h1>
          <p>Everything that makes {client.name} look and sound like {client.name}. Every design and caption follows this.</p>
        </div>
        {isOwner && (
          <button className="btn hrc" onClick={() => setEditing(true)}>
            <Icon name="edit" size={18} /> Edit brand kit
          </button>
        )}
      </div>
      <div className="grid grid-2">
        <div className="card stack">
          <h2>Logo</h2>
          <div style={{ background: 'var(--brand-soft)', borderRadius: 14, padding: 24, display: 'grid', placeItems: 'center', minHeight: 160 }}>
            {logo ? <img src={logo} alt={`${client.name} logo`} style={{ maxHeight: 140, objectFit: 'contain' }} /> : <p className="muted small">{isOwner ? 'No logo yet. Add one with Edit brand kit.' : 'Your logo will show here.'}</p>}
          </div>
          {client.logo_path && (
            <div>
              <button className="btn small" onClick={() => downloadFile('designs', client.logo_path!, `${safeName(client.name)}-logo.${extOf(client.logo_path!)}`)}>
                <Icon name="download" size={16} /> Download logo
              </button>
            </div>
          )}
        </div>
        <div className="card stack">
          <h2>Colors</h2>
          {colors.map(([name, hex, use]) => (
            <div key={name} className="row">
              <span style={{ width: 52, height: 52, borderRadius: 12, background: hex, border: '1px solid var(--line)' }} aria-hidden="true" />
              <span className="stack" style={{ gap: 0, flex: 1 }}>
                <b>
                  {name} · {hex.toUpperCase()}
                </b>
                <span className="small muted">{use}</span>
              </span>
              <CopyButton text={hex.toUpperCase()} label="Copy" />
            </div>
          ))}
        </div>
        <div className="card stack">
          <h2>Fonts</h2>
          <div>
            <div className="small muted">Headings</div>
            <div style={{ fontFamily: 'var(--head)', fontSize: 30, fontWeight: 800 }}>{client.heading_font}</div>
          </div>
          <div>
            <div className="small muted">Body text</div>
            <div style={{ fontSize: 18 }}>{client.body_font}</div>
          </div>
        </div>
        <div className="card stack">
          <h2>Voice and personality</h2>
          {client.traits.length > 0 && (
            <div className="chips">
              {client.traits.map((t) => (
                <span key={t} className="pill" style={{ background: 'var(--brand-soft)', color: 'var(--brand-dark)', fontSize: 14, padding: '6px 14px' }}>
                  {t}
                </span>
              ))}
            </div>
          )}
          {client.voice ? <p>{client.voice}</p> : <p className="muted small">How your captions should sound goes here.</p>}
          {client.audience && (
            <div>
              <div className="small muted">Who we're talking to</div>
              <p>{client.audience}</p>
            </div>
          )}
        </div>
        {links.length > 0 && (
          <div className="card stack">
            <h2>Links</h2>
            {links.map(([k, v]) => (
              <a key={k} href={v} target="_blank" rel="noopener noreferrer" className="row">
                <b style={{ minWidth: 90 }}>{k}</b> <span className="small">{v.replace(/^https?:\/\//, '')}</span> <Icon name="external" size={14} />
              </a>
            ))}
          </div>
        )}
        {isOwner && <Logins clientId={client.id} />}
      </div>
    </div>
  );
}

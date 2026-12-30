import { useCallback, useEffect, useState, type CSSProperties } from 'react';
import { Link, NavLink, Outlet, useParams } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import type { Client } from '../../lib/types';
import { ClientCtx } from '../../lib/useClient';
import { useFileUrl } from '../../lib/files';
import { Icon } from '../../components/Icon';
import { AccountLinks } from '../../components/AccountButton';

const NAV = [
  { to: '', icon: 'home', label: 'Home', sub: 'This month at a glance' },
  { to: 'designs', icon: 'designs', label: 'Designs', sub: 'Posts, stories and captions' },
  { to: 'calendar', icon: 'calendar', label: 'Calendar', sub: 'What posts when, approvals, notes' },
  { to: 'shots', icon: 'camera', label: 'Shot list', sub: 'Photos to take this month' },
  { to: 'photos', icon: 'photos', label: 'Photos', sub: 'Send us your photos and videos' },
  { to: 'brand', icon: 'brand', label: 'Brand', sub: 'Logo, colors, fonts and voice' },
];

function headingStack(font: string) {
  return `'${font.replace(/'/g, '')}', 'Outfit', system-ui, sans-serif`;
}

export default function ClientLayout() {
  const { clientId } = useParams();
  const { profile } = useAuth();
  const [client, setClient] = useState<Client | null | undefined>(undefined);
  const load = useCallback(async () => {
    const { data } = await supabase.from('clients').select('*').eq('id', clientId!).maybeSingle();
    setClient((data as Client) || null);
  }, [clientId]);
  useEffect(() => {
    load();
  }, [load]);
  const logo = useFileUrl('designs', client?.logo_path);

  // Load the client's heading font from Google Fonts if it's one we don't already have.
  useEffect(() => {
    if (!client) return;
    const fam = client.heading_font.trim();
    if (!fam || ['Outfit', 'Inter'].includes(fam)) return;
    const id = 'font-' + fam.replace(/\W/g, '');
    if (document.getElementById(id)) return;
    const link = document.createElement('link');
    link.id = id;
    link.rel = 'stylesheet';
    link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(fam)}:wght@600;700;800&display=swap`;
    document.head.appendChild(link);
  }, [client]);

  if (client === undefined) return <div className="login"><p className="muted">Loading…</p></div>;
  if (client === null)
    return (
      <div className="login">
        <div className="card stack">
          <h1 style={{ fontSize: 26 }}>We couldn't find that portal</h1>
          <Link className="btn" to="/">Go to my home page</Link>
        </div>
      </div>
    );

  const isOwner = profile?.role === 'owner';
  const style = {
    '--brand': client.primary_color,
    '--brand-dark': client.dark_color,
    '--brand-accent': client.accent_color,
    '--brand-soft': `color-mix(in srgb, ${client.primary_color} 12%, white)`,
    '--head': headingStack(client.heading_font),
  } as CSSProperties;
  const initials = client.name.split(/\s+/).map((w) => w[0]).join('').slice(0, 3).toUpperCase();

  return (
    <ClientCtx.Provider value={{ client, reload: load }}>
      <div className="shell" style={style}>
        <aside className="side" aria-label="Main menu">
          <div className="side-brand">
            <div className="side-logo">{logo ? <img src={logo} alt="" /> : initials}</div>
            <div>
              <div className="side-name">{client.name}</div>
              <div className="side-sub">by HRC Creative</div>
            </div>
          </div>
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.to === ''} className={({ isActive }) => 'nav' + (isActive ? ' active' : '')}>
              <Icon name={n.icon} />
              <span>
                <span className="nav-label">{n.label}</span>
                <span className="nav-sub">{n.sub}</span>
              </span>
            </NavLink>
          ))}
          <div className="side-foot">
            <AccountLinks />
          </div>
        </aside>
        <main className="main">
          {isOwner && (
            <div className="owner-bar">
              <span className="dot" aria-hidden="true" />
              <span>You're seeing {client.name}'s portal as HRC Creative. You can upload, schedule and edit here.</span>
              <span className="spacer" />
              <Link to={`/owner/tasks?client=${client.id}`}>My tasks</Link>
              <Link to="/owner">All clients</Link>
            </div>
          )}
          <div className="mobile-top">
            <div className="row">
              <div className="side-logo" style={{ width: 36, height: 36 }}>
                {logo ? <img src={logo} alt="" /> : initials}
              </div>
              <b>{client.name}</b>
            </div>
          </div>
          <Outlet />
          <div className="only-phone stack" style={{ alignItems: 'flex-start', marginTop: 28 }}>
            <AccountLinks />
          </div>
        </main>
        <nav className="tabs-bottom" aria-label="Main menu">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.to === ''}>
              <Icon name={n.icon} />
              {n.label}
            </NavLink>
          ))}
        </nav>
      </div>
    </ClientCtx.Provider>
  );
}

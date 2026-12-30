import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { getTaskCounts } from '../../lib/data';
import { useAuth } from '../../lib/auth';
import type { Client, Note, Post } from '../../lib/types';
import { monthEnd, monthStart, shortDate, timeAgo } from '../../lib/dates';
import { AccountLinks } from '../../components/AccountButton';

interface Row {
  client: Client;
  needs: number;
  changes: number;
  scheduled: number;
  logins: number;
  tasksDone: number;
  tasksTotal: number;
}

export default function OwnerHome() {
  const { profile } = useAuth();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [notes, setNotes] = useState<(Note & { clientName: string })[]>([]);
  const [changes, setChanges] = useState<(Post & { clientName: string; title: string })[]>([]);

  useEffect(() => {
    (async () => {
      const now = new Date();
      const tasks = await getTaskCounts(monthStart(now)).catch(() => [] as { client_id: string; done: boolean }[]);
      const [{ data: clients }, { data: posts }, { data: invites }, { data: recent }] = await Promise.all([
        supabase.from('clients').select('*').order('name'),
        supabase.from('posts').select('*, design:designs(title)').gte('post_on', monthStart(now)).lte('post_on', monthEnd(new Date(now.getFullYear(), now.getMonth() + 1, 1))),
        supabase.from('invites').select('client_id'),
        supabase.from('notes').select('*').order('created_at', { ascending: false }).limit(12),
      ]);
      const cs = (clients || []) as Client[];
      const ps = (posts || []) as (Post & { design: { title: string } | null })[];
      const name = (id: string) => cs.find((c) => c.id === id)?.name || '';
      setRows(
        cs.map((client) => {
          const mine = ps.filter((p) => p.client_id === client.id);
          return {
            client,
            needs: mine.filter((p) => p.status === 'needs_approval').length,
            changes: mine.filter((p) => p.status === 'changes_requested').length,
            scheduled: mine.length,
            logins: (invites || []).filter((i) => i.client_id === client.id).length,
            tasksDone: tasks.filter((t) => t.client_id === client.id && t.done).length,
            tasksTotal: tasks.filter((t) => t.client_id === client.id).length,
          };
        }),
      );
      setChanges(ps.filter((p) => p.status === 'changes_requested').map((p) => ({ ...p, clientName: name(p.client_id), title: p.design?.title || 'Post' })));
      setNotes(((recent || []) as Note[]).filter((n) => n.author_id !== profile?.id).map((n) => ({ ...n, clientName: name(n.client_id) })));
    })();
  }, [profile?.id]);

  const hour = new Date().getHours();
  const hello = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="stack" style={{ gap: 20 }}>
      <section className="owner-hero">
        <div className="eyebrow" style={{ color: 'rgba(255,255,255,.85)' }}>
          HRC Creative
        </div>
        <h1 style={{ marginTop: 6 }}>{hello}, Rachel</h1>
        <p style={{ marginTop: 8, maxWidth: 620, color: 'rgba(255,255,255,.92)' }}>
          Here's every client this month and next: what's waiting on them, what they asked to change, and their latest notes.
        </p>
      </section>

      {changes.length > 0 && (
        <section className="card">
          <h2>Changes asked for</h2>
          <div className="stack" style={{ marginTop: 12 }}>
            {changes.map((p) => (
              <Link key={p.id} to={`/c/${p.client_id}/calendar?day=${p.post_on}`} className="note" style={{ textDecoration: 'none', color: 'inherit' }}>
                <b>
                  {p.clientName} · {p.title} · {shortDate(p.post_on)}
                </b>
                <div>{p.change_request || 'No message left.'}</div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section>
        <div className="page-head" style={{ marginBottom: 12 }}>
          <h2>Clients</h2>
          <Link className="btn hrc" to="/owner/new">
            Add a client
          </Link>
        </div>
        {rows === null ? (
          <p className="muted">Loading…</p>
        ) : rows.length === 0 ? (
          <div className="card">
            <p>No clients yet. Add your first one to get started.</p>
          </div>
        ) : (
          <div className="grid grid-3">
            {rows.map((r) => (
              <Link key={r.client.id} to={`/c/${r.client.id}`} className="card client-card">
                <div className="client-swatch" style={{ background: `linear-gradient(90deg, ${r.client.dark_color}, ${r.client.primary_color}, ${r.client.accent_color})` }} />
                <div>
                  <h3 style={{ fontSize: 20 }}>{r.client.name}</h3>
                  {r.client.tagline && <p className="muted small">{r.client.tagline}</p>}
                </div>
                <div className="stat-row">
                  <div className="stat-box">
                    <b>{r.scheduled}</b>
                    <span>Scheduled</span>
                  </div>
                  <div className="stat-box">
                    <b style={{ color: r.needs ? '#c2410c' : undefined }}>{r.needs}</b>
                    <span>Need approval</span>
                  </div>
                  <div className="stat-box">
                    <b style={{ color: r.changes ? '#b91c1c' : undefined }}>{r.changes}</b>
                    <span>Changes</span>
                  </div>
                </div>
                <p className="small">
                  <b>Your tasks:</b> {r.tasksTotal ? `${r.tasksDone} of ${r.tasksTotal} done this month` : 'no list yet this month'}
                </p>
                <p className="small muted">{r.logins ? `${r.logins} login${r.logins === 1 ? '' : 's'} invited` : 'No logins invited yet. Add one in Brand.'}</p>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="card">
        <h2>Latest notes from clients</h2>
        {notes.length === 0 ? (
          <p className="muted" style={{ marginTop: 8 }}>
            Nothing new. Notes clients leave on their calendar show up here.
          </p>
        ) : (
          <div className="stack" style={{ marginTop: 12 }}>
            {notes.map((n) => (
              <Link key={n.id} to={`/c/${n.client_id}/calendar?day=${n.note_on}`} className="note" style={{ textDecoration: 'none', color: 'inherit' }}>
                <b>
                  {n.clientName} · for {shortDate(n.note_on)} · {timeAgo(n.created_at)}
                </b>
                <div>{n.body}</div>
              </Link>
            ))}
          </div>
        )}
      </section>
      <div className="only-phone stack" style={{ alignItems: 'flex-start' }}>
        <AccountLinks />
      </div>
    </div>
  );
}

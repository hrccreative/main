import { Link } from 'react-router-dom';
import { useClient } from '../../lib/useClient';
import { useAuth } from '../../lib/auth';
import { getDesigns, getNotes, getPhotos, getPosts, useLoader } from '../../lib/data';
import { monthEnd, monthStart, shortDate, timeAgo, toISO, today } from '../../lib/dates';
import { Thumb } from '../../components/Thumb';
import { StatusPill } from '../../components/Pills';
import { Icon } from '../../components/Icon';
import { ShotGlimpse } from '../../components/ShotGlimpse';

const SPARKLES = [
  { top: '14%', right: '8%', size: 22, delay: '0s' },
  { top: '58%', right: '18%', size: 14, delay: '1.1s' },
  { top: '26%', right: '30%', size: 12, delay: '2s' },
  { top: '72%', right: '5%', size: 18, delay: '0.6s' },
];

export default function Home() {
  const { client } = useClient();
  const { profile } = useAuth();
  const now = new Date();
  const t = today();
  const ahead = toISO(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 45));
  const from = monthStart(now) < t ? monthStart(now) : t;
  const { data: posts } = useLoader(() => getPosts(client.id, from, ahead > monthEnd(now) ? ahead : monthEnd(now)), [client.id]);
  const { data: designs } = useLoader(() => getDesigns(client.id), [client.id]);
  const { data: notes } = useLoader(() => getNotes(client.id, toISO(new Date(now.getFullYear(), now.getMonth() - 1, 1)), ahead), [client.id]);
  const { data: photos } = useLoader(() => getPhotos(client.id), [client.id]);

  const thisMonth = (posts || []).filter((p) => p.post_on >= monthStart(now) && p.post_on <= monthEnd(now));
  const needs = (posts || []).filter((p) => p.status === 'needs_approval');
  const coming = (posts || []).filter((p) => p.post_on >= t && p.status !== 'posted').slice(0, 5);
  const fresh = (designs || []).filter((d) => d.month === monthStart(now)).slice(0, 6);
  const recentNotes = (notes || []).slice().sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 3);
  const photosThisMonth = (photos || []).filter((p) => p.created_at.slice(0, 7) === t.slice(0, 7)).length;
  const monthName = now.toLocaleDateString('en-US', { month: 'long' });
  const isOwner = profile?.role === 'owner';

  return (
    <div className="stack" style={{ gap: 20 }}>
      <section className="hero">
        {SPARKLES.map((s, i) => (
          <span key={i} className="sparkle" style={{ top: s.top, right: s.right, animationDelay: s.delay }} aria-hidden="true">
            <Icon name="sparkle" size={s.size} filled />
          </span>
        ))}
        <div className="eyebrow" style={{ color: 'rgba(255,255,255,.85)' }}>
          {monthName} at a glance
        </div>
        <h1 style={{ marginTop: 6, maxWidth: 640 }}>Hi, {client.name}! Here's your marketing this month.</h1>
        <p style={{ marginTop: 8, maxWidth: 620 }}>Approve what's coming up, copy captions with one tap, and send Rachel your photos. That's it.</p>
        <div className="row" style={{ marginTop: 18, gap: 12 }}>
          <div className="stat">
            <b>{thisMonth.length}</b>
            <span>posts planned</span>
          </div>
          <div className="stat">
            <b>{needs.length}</b>
            <span>need your OK</span>
          </div>
          <div className="stat">
            <b>{thisMonth.filter((p) => p.status === 'approved' || p.status === 'posted').length}</b>
            <span>ready to go</span>
          </div>
          <div className="stat">
            <b>{fresh.length}</b>
            <span>new designs</span>
          </div>
        </div>
      </section>

      <section className="row" aria-label="Needs you">
        <h2 style={{ fontSize: 17, marginRight: 4 }}>Needs you · {needs.length + (photosThisMonth === 0 ? 1 : 0)}</h2>
        {needs.map((p) => (
          <Link key={p.id} className="todo" to={`calendar?day=${p.post_on}`}>
            <span className="dot" style={{ background: '#c2410c' }} /> Approve “{p.design?.title}” · {shortDate(p.post_on)}
          </Link>
        ))}
        {photosThisMonth === 0 && (
          <Link className="todo" to="shots">
            <Icon name="camera" size={16} /> Snap a few shots from this month's list
          </Link>
        )}
        {needs.length === 0 && photosThisMonth > 0 && <span className="muted small">You're all caught up.</span>}
      </section>

      <div className="grid grid-2">
        <section className="card stack">
          <div className="row">
            <h2 style={{ flex: 1 }}>Coming up</h2>
            <Link to="calendar" className="small">
              Open calendar
            </Link>
          </div>
          {!posts ? (
            <p className="muted small">Loading…</p>
          ) : coming.length === 0 ? (
            <p className="muted small">Nothing scheduled yet. New posts show up here as soon as Rachel adds them.</p>
          ) : (
            coming.map((p) => (
              <Link key={p.id} to={`calendar?day=${p.post_on}`} className="list-row" style={{ textDecoration: 'none', color: 'inherit' }}>
                <Thumb path={p.design?.image_path} alt="" />
                <span className="stack" style={{ gap: 2, flex: 1 }}>
                  <b>{p.design?.title}</b>
                  <span className="small muted">
                    {shortDate(p.post_on)} · {p.platforms.join(', ')}
                  </span>
                </span>
                <StatusPill status={p.status} />
              </Link>
            ))
          )}
        </section>

        <section className="stack" style={{ gap: 16 }}>
          <ShotGlimpse clientId={client.id} isOwner={isOwner} />
          <div className="hrc-note">
            <div className="stack" style={{ gap: 6 }}>
              <span className="hand">A note from Rachel</span>
              <p className="small">Real photos of your place and your people make my designs work so much harder for you. Snap a few whenever something looks good, and I'll do the rest.</p>
              <div>
                <Link className="btn small primary" to="photos">
                  <Icon name="upload" size={16} /> Upload photos
                </Link>
              </div>
            </div>
          </div>
          <div className="card stack">
            <h2>Latest notes</h2>
            {recentNotes.length === 0 ? (
              <p className="muted small">Tap any day on the calendar to leave Rachel a note.</p>
            ) : (
              recentNotes.map((n) => (
                <Link key={n.id} to={`calendar?day=${n.note_on}`} className="note" style={{ textDecoration: 'none', color: 'inherit' }}>
                  <b>
                    {n.author_name || 'Someone'} · for {shortDate(n.note_on)} · {timeAgo(n.created_at)}
                  </b>
                  <div>{n.body}</div>
                </Link>
              ))
            )}
          </div>
        </section>
      </div>

      <section className="stack">
        <div className="row">
          <h2 style={{ flex: 1 }}>New this month</h2>
          <Link to="designs" className="small">
            See all designs
          </Link>
        </div>
        {fresh.length === 0 ? (
          <div className="card">
            <p className="muted small">{isOwner ? `Upload this month's designs on the Designs page and they'll show up here.` : `This month's designs are on the way.`}</p>
          </div>
        ) : (
          <div className="designs">
            {fresh.map((d) => (
              <Link key={d.id} to="designs" className="design" style={{ textDecoration: 'none', color: 'inherit' }}>
                <Thumb path={d.image_path} alt={d.title} />
                <div className="design-body">
                  <span className="design-title">{d.title}</span>
                  <span className="small muted">{d.format}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

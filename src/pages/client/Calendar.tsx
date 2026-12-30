import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useClient } from '../../lib/useClient';
import { useAuth } from '../../lib/auth';
import { getDesigns, getNotes, getPosts, useLoader } from '../../lib/data';
import { addMonths, fromISO, monthEnd, monthLabel, monthStart, shortDate, toISO, today } from '../../lib/dates';
import { useFileUrls } from '../../lib/files';
import { GOALS, GOAL_COLORS, STATUS_COLOR, type Post } from '../../lib/types';
import { Icon } from '../../components/Icon';
import { Thumb } from '../../components/Thumb';
import { StatusPill } from '../../components/Pills';
import { DayModal } from '../../components/DayModal';

type View = 'calendar' | 'list' | 'feed';

export default function Calendar() {
  const { client } = useClient();
  const { profile } = useAuth();
  const isOwner = profile?.role === 'owner';
  const [params, setParams] = useSearchParams();
  const openDay = params.get('day');
  const [month, setMonth] = useState(() => (openDay ? new Date(fromISO(openDay).getFullYear(), fromISO(openDay).getMonth(), 1) : new Date(new Date().getFullYear(), new Date().getMonth(), 1)));
  const [view, setView] = useState<View>('calendar');
  const [goal, setGoal] = useState('All');

  const from = monthStart(month);
  const to = monthEnd(month);
  const { data: posts, reload: reloadPosts } = useLoader(() => getPosts(client.id, from, to), [client.id, from, to]);
  const { data: notes, reload: reloadNotes } = useLoader(() => getNotes(client.id, from, to), [client.id, from, to]);
  const { data: designs } = useLoader(() => (isOwner ? getDesigns(client.id) : Promise.resolve([])), [client.id, isOwner]);
  // Modal can be opened for a day outside the visible month (from a link), so load that day separately.
  const outside = openDay && (openDay < from || openDay > to) ? openDay : null;
  const { data: extraPosts, reload: reloadExtra } = useLoader(() => (outside ? getPosts(client.id, outside, outside) : Promise.resolve([])), [client.id, outside]);
  const { data: extraNotes, reload: reloadExtraNotes } = useLoader(() => (outside ? getNotes(client.id, outside, outside) : Promise.resolve([])), [client.id, outside]);

  const visible = useMemo(() => (posts || []).filter((p) => goal === 'All' || p.design?.goal === goal), [posts, goal]);
  const byDay = useMemo(() => {
    const m: Record<string, Post[]> = {};
    visible.forEach((p) => (m[p.post_on] ||= []).push(p));
    return m;
  }, [visible]);
  const noteDays = new Set((notes || []).map((n) => n.note_on));
  const urls = useFileUrls('designs', visible.map((p) => p.design?.image_path));
  const waiting = (posts || []).filter((p) => p.status === 'needs_approval');

  const cells = useMemo(() => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const start = new Date(first);
    start.setDate(1 - first.getDay());
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    }).filter((d, i) => i < 35 || d.getMonth() === month.getMonth());
  }, [month]);

  const reloadAll = () => {
    reloadPosts();
    reloadNotes();
    reloadExtra();
    reloadExtraNotes();
  };
  const open = (day: string) => setParams({ day });
  const close = () => setParams({});
  const t = today();

  const dayPosts = openDay ? (outside ? extraPosts || [] : (posts || []).filter((p) => p.post_on === openDay)) : [];
  const dayNotes = openDay ? (outside ? extraNotes || [] : (notes || []).filter((n) => n.note_on === openDay)) : [];

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Calendar · {monthLabel(month)}</h1>
          <p>Tap any day to see the post, approve it, ask for a change or leave a note. When it's time, use Send to Meta to post it.</p>
        </div>
        <div className="row">
          <button className="btn icon" aria-label="Previous month" onClick={() => setMonth((m) => addMonths(m, -1))}>
            <Icon name="left" />
          </button>
          <button className="btn small" onClick={() => setMonth(new Date(new Date().getFullYear(), new Date().getMonth(), 1))}>
            This month
          </button>
          <button className="btn icon" aria-label="Next month" onClick={() => setMonth((m) => addMonths(m, 1))}>
            <Icon name="right" />
          </button>
        </div>
      </div>

      {waiting.length > 0 && (
        <div className="help" style={{ marginBottom: 14, background: '#fff7ed', color: '#9a3412' }}>
          <Icon name="info" size={18} />
          <span>
            <b>
              {waiting.length} post{waiting.length === 1 ? '' : 's'} need{waiting.length === 1 ? 's' : ''} your approval:
            </b>{' '}
            {waiting.map((p, i) => (
              <span key={p.id}>
                {i > 0 && ', '}
                <button className="btn ghost small" style={{ minHeight: 28, padding: '0 6px', color: 'inherit', textDecoration: 'underline' }} onClick={() => open(p.post_on)}>
                  {p.design?.title} ({shortDate(p.post_on)})
                </button>
              </span>
            ))}
          </span>
        </div>
      )}

      <div className="row" style={{ marginBottom: 14 }}>
        <div className="chips" role="group" aria-label="View">
          {(
            [
              ['calendar', 'Calendar'],
              ['list', 'List'],
              ['feed', 'Feed preview'],
            ] as [View, string][]
          ).map(([k, l]) => (
            <button key={k} className="chip" aria-pressed={view === k} onClick={() => setView(k)}>
              {l}
            </button>
          ))}
        </div>
        <span className="spacer" />
        <label className="row small" style={{ gap: 6 }}>
          Goal
          <select className="input" style={{ width: 'auto', minHeight: 36, padding: '4px 10px' }} value={goal} onChange={(e) => setGoal(e.target.value)}>
            <option value="All">All goals</option>
            {GOALS.map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
        </label>
      </div>

      {!posts ? (
        <p className="muted">Loading calendar…</p>
      ) : view === 'calendar' ? (
        <div className="cal">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
            <div key={d} className="cal-head">
              {d}
            </div>
          ))}
          {cells.map((d) => {
            const iso = toISO(d);
            const inMonth = d.getMonth() === month.getMonth();
            const ps = inMonth ? byDay[iso] || [] : [];
            const label = d.toLocaleDateString('en-US', { month: 'long', day: 'numeric' }) + (ps.length ? ': ' + ps.map((p) => p.design?.title).join(', ') : ', nothing scheduled') + (noteDays.has(iso) ? ', has notes' : '');
            return (
              <button key={iso} className={'cal-day' + (inMonth ? '' : ' out') + (iso === t ? ' today' : '')} disabled={!inMonth} onClick={() => open(iso)} aria-label={label}>
                <span className="cal-num">{d.getDate()}</span>
                {inMonth && noteDays.has(iso) && (
                  <span className="cal-note">
                    <Icon name="note" size={14} />
                  </span>
                )}
                {ps.map((p) => (
                  <span key={p.id} className="cal-post" style={{ boxShadow: `inset 3px 0 0 ${STATUS_COLOR[p.status]}` }}>
                    {p.design?.image_path && urls[p.design.image_path] ? <img src={urls[p.design.image_path]} alt="" /> : <span className="mini" />}
                    <span>{p.design?.title}</span>
                  </span>
                ))}
              </button>
            );
          })}
        </div>
      ) : view === 'list' ? (
        <div className="card">
          {visible.length === 0 && <p className="muted">Nothing scheduled this month yet.</p>}
          {visible.map((p) => (
            <button key={p.id} className="list-row" onClick={() => open(p.post_on)}>
              <Thumb path={p.design?.image_path} alt="" />
              <span className="stack" style={{ gap: 4, flex: 1 }}>
                <b>{p.design?.title}</b>
                <span className="small muted">
                  {fromISO(p.post_on).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })} · {p.design?.format} · {p.platforms.join(', ')}
                </span>
              </span>
              {p.design && <span className="dot" style={{ background: GOAL_COLORS[p.design.goal] }} aria-hidden="true" />}
              <StatusPill status={p.status} />
            </button>
          ))}
        </div>
      ) : (
        <div className="stack">
          <p className="small muted">How your Instagram grid will look once this month's posts go up, newest first. Move a post on the calendar and this updates to match.</p>
          <div className="feed">
            {visible
              .filter((p) => p.platforms.includes('Instagram') && p.design?.format !== 'Story')
              .slice()
              .reverse()
              .map((p) => (
                <button key={p.id} onClick={() => open(p.post_on)} style={{ padding: 0, border: 0, background: 'none', cursor: 'pointer' }} aria-label={`${p.design?.title}, ${shortDate(p.post_on)}`}>
                  <Thumb path={p.design?.image_path} alt="" />
                </button>
              ))}
          </div>
        </div>
      )}

      <div className="row small muted" style={{ marginTop: 12, gap: 14 }}>
        {(['needs_approval', 'approved', 'changes_requested', 'posted', 'draft'] as const).map((s) => (
          <span key={s} className="row" style={{ gap: 6 }}>
            <span className="dot" style={{ background: STATUS_COLOR[s] }} />
            {s === 'needs_approval' ? 'Needs approval' : s === 'changes_requested' ? 'Changes asked for' : s[0].toUpperCase() + s.slice(1)}
          </span>
        ))}
      </div>

      {openDay && (
        <DayModal day={openDay} clientId={client.id} clientName={client.name} posts={dayPosts} notes={dayNotes} designs={designs || []} isOwner={isOwner} onClose={close} onChanged={reloadAll} />
      )}
    </div>
  );
}

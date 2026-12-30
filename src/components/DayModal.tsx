import { useState } from 'react';
import type { Design, Note, Post, PostStatus } from '../lib/types';
import { STATUS_LABEL } from '../lib/types';
import { addNote, deletePost, schedulePost, setPostStatus } from '../lib/data';
import { supabase } from '../lib/supabase';
import { longDate, timeAgo } from '../lib/dates';
import { useAuth, displayName } from '../lib/auth';
import { Modal } from './Modal';
import { Thumb } from './Thumb';
import { CopyButton } from './CopyButton';
import { StatusPill, GoalPill } from './Pills';
import { Icon } from './Icon';
import { SendToMeta } from './SendToMeta';

function PostBlock({ post, isOwner, onChanged }: { post: Post; isOwner: boolean; onChanged: () => void }) {
  const d = post.design;
  const caption = post.caption || d?.captions[0] || '';
  const [asking, setAsking] = useState(false);
  const [ask, setAsk] = useState('');
  const [meta, setMeta] = useState(false);
  const [err, setErr] = useState('');
  const run = async (fn: () => Promise<void>) => {
    setErr('');
    try {
      await fn();
      onChanged();
    } catch (e) {
      setErr((e as Error).message);
    }
  };
  if (!d) return null;
  return (
    <div className="card split" style={{ boxShadow: 'none', gridTemplateColumns: 'minmax(0, 200px) minmax(0, 1fr)' }}>
      <Thumb path={d.image_path} alt={d.title} />
      <div className="stack" style={{ gap: 10 }}>
        <div className="row">
          <h3 style={{ flex: 1 }}>{d.title}</h3>
          <StatusPill status={post.status} />
        </div>
        <div className="row small muted" style={{ gap: 6 }}>
          {d.format} · {post.platforms.join(', ')} <GoalPill goal={d.goal} />
        </div>
        {caption && (
          <>
            <div className="caption-box" style={{ maxHeight: 160, overflowY: 'auto' }}>
              {caption}
            </div>
          </>
        )}
        {post.status === 'changes_requested' && post.change_request && (
          <div className="note">
            <b>Changes asked for</b>
            <div>{post.change_request}</div>
          </div>
        )}
        <div className="row">
          {caption && <CopyButton text={caption} />}
          {(post.status === 'needs_approval' || post.status === 'changes_requested' || post.status === 'draft') && (
            <button className="btn good small" onClick={() => run(() => setPostStatus(post.id, 'approved'))}>
              <Icon name="check" size={16} /> Approve
            </button>
          )}
          {post.status !== 'posted' && (
            <button className="btn small" onClick={() => setAsking((x) => !x)} aria-expanded={asking}>
              <Icon name="edit" size={16} /> Ask for changes
            </button>
          )}
          <button className="btn primary small" onClick={() => setMeta(true)}>
            <Icon name="send" size={16} /> Send to Meta
          </button>
        </div>
        {asking && (
          <div className="stack" style={{ gap: 8 }}>
            <label className="field">
              What should change?
              <textarea className="input" value={ask} onChange={(e) => setAsk(e.target.value)} placeholder="For example: can we mention the new card readers?" />
            </label>
            <div>
              <button
                className="btn dark small"
                disabled={!ask.trim()}
                onClick={() =>
                  run(async () => {
                    await setPostStatus(post.id, 'changes_requested', ask.trim());
                    setAsking(false);
                    setAsk('');
                  })
                }
              >
                Send to Rachel
              </button>
            </div>
          </div>
        )}
        {isOwner && (
          <div className="row" style={{ borderTop: '1px solid var(--line)', paddingTop: 10 }}>
            <label className="row small" style={{ gap: 6 }}>
              Status
              <select className="input" style={{ width: 'auto', minHeight: 36, padding: '4px 10px' }} value={post.status} onChange={(e) => run(() => setPostStatus(post.id, e.target.value as PostStatus))}>
                {(Object.keys(STATUS_LABEL) as PostStatus[]).map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABEL[s]}
                  </option>
                ))}
              </select>
            </label>
            <label className="row small" style={{ gap: 6 }}>
              Move to
              <input className="input" type="date" style={{ width: 'auto', minHeight: 36, padding: '4px 10px' }} defaultValue={post.post_on} onBlur={(e) => e.target.value && e.target.value !== post.post_on && run(async () => { const { error } = await supabase.from('posts').update({ post_on: e.target.value }).eq('id', post.id); if (error) throw error; })} />
            </label>
            <button className="btn danger small" onClick={() => window.confirm('Take this post off the calendar?') && run(() => deletePost(post.id))}>
              <Icon name="trash" size={16} /> Remove
            </button>
          </div>
        )}
        {err && <div className="error">{err}</div>}
      </div>
      {meta && <SendToMeta post={post} onClose={() => setMeta(false)} onDone={onChanged} />}
    </div>
  );
}

export function DayModal({ day, clientId, clientName, posts, notes, designs, isOwner, onClose, onChanged }: { day: string; clientId: string; clientName: string; posts: Post[]; notes: Note[]; designs: Design[]; isOwner: boolean; onClose: () => void; onChanged: () => void }) {
  const { profile } = useAuth();
  const [draft, setDraft] = useState('');
  const [pick, setPick] = useState('');
  const [err, setErr] = useState('');

  return (
    <Modal title={longDate(day)} sub={posts.length ? `${posts.length} post${posts.length === 1 ? '' : 's'}` : 'Nothing scheduled yet'} onClose={onClose}>
      <div className="stack" style={{ gap: 18 }}>
        {posts.map((p) => (
          <PostBlock key={p.id} post={p} isOwner={isOwner} onChanged={onChanged} />
        ))}
        {isOwner && (
          <div className="row">
            <select className="input" style={{ flex: 1, minWidth: 200 }} value={pick} onChange={(e) => setPick(e.target.value)} aria-label="Pick a design to schedule">
              <option value="">Add a design to this day…</option>
              {designs.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.title} ({d.format})
                </option>
              ))}
            </select>
            <button
              className="btn hrc"
              disabled={!pick}
              onClick={async () => {
                const d = designs.find((x) => x.id === pick);
                if (!d) return;
                try {
                  await schedulePost(clientId, d, day, 'needs_approval', ['Instagram', 'Facebook']);
                  setPick('');
                  onChanged();
                } catch (e) {
                  setErr((e as Error).message);
                }
              }}
            >
              Schedule
            </button>
          </div>
        )}
        <div className="stack">
          <h3>Notes for this day</h3>
          {notes.length === 0 && <p className="small muted">No notes yet. Leave one for {isOwner ? clientName : 'Rachel'}: an idea, a change, an event coming up.</p>}
          {notes.map((n) => (
            <div key={n.id} className="note">
              <b>
                {n.author_name || 'Someone'} · {timeAgo(n.created_at)}
              </b>
              <div style={{ whiteSpace: 'pre-wrap' }}>{n.body}</div>
            </div>
          ))}
          <label className="field">
            <span className="sr-only">Write a note</span>
            <textarea className="input" placeholder="Write a note…" value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={2000} />
          </label>
          <div>
            <button
              className="btn primary"
              disabled={!draft.trim()}
              onClick={async () => {
                try {
                  await addNote(clientId, day, draft.trim(), profile?.role === 'owner' ? 'Rachel · HRC Creative' : displayName(profile, clientName));
                  setDraft('');
                  onChanged();
                } catch (e) {
                  setErr((e as Error).message);
                }
              }}
            >
              <Icon name="note" size={16} /> Add note
            </button>
          </div>
        </div>
        {err && <div className="error">{err}</div>}
      </div>
    </Modal>
  );
}

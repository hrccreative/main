import { useState } from 'react';
import type { Design, PostStatus } from '../lib/types';
import { GOAL_HELP, PLATFORMS, slidesOf } from '../lib/types';
import { downloadFile, downloadMany, safeName, extOf } from '../lib/files';
import { schedulePost } from '../lib/data';
import { supabase } from '../lib/supabase';
import { today } from '../lib/dates';
import { Modal } from './Modal';
import { Thumb } from './Thumb';
import { Carousel } from './Carousel';
import { CopyButton } from './CopyButton';
import { GoalPill } from './Pills';
import { Icon } from './Icon';

export function DesignModal({ design, fav, onFav, isOwner, onClose, onChanged }: { design: Design; fav: boolean; onFav: () => void; isOwner: boolean; onClose: () => void; onChanged: () => void }) {
  const [side, setSide] = useState<'post' | 'story'>('post');
  const [day, setDay] = useState(today());
  const [status, setStatus] = useState<PostStatus>('needs_approval');
  const [plats, setPlats] = useState<string[]>(['Instagram', 'Facebook']);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const path = side === 'story' && design.story_path ? design.story_path : design.image_path;
  const slides = slidesOf(design);
  const isCarousel = slides.length > 1;

  async function dl(p: string | null, suffix: string) {
    if (!p) return;
    try {
      await downloadFile('designs', p, `${safeName(design.title)}${suffix}.${extOf(p)}`);
    } catch (e) {
      setErr((e as Error).message);
    }
  }

  return (
    <Modal title={design.title} sub={`${design.format} · ${new Date(design.month + 'T12:00:00').toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`} onClose={onClose}>
      <div className="split">
        <div className="stack">
          {design.story_path && (
            <div className="chips" role="group" aria-label="Which version">
              <button className="chip" aria-pressed={side === 'post'} onClick={() => setSide('post')}>
                Post 4:5
              </button>
              <button className="chip" aria-pressed={side === 'story'} onClick={() => setSide('story')}>
                Story 9:16
              </button>
            </div>
          )}
          {isCarousel && side === 'post' ? (
            <Carousel paths={slides} alt={design.title} />
          ) : (
            <div style={{ borderRadius: 14, overflow: 'hidden', maxWidth: side === 'story' ? 300 : undefined }}>
              <Thumb path={path} alt={design.title} shape={side === 'story' ? 'story' : 'post'} />
            </div>
          )}
          <div className="row">
            {isCarousel ? (
              <button className="btn small" onClick={() => downloadMany('designs', slides.map((p, i) => ({ path: p, name: `${safeName(design.title)}-${i + 1}.${extOf(p)}` }))).catch((e) => setErr(e.message))}>
                <Icon name="download" size={16} /> Download all {slides.length} slides
              </button>
            ) : (
              <button className="btn small" onClick={() => dl(design.image_path, '-post')} disabled={!design.image_path}>
                <Icon name="download" size={16} /> Download post
              </button>
            )}
            {design.story_path && (
              <button className="btn small" onClick={() => dl(design.story_path, '-story')}>
                <Icon name="download" size={16} /> Download story
              </button>
            )}
            <button className="btn small" onClick={onFav} aria-pressed={fav}>
              <Icon name="heart" size={16} filled={fav} /> {fav ? 'Favorite' : 'Add to favorites'}
            </button>
          </div>
        </div>
        <div className="stack" style={{ gap: 16 }}>
          <div className="stack" style={{ gap: 6 }}>
            <GoalPill goal={design.goal} />
            <p className="small muted">{GOAL_HELP[design.goal]}</p>
          </div>
          <div className="stack">
            <h3>Captions</h3>
            {design.captions.length === 0 && <p className="muted small">No caption yet.</p>}
            {design.captions.map((c, i) => (
              <div key={i} className="stack" style={{ gap: 6 }}>
                <div className="caption-box">{c}</div>
                <div>
                  <CopyButton text={c} label={design.captions.length > 1 ? `Copy option ${i + 1}` : 'Copy caption'} />
                </div>
              </div>
            ))}
          </div>
          {design.tip && (
            <div className="help">
              <Icon name="info" size={18} />
              <span>
                <b>Tip: </b>
                {design.tip}
              </span>
            </div>
          )}
          {isOwner && (
            <div className="card stack" style={{ boxShadow: 'none' }}>
              <h3>Put it on the calendar</h3>
              <div className="grid grid-2" style={{ gap: 10 }}>
                <label className="field">
                  Day
                  <input className="input" type="date" value={day} onChange={(e) => setDay(e.target.value)} />
                </label>
                <label className="field">
                  Status
                  <select className="input" value={status} onChange={(e) => setStatus(e.target.value as PostStatus)}>
                    <option value="needs_approval">Needs their approval</option>
                    <option value="draft">Draft (they can see it)</option>
                    <option value="approved">Already approved</option>
                  </select>
                </label>
              </div>
              <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
                <legend className="small" style={{ fontWeight: 600, marginBottom: 6 }}>
                  Where it goes
                </legend>
                <div className="chips">
                  {PLATFORMS.map((p) => (
                    <button key={p} type="button" className="chip" aria-pressed={plats.includes(p)} onClick={() => setPlats((x) => (x.includes(p) ? x.filter((y) => y !== p) : [...x, p]))}>
                      {p}
                    </button>
                  ))}
                </div>
              </fieldset>
              <div className="row">
                <button
                  className="btn primary"
                  onClick={async () => {
                    setErr('');
                    try {
                      await schedulePost(design.client_id, design, day, status, plats);
                      setMsg('Added to the calendar.');
                      onChanged();
                    } catch (e) {
                      setErr((e as Error).message);
                    }
                  }}
                >
                  Add to calendar
                </button>
                <button
                  className="btn danger"
                  onClick={async () => {
                    if (!window.confirm('Delete this design? It also comes off the calendar.')) return;
                    const paths = [...slides, design.story_path].filter(Boolean) as string[];
                    const { error } = await supabase.from('designs').delete().eq('id', design.id);
                    if (error) return setErr(error.message);
                    if (paths.length) await supabase.storage.from('designs').remove(paths);
                    onChanged();
                    onClose();
                  }}
                >
                  <Icon name="trash" size={16} /> Delete
                </button>
              </div>
              {msg && <div className="success">{msg}</div>}
            </div>
          )}
          {err && <div className="error">{err}</div>}
        </div>
      </div>
    </Modal>
  );
}

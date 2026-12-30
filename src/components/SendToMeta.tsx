import type { ReactNode } from 'react';
import { useState } from 'react';
import type { Post } from '../lib/types';
import { downloadFile, downloadMany, extOf, safeName } from '../lib/files';
import { slidesOf } from '../lib/types';
import { setPostStatus } from '../lib/data';
import { Modal } from './Modal';
import { CopyButton } from './CopyButton';
import { Icon } from './Icon';

const COMPOSER = 'https://business.facebook.com/latest/composer';

export function SendToMeta({ post, onClose, onDone }: { post: Post; onClose: () => void; onDone: () => void }) {
  const d = post.design!;
  const caption = post.caption || d.captions[0] || '';
  const slides = slidesOf(d);
  const [err, setErr] = useState('');
  const [done, setDone] = useState<Record<string, boolean>>({});
  const mark = (k: string) => setDone((x) => ({ ...x, [k]: true }));

  async function dl(p: string | null, suffix: string, k: string) {
    if (!p) return;
    try {
      await downloadFile('designs', p, `${safeName(d.title)}${suffix}.${extOf(p)}`);
      mark(k);
    } catch (e) {
      setErr((e as Error).message);
    }
  }

  const Step = ({ n, k, title, children }: { n: number; k: string; title: string; children: ReactNode }) => (
    <div className="row" style={{ alignItems: 'flex-start', gap: 14 }}>
      <span className="side-logo" style={{ width: 34, height: 34, fontSize: 14, borderRadius: 999, background: done[k] ? '#15803d' : undefined }} aria-hidden="true">
        {done[k] ? <Icon name="check" size={18} /> : n}
      </span>
      <div className="stack" style={{ gap: 8, flex: 1 }}>
        <b>{title}</b>
        {children}
      </div>
    </div>
  );

  return (
    <Modal title="Send to Meta" sub={d.title} onClose={onClose} narrow>
      <div className="stack" style={{ gap: 18 }}>
        <p className="muted small">Meta Business Suite posts to Facebook and Instagram at the same time. Four quick steps:</p>
        <Step n={1} k="dl" title="Download the design">
          <div className="row">
            {slides.length > 1 ? (
              <button
                className="btn small"
                onClick={() =>
                  downloadMany('designs', slides.map((p, i) => ({ path: p, name: `${safeName(d.title)}-${i + 1}.${extOf(p)}` })))
                    .then(() => mark('dl'))
                    .catch((e) => setErr(e.message))
                }
              >
                <Icon name="download" size={16} /> All {slides.length} slides
              </button>
            ) : (
              <button className="btn small" onClick={() => dl(d.image_path, '-post', 'dl')}>
                <Icon name="download" size={16} /> Post
              </button>
            )}
            {d.story_path && (
              <button className="btn small" onClick={() => dl(d.story_path, '-story', 'dl')}>
                <Icon name="download" size={16} /> Story
              </button>
            )}
          </div>
        </Step>
        <Step n={2} k="cap" title="Copy the caption">
          <div className="caption-box" style={{ maxHeight: 140, overflowY: 'auto' }}>
            {caption || 'No caption on this one.'}
          </div>
          {caption && (
            <div onClick={() => mark('cap')}>
              <CopyButton text={caption} />
            </div>
          )}
        </Step>
        <Step n={3} k="open" title="Open Meta Business Suite">
          <p className="small muted">Choose Create post, add the design you downloaded{slides.length > 1 ? ` (select all ${slides.length} slides in order, 1 first)` : ''}, paste the caption, tick Facebook and Instagram, then Publish or Schedule for {new Date(post.post_on + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}.</p>
          <div>
            <a className="btn primary small" href={COMPOSER} target="_blank" rel="noopener noreferrer" onClick={() => mark('open')}>
              Open Meta Business Suite <Icon name="external" size={16} />
            </a>
          </div>
        </Step>
        <Step n={4} k="posted" title="Mark it as posted">
          <div>
            <button
              className="btn good small"
              disabled={post.status === 'posted'}
              onClick={async () => {
                try {
                  await setPostStatus(post.id, 'posted');
                  mark('posted');
                  onDone();
                } catch (e) {
                  setErr((e as Error).message);
                }
              }}
            >
              <Icon name="check" size={16} /> {post.status === 'posted' ? 'Already marked as posted' : "It's posted"}
            </button>
          </div>
        </Step>
        {err && <div className="error">{err}</div>}
      </div>
    </Modal>
  );
}

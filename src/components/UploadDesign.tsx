import { useState, type FormEvent } from 'react';
import { FORMATS, GOALS, GOAL_HELP, type Format, type Goal } from '../lib/types';
import { uploadFile } from '../lib/files';
import { supabase } from '../lib/supabase';
import { monthStart } from '../lib/dates';
import { Modal } from './Modal';
import { Icon } from './Icon';

export function UploadDesign({ clientId, onClose, onDone }: { clientId: string; onClose: () => void; onDone: () => void }) {
  const [title, setTitle] = useState('');
  const [format, setFormat] = useState<Format>('Post');
  const [goal, setGoal] = useState<Goal>('Brand awareness');
  const [month, setMonth] = useState(monthStart(new Date()).slice(0, 7));
  const [post, setPost] = useState<File | null>(null);
  const [story, setStory] = useState<File | null>(null);
  const [captions, setCaptions] = useState<string[]>(['']);
  const [tip, setTip] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!post) return setErr('Please choose the design file.');
    setBusy(true);
    setErr('');
    try {
      const image_path = await uploadFile('designs', `${clientId}/designs`, post, title);
      const story_path = story ? await uploadFile('designs', `${clientId}/designs`, story, title + '-story') : null;
      const { error } = await supabase.from('designs').insert({
        client_id: clientId,
        title: title.trim(),
        format,
        goal,
        month: month + '-01',
        image_path,
        story_path,
        captions: captions.map((c) => c.trim()).filter(Boolean),
        tip: tip.trim() || null,
      });
      if (error) throw error;
      onDone();
      onClose();
    } catch (e2) {
      setErr((e2 as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title="Upload a design" sub="Owner" onClose={onClose}>
      <form className="stack" style={{ gap: 16 }} onSubmit={submit}>
        <label className="field">
          Name
          <span className="hint">What they'll see on the card, like “Snow day? We've got you”.</span>
          <input className="input" required value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <div className="grid grid-3" style={{ gap: 12 }}>
          <label className="field">
            Type
            <select className="input" value={format} onChange={(e) => setFormat(e.target.value as Format)}>
              {FORMATS.map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
          </label>
          <label className="field">
            Goal
            <select className="input" value={goal} onChange={(e) => setGoal(e.target.value as Goal)}>
              {GOALS.map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
          </label>
          <label className="field">
            Month
            <input className="input" type="month" required value={month} onChange={(e) => setMonth(e.target.value)} />
          </label>
        </div>
        <p className="small muted">{GOAL_HELP[goal]}</p>
        <div className="grid grid-2" style={{ gap: 12 }}>
          <label className="field">
            Design file
            <span className="hint">4:5 post (1080×1350), image or video.</span>
            <input className="input" type="file" accept="image/*,video/*" required onChange={(e) => setPost(e.target.files?.[0] || null)} />
          </label>
          <label className="field">
            Story version (optional)
            <span className="hint">9:16 (1080×1920).</span>
            <input className="input" type="file" accept="image/*,video/*" onChange={(e) => setStory(e.target.files?.[0] || null)} />
          </label>
        </div>
        <div className="stack" style={{ gap: 8 }}>
          <b className="small">Captions</b>
          {captions.map((c, i) => (
            <textarea
              key={i}
              className="input"
              aria-label={`Caption option ${i + 1}`}
              placeholder={i === 0 ? 'Caption, with hashtags' : 'Another option'}
              value={c}
              onChange={(e) => setCaptions((x) => x.map((y, j) => (j === i ? e.target.value : y)))}
            />
          ))}
          <div>
            <button type="button" className="btn small" onClick={() => setCaptions((x) => [...x, ''])}>
              <Icon name="plus" size={16} /> Add another caption option
            </button>
          </div>
        </div>
        <label className="field">
          Tip for them (optional)
          <span className="hint">Like “Post this in the morning before the snow starts.”</span>
          <input className="input" value={tip} onChange={(e) => setTip(e.target.value)} />
        </label>
        {err && <div className="error">{err}</div>}
        <div className="row">
          <button className="btn hrc" type="submit" disabled={busy}>
            {busy ? 'Uploading…' : 'Upload design'}
          </button>
          <button className="btn" type="button" onClick={onClose}>
            Cancel
          </button>
        </div>
      </form>
    </Modal>
  );
}

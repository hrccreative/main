import { useRef, useState } from 'react';
import { useClient } from '../../lib/useClient';
import { useAuth } from '../../lib/auth';
import { getPhotos, useLoader } from '../../lib/data';
import { PHOTO_FOLDERS, type Photo } from '../../lib/types';
import { downloadFile, uploadFile } from '../../lib/files';
import { supabase } from '../../lib/supabase';
import { Thumb } from '../../components/Thumb';
import { Icon } from '../../components/Icon';

const TIPS = [
  'Turn your phone sideways for video and upright for photos.',
  'Stand near a window. Soft daylight beats the overhead lights.',
  'Wipe your camera lens on your shirt first. It makes a big difference.',
  'Take three of everything: wide, medium and close up.',
  'Real people (with their OK) get far more attention than empty rooms.',
];

export default function Photos() {
  const { client } = useClient();
  const { profile } = useAuth();
  const isOwner = profile?.role === 'owner';
  const { data: photos, reload, error } = useLoader(() => getPhotos(client.id), [client.id]);
  const [folder, setFolder] = useState<string>('All');
  const [target, setTarget] = useState<string>('New uploads');
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const input = useRef<HTMLInputElement>(null);

  const folders = Array.from(new Set([...PHOTO_FOLDERS, ...(photos || []).map((p) => p.folder)]));
  const shown = (photos || []).filter((p) => folder === 'All' || (folder === 'Brand favorites' ? p.is_favorite : p.folder === folder));
  const count = (f: string) => (photos || []).filter((p) => (f === 'Brand favorites' ? p.is_favorite : p.folder === f)).length;

  async function upload(files: FileList | null) {
    if (!files || !files.length) return;
    setErr('');
    const list = Array.from(files);
    try {
      for (let i = 0; i < list.length; i++) {
        const f = list[i];
        setBusy(`Uploading ${i + 1} of ${list.length}…`);
        if (f.size > 50 * 1024 * 1024) throw new Error(`${f.name} is over 50 MB. Try a shorter clip, or send it to Rachel another way.`);
        const path = await uploadFile('photos', client.id, f);
        const { error } = await supabase.from('photos').insert({ client_id: client.id, folder: target, path, file_name: f.name, mime: f.type || null });
        if (error) throw error;
      }
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy('');
      if (input.current) input.current.value = '';
      reload();
    }
  }

  async function update(p: Photo, patch: Partial<Photo>) {
    const { error } = await supabase.from('photos').update(patch).eq('id', p.id);
    if (error) setErr(error.message);
    reload();
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Photos</h1>
          <p>Real photos of your place and people make the best designs. Upload anything here, and Rachel turns it into posts, stories and reels.</p>
        </div>
      </div>

      <div className="card stack" style={{ marginBottom: 18 }}>
        <div className="row">
          <label className="row small" style={{ gap: 6 }}>
            Put new uploads in
            <select className="input" style={{ width: 'auto', minHeight: 40, padding: '4px 10px' }} value={target} onChange={(e) => setTarget(e.target.value)}>
              {PHOTO_FOLDERS.map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
          </label>
          <span className="spacer" />
          <input ref={input} type="file" multiple accept="image/*,video/*" className="sr-only" id="photo-upload" onChange={(e) => upload(e.target.files)} />
          <label htmlFor="photo-upload" className="btn primary" style={{ cursor: busy ? 'wait' : 'pointer' }}>
            <Icon name="upload" size={18} /> {busy || 'Upload photos or videos'}
          </label>
        </div>
        <div className="help">
          <Icon name="sparkle" size={18} />
          <span>
            <b>Quick tip: </b>
            {TIPS[new Date().getDate() % TIPS.length]}
          </span>
        </div>
        {err && <div className="error">{err}</div>}
      </div>

      <div className="chips" style={{ marginBottom: 16 }} role="group" aria-label="Folders">
        <button className="chip" aria-pressed={folder === 'All'} onClick={() => setFolder('All')}>
          All ({(photos || []).length})
        </button>
        <button className="chip" aria-pressed={folder === 'Brand favorites'} onClick={() => setFolder('Brand favorites')}>
          <Icon name="star" size={14} filled /> Brand favorites ({count('Brand favorites')})
        </button>
        {folders.map((f) => (
          <button key={f} className="chip" aria-pressed={folder === f} onClick={() => setFolder(f)}>
            {f} ({count(f)})
          </button>
        ))}
      </div>

      {error && <div className="error">{error}</div>}
      {!photos ? (
        <p className="muted">Loading photos…</p>
      ) : shown.length === 0 ? (
        <div className="card">
          <p>{photos.length === 0 ? 'No photos yet. Upload a few from your phone to get started.' : 'Nothing in this folder yet.'}</p>
        </div>
      ) : (
        <div className="designs">
          {shown.map((p) => (
            <div key={p.id} className="design" style={{ cursor: 'default' }}>
              <div style={{ position: 'relative' }}>
                <Thumb bucket="photos" path={p.path} alt={p.file_name || 'Photo'} shape="square" mime={p.mime} />
                <button className="fav" style={{ color: '#b45309' }} aria-pressed={p.is_favorite} aria-label={p.is_favorite ? 'Remove from brand favorites' : 'Mark as a brand favorite'} onClick={() => update(p, { is_favorite: !p.is_favorite })}>
                  <Icon name="star" size={18} filled={p.is_favorite} />
                </button>
              </div>
              <div className="design-body">
                <span className="small" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {p.file_name}
                </span>
                <select className="input" style={{ minHeight: 36, padding: '4px 8px', fontSize: 13 }} aria-label="Folder" value={p.folder} onChange={(e) => update(p, { folder: e.target.value })}>
                  {folders.map((f) => (
                    <option key={f}>{f}</option>
                  ))}
                </select>
                <div className="row" style={{ gap: 6 }}>
                  <button className="btn small" onClick={() => downloadFile('photos', p.path, p.file_name || 'photo').catch((e) => setErr(e.message))}>
                    <Icon name="download" size={16} /> Save
                  </button>
                  {isOwner && (
                    <button
                      className="btn small danger"
                      aria-label="Delete"
                      onClick={async () => {
                        if (!window.confirm('Delete this file?')) return;
                        await supabase.storage.from('photos').remove([p.path]);
                        await supabase.from('photos').delete().eq('id', p.id);
                        reload();
                      }}
                    >
                      <Icon name="trash" size={16} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

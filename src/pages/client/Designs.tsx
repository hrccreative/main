import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useClient } from '../../lib/useClient';
import { useAuth } from '../../lib/auth';
import { getDesigns, getFavorites, toggleFavorite, useLoader } from '../../lib/data';
import { FORMATS, GOALS, type Design } from '../../lib/types';
import { monthStart } from '../../lib/dates';
import { Thumb } from '../../components/Thumb';
import { GoalPill } from '../../components/Pills';
import { Icon } from '../../components/Icon';
import { DesignModal } from '../../components/DesignModal';
import { UploadDesign } from '../../components/UploadDesign';

type Show = 'all' | 'new' | 'favs';

export default function Designs() {
  const { client } = useClient();
  const { profile } = useAuth();
  const isOwner = profile?.role === 'owner';
  const { data: designs, reload, error } = useLoader(() => getDesigns(client.id), [client.id]);
  const { data: favData } = useLoader(getFavorites, []);
  const [favs, setFavs] = useState<Set<string> | null>(null);
  const favSet = favs || favData || new Set<string>();
  const [q, setQ] = useState('');
  const [type, setType] = useState<string>('All');
  const [goal, setGoal] = useState<string>('All');
  const [show, setShow] = useState<Show>('all');
  const [open, setOpen] = useState<Design | null>(null);
  const [uploading, setUploading] = useState(false);
  const thisMonth = monthStart(new Date());

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return (designs || []).filter(
      (d) =>
        (type === 'All' || d.format === type) &&
        (goal === 'All' || d.goal === goal) &&
        (show === 'all' || (show === 'new' && d.month === thisMonth) || (show === 'favs' && favSet.has(d.id))) &&
        (!t || d.title.toLowerCase().includes(t) || d.captions.some((c) => c.toLowerCase().includes(t)) || d.goal.toLowerCase().includes(t)),
    );
  }, [designs, q, type, goal, show, favSet, thisMonth]);

  async function fav(id: string) {
    const next = new Set(favSet);
    const on = !next.has(id);
    on ? next.add(id) : next.delete(id);
    setFavs(next);
    try {
      await toggleFavorite(id, on);
    } catch {
      setFavs(favSet);
    }
  }

  const chip = (label: string, on: boolean, click: () => void) => (
    <button key={label} className="chip" aria-pressed={on} onClick={click}>
      {label}
    </button>
  );

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Designs</h1>
          <p>Every design we've made for you, with captions ready to copy. Tap one to see the story version, download it, or save it as a favorite.</p>
        </div>
        {isOwner && (
          <button className="btn hrc" onClick={() => setUploading(true)}>
            <Icon name="upload" size={18} /> Upload a design
          </button>
        )}
      </div>

      <div className="row" style={{ marginBottom: 14 }}>
        <label className="search">
          <span className="sr-only">Search designs</span>
          <Icon name="search" size={18} />
          <input className="input" type="search" placeholder="Search designs and captions" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <Link className="btn" to="../photos">
          <Icon name="upload" size={18} /> Upload photos or videos
        </Link>
      </div>
      <div className="stack" style={{ gap: 8, marginBottom: 20 }}>
        <div className="row" role="group" aria-label="Show">
          <span className="chip-label">Show</span>
          <div className="chips">
            {chip('Everything', show === 'all', () => setShow('all'))}
            {chip('New this month', show === 'new', () => setShow('new'))}
            {chip('Favorites', show === 'favs', () => setShow('favs'))}
          </div>
        </div>
        <div className="row" role="group" aria-label="Type">
          <span className="chip-label">Type</span>
          <div className="chips">{['All', ...FORMATS].map((f) => chip(f === 'All' ? 'All types' : f === 'Story' ? 'Stories' : f + 's', type === f, () => setType(f)))}</div>
        </div>
        <div className="row" role="group" aria-label="Goal">
          <span className="chip-label">Goal</span>
          <div className="chips">{['All', ...GOALS].map((g) => chip(g === 'All' ? 'All goals' : g, goal === g, () => setGoal(g)))}</div>
        </div>
      </div>

      {error && <div className="error">{error}</div>}
      {!designs ? (
        <p className="muted">Loading designs…</p>
      ) : list.length === 0 ? (
        <div className="card">
          <p>{designs.length === 0 ? (isOwner ? 'No designs yet. Upload the first one.' : "Your first designs are on the way. They'll show up here.") : 'Nothing matches those filters.'}</p>
        </div>
      ) : (
        <div className="designs">
          {list.map((d) => (
            <div key={d.id} style={{ position: 'relative' }}>
              <button className="design" style={{ width: '100%' }} onClick={() => setOpen(d)}>
                <div style={{ position: 'relative' }}>
                  <Thumb path={d.image_path} alt={d.title} />
                  {(d.slides?.length || 0) > 0 && (
                    <span className="slide-badge">
                      <Icon name="designs" size={12} /> {(d.slides?.length || 0) + 1} slides
                    </span>
                  )}
                </div>
                <div className="design-body">
                  <span className="design-title">{d.title}</span>
                  <span className="row" style={{ gap: 6 }}>
                    <span className="small muted">{d.format}</span>
                    <GoalPill goal={d.goal} />
                  </span>
                </div>
              </button>
              <button className="fav" aria-label={favSet.has(d.id) ? `Remove ${d.title} from favorites` : `Add ${d.title} to favorites`} aria-pressed={favSet.has(d.id)} onClick={() => fav(d.id)}>
                <Icon name="heart" size={18} filled={favSet.has(d.id)} />
              </button>
            </div>
          ))}
        </div>
      )}

      {open && <DesignModal design={open} fav={favSet.has(open.id)} onFav={() => fav(open.id)} isOwner={isOwner} onClose={() => setOpen(null)} onChanged={reload} />}
      {uploading && <UploadDesign clientId={client.id} onClose={() => setUploading(false)} onDone={reload} />}
    </div>
  );
}

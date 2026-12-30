import { useMemo, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useClient } from '../../lib/useClient';
import { useAuth } from '../../lib/auth';
import { addShots, deleteShot, getLatestShotMonth, getPhotos, getShots, isMissingTable, setShotDone, uploadPhotoRecord, useLoader } from '../../lib/data';
import { SHOT_SECTIONS, STARTER_SHOTS, type Shot } from '../../lib/types';
import { addMonths, fromISO, monthLabel, monthStart } from '../../lib/dates';
import { Icon } from '../../components/Icon';
import { Thumb } from '../../components/Thumb';
import { ProgressBar, RotatingTip, ShotCheck, progressWords } from '../../components/ShotParts';

export function UpdateNeeded() {
  return (
    <div className="card stack">
      <h2>One quick database update first</h2>
      <p className="small">
        The shot list needs a small addition to the database. In Supabase, open <b>SQL Editor › New query</b>, paste all of <b>supabase/updates/01-shot-list-and-tasks.sql</b> from GitHub, and press <b>Run</b>. Then refresh this page.
      </p>
    </div>
  );
}

function OwnerSetup({ clientId, month, onDone }: { clientId: string; month: string; onDone: () => void }) {
  const { data: last } = useLoader(() => getLatestShotMonth(clientId, month), [clientId, month]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const go = async (fn: () => Promise<void>) => {
    setBusy(true);
    setErr('');
    try {
      await fn();
      onDone();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="card stack">
      <h2>Start this month's shot list</h2>
      <p className="small muted">Pick a starting point, then add, remove or reword shots below. Your client sees the list as soon as it has shots in it.</p>
      <div className="row">
        {last && (
          <button className="btn hrc" disabled={busy} onClick={() => go(async () => addShots(clientId, month, (await getShots(clientId, last)).map((s) => ({ section: s.section, title: s.title, how: s.how }))))}>
            Copy {monthLabel(fromISO(last))}'s list
          </button>
        )}
        <button className={last ? 'btn' : 'btn hrc'} disabled={busy} onClick={() => go(() => addShots(clientId, month, STARTER_SHOTS))}>
          Use the starter list
        </button>
      </div>
      <p className="small muted">Either way, add a few seasonal shots under “This month” to match what you're posting.</p>
      {err && <div className="error">{err}</div>}
    </div>
  );
}

function AddShot({ clientId, month, sections, onDone }: { clientId: string; month: string; sections: string[]; onDone: () => void }) {
  const [section, setSection] = useState(sections[0]);
  const [newSection, setNewSection] = useState('');
  const [title, setTitle] = useState('');
  const [how, setHow] = useState('');
  const [err, setErr] = useState('');
  async function submit(e: FormEvent) {
    e.preventDefault();
    setErr('');
    const sec = section === '__new' ? newSection.trim() : section;
    if (!sec) return setErr('Name the new section.');
    try {
      await addShots(clientId, month, [{ section: sec, title: title.trim(), how: how.trim() || null }]);
      setTitle('');
      setHow('');
      onDone();
    } catch (e2) {
      setErr((e2 as Error).message);
    }
  }
  return (
    <form className="card stack" onSubmit={submit}>
      <h2>Add a shot</h2>
      <div className="grid grid-2" style={{ gap: 12 }}>
        <label className="field">
          Section
          <select className="input" value={section} onChange={(e) => setSection(e.target.value)}>
            {sections.map((s) => (
              <option key={s}>{s}</option>
            ))}
            <option value="__new">New section…</option>
          </select>
        </label>
        {section === '__new' && (
          <label className="field">
            New section name
            <input className="input" value={newSection} onChange={(e) => setNewSection(e.target.value)} />
          </label>
        )}
      </div>
      <label className="field">
        What to shoot
        <input className="input" required maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="For example: Snowy boots by the front door" />
      </label>
      <label className="field">
        How to get it (optional)
        <input className="input" maxLength={500} value={how} onChange={(e) => setHow(e.target.value)} placeholder="A short, friendly tip" />
      </label>
      {err && <div className="error">{err}</div>}
      <div>
        <button className="btn hrc" type="submit">
          <Icon name="plus" size={16} /> Add shot
        </button>
      </div>
    </form>
  );
}

export default function ShotList() {
  const { client } = useClient();
  const { profile } = useAuth();
  const isOwner = profile?.role === 'owner';
  const [params, setParams] = useSearchParams();
  const month = params.get('month') || monthStart(new Date());
  const { data: shots, reload, error } = useLoader(() => getShots(client.id, month), [client.id, month]);
  const { data: photos, reload: reloadPhotos } = useLoader(() => getPhotos(client.id), [client.id]);
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const [local, setLocal] = useState<Record<string, boolean>>({});

  const list = useMemo(() => (shots || []).map((s) => (s.id in local ? { ...s, done: local[s.id] } : s)), [shots, local]);
  const sectionNames = useMemo(() => {
    const std = SHOT_SECTIONS.map((s) => s.name);
    const extra = Array.from(new Set(list.map((s) => s.section))).filter((s) => !std.includes(s));
    return [...std, ...extra];
  }, [list]);
  const done = list.filter((s) => s.done).length;
  const photoPath = (id: string | null) => (id ? photos?.find((p) => p.id === id) : undefined);
  const monthName = fromISO(month).toLocaleDateString('en-US', { month: 'long' });

  async function toggle(s: Shot) {
    const next = !s.done;
    setLocal((x) => ({ ...x, [s.id]: next }));
    try {
      await setShotDone(s.id, next);
    } catch (e) {
      setLocal((x) => ({ ...x, [s.id]: s.done }));
      setErr((e as Error).message);
    }
  }

  async function upload(s: Shot, files: FileList | null) {
    if (!files?.length) return;
    setBusy(s.id);
    setErr('');
    try {
      let last = '';
      for (const f of Array.from(files)) {
        if (f.size > 50 * 1024 * 1024) throw new Error(`${f.name} is over 50 MB. Try a shorter clip.`);
        last = await uploadPhotoRecord(client.id, f, 'New uploads');
      }
      await setShotDone(s.id, true, last);
      setLocal((x) => ({ ...x, [s.id]: true }));
      reload();
      reloadPhotos();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy('');
    }
  }

  const goMonth = (n: number) => setParams({ month: monthStart(addMonths(fromISO(month), n)) });

  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="page-head" style={{ marginBottom: 0 }}>
        <div>
          <h1>Shot list · {monthLabel(fromISO(month))}</h1>
          <p>Snap a few, and Rachel does the rest. Tick a shot when you've got it, or upload it right from the list.</p>
        </div>
        <div className="row">
          <button className="btn icon" aria-label="Previous month" onClick={() => goMonth(-1)}>
            <Icon name="left" />
          </button>
          <button className="btn small" onClick={() => setParams({})}>
            This month
          </button>
          <button className="btn icon" aria-label="Next month" onClick={() => goMonth(1)}>
            <Icon name="right" />
          </button>
        </div>
      </div>

      {error && isMissingTable(error) ? (
        <UpdateNeeded />
      ) : error ? (
        <div className="error">{error}</div>
      ) : !shots ? (
        <p className="muted">Loading shot list…</p>
      ) : (
        <>
          {list.length > 0 && (
            <div className="card stack" style={{ gap: 10 }}>
              <div className="row">
                <h2 style={{ flex: 1 }}>
                  {done} of {list.length} done
                </h2>
                <span className="small muted">{progressWords(done, list.length)}</span>
              </div>
              <ProgressBar done={done} total={list.length} />
            </div>
          )}

          {list.length === 0 &&
            (isOwner ? (
              <OwnerSetup clientId={client.id} month={month} onDone={reload} />
            ) : (
              <div className="card">
                <p>Rachel is putting together your {monthName} shot list. It'll show up here soon.</p>
              </div>
            ))}

          {err && <div className="error">{err}</div>}

          {sectionNames.map((name) => {
            const items = list.filter((s) => s.section === name);
            if (!items.length) return null;
            const intro = SHOT_SECTIONS.find((s) => s.name === name)?.intro;
            return (
              <section key={name} className="card">
                <div className="row" style={{ marginBottom: 4 }}>
                  <h2 style={{ flex: 1, fontSize: 20 }}>{name === 'This month' ? `This month: ${monthName}` : name}</h2>
                  <span className="pill" style={{ background: 'var(--brand-soft)', color: 'var(--brand-dark)' }}>
                    {items.filter((s) => s.done).length} of {items.length}
                  </span>
                </div>
                {intro && <p className="small muted" style={{ marginBottom: 6 }}>{intro}</p>}
                {items.map((s) => {
                  const ph = photoPath(s.photo_id);
                  return (
                    <div key={s.id} className={'shot-item' + (s.done ? ' done' : '')}>
                      <ShotCheck shot={s} onToggle={() => toggle(s)} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div className="shot-title">{s.title}</div>
                        {s.how && <div className="small muted">{s.how}</div>}
                      </div>
                      {ph && (
                        <div className="shot-photo">
                          <Thumb bucket="photos" path={ph.path} alt={`Uploaded for ${s.title}`} shape="square" mime={ph.mime} />
                        </div>
                      )}
                      <input id={'up-' + s.id} type="file" multiple accept="image/*,video/*" className="sr-only" onChange={(e) => upload(s, e.target.files)} />
                      <label htmlFor={'up-' + s.id} className="btn small" style={{ cursor: busy === s.id ? 'wait' : 'pointer' }}>
                        <Icon name="upload" size={16} /> <span className="hide-narrow">{busy === s.id ? 'Uploading…' : 'Upload'}</span>
                        <span className="sr-only"> a photo for {s.title}</span>
                      </label>
                      {isOwner && (
                        <button
                          className="btn small icon danger"
                          aria-label={`Remove ${s.title}`}
                          onClick={async () => {
                            if (!window.confirm(`Remove “${s.title}” from the list?`)) return;
                            try {
                              await deleteShot(s.id);
                              reload();
                            } catch (e) {
                              setErr((e as Error).message);
                            }
                          }}
                        >
                          <Icon name="trash" size={16} />
                        </button>
                      )}
                    </div>
                  );
                })}
              </section>
            );
          })}

          {isOwner && list.length > 0 && <AddShot clientId={client.id} month={month} sections={sectionNames} onDone={reload} />}

          <section className="card stack">
            <h2>Phone photo tips</h2>
            <RotatingTip />
          </section>
        </>
      )}
    </div>
  );
}

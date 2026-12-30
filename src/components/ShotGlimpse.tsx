import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getShots, isMissingTable, setShotDone, useLoader } from '../lib/data';
import { monthStart } from '../lib/dates';
import { Icon } from './Icon';
import { ProgressBar, RotatingTip, ShotCheck, progressWords } from './ShotParts';

export function ShotGlimpse({ clientId, isOwner }: { clientId: string; isOwner: boolean }) {
  const month = monthStart(new Date());
  const { data: shots, error } = useLoader(() => getShots(clientId, month), [clientId, month]);
  const [local, setLocal] = useState<Record<string, boolean>>({});
  if (error && isMissingTable(error)) return null;
  const list = (shots || []).map((s) => (s.id in local ? { ...s, done: local[s.id] } : s));
  const done = list.filter((s) => s.done).length;
  const next = list.filter((s) => !s.done).slice(0, 4);
  const monthName = new Date().toLocaleDateString('en-US', { month: 'long' });

  return (
    <section className="card stack">
      <div className="row">
        <h2 style={{ flex: 1 }}>Snap a few, I'll do the rest</h2>
        <Link to="shots" className="small">
          Full shot list
        </Link>
      </div>
      {!shots ? (
        <p className="small muted">Loading…</p>
      ) : list.length === 0 ? (
        <p className="small muted">{isOwner ? `No ${monthName} shot list yet. Open the shot list to start one.` : `Your ${monthName} shot list is on its way.`}</p>
      ) : (
        <>
          <div className="row small">
            <b>
              {done} of {list.length} shots
            </b>
            <span className="muted">{progressWords(done, list.length)}</span>
          </div>
          <ProgressBar done={done} total={list.length} />
          {next.map((s) => (
            <div key={s.id} className="shot-item" style={{ padding: '8px 0' }}>
              <ShotCheck
                shot={s}
                onToggle={async () => {
                  setLocal((x) => ({ ...x, [s.id]: true }));
                  try {
                    await setShotDone(s.id, true);
                  } catch {
                    setLocal((x) => ({ ...x, [s.id]: false }));
                  }
                }}
              />
              <div style={{ flex: 1 }}>
                <div className="shot-title">{s.title}</div>
                {s.how && <div className="small muted">{s.how}</div>}
              </div>
            </div>
          ))}
          {done === list.length && (
            <p className="small">
              <Icon name="sparkle" size={14} filled /> Every shot is in. Thank you!
            </p>
          )}
        </>
      )}
      <RotatingTip />
    </section>
  );
}

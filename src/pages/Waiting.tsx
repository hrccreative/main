import { useAuth } from '../lib/auth';

export default function Waiting() {
  const { profile, signOut, refreshProfile } = useAuth();
  return (
    <div className="login">
      <div className="card stack">
        <div className="eyebrow">HRC Creative portal</div>
        <h1 style={{ fontSize: 28 }}>You're logged in</h1>
        <p>
          Your login (<b>{profile?.email}</b>) isn't connected to a business yet. Rachel at HRC Creative will add you, and then your portal will appear here.
        </p>
        <div className="row">
          <button className="btn primary" onClick={() => refreshProfile()}>
            Check again
          </button>
          <button className="btn" onClick={() => signOut()}>
            Log out
          </button>
        </div>
      </div>
    </div>
  );
}

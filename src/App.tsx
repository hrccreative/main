import { useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './lib/auth';
import { isConfigured } from './lib/supabase';
import Login from './pages/Login';
import SetupNeeded from './pages/SetupNeeded';
import Waiting from './pages/Waiting';
import AccountProblem from './pages/AccountProblem';
import OwnerLayout from './pages/owner/OwnerLayout';
import OwnerHome from './pages/owner/OwnerHome';
import NewClient from './pages/owner/NewClient';
import Tasks from './pages/owner/Tasks';
import ClientLayout from './pages/client/ClientLayout';
import Home from './pages/client/Home';
import Designs from './pages/client/Designs';
import Calendar from './pages/client/Calendar';
import Photos from './pages/client/Photos';
import ShotList from './pages/client/ShotList';
import Brand from './pages/client/Brand';
import { PasswordModal } from './components/AccountButton';

function Loading() {
  const { session, signOut, refreshProfile } = useAuth();
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setSlow(true), 10000);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="login">
      <div className="stack" style={{ alignItems: 'center', textAlign: 'center', maxWidth: 420 }}>
        <p className="muted">Loading…</p>
        {slow && (
          <>
            <p className="small">This is taking longer than it should. Check your internet connection, then try again.</p>
            <div className="row" style={{ justifyContent: 'center' }}>
              <button className="btn" onClick={() => (session ? refreshProfile() : window.location.reload())}>
                Try again
              </button>
              {session && (
                <button className="btn" onClick={() => signOut()}>
                  Log out
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function App() {
  const { loading, problem, session, profile, recovering, setRecovering } = useAuth();
  if (!isConfigured) return <SetupNeeded />;
  if (loading) return <Loading />;
  if (!session) {
    return (
      <Routes>
        <Route path="*" element={<Login />} />
      </Routes>
    );
  }
  if (problem) return <AccountProblem />;
  if (!profile) return <Loading />;
  if (profile.role === 'pending') return <Waiting />;

  const home = profile.role === 'owner' ? '/owner' : `/c/${profile.client_id}`;
  return (
    <>
    {recovering && <PasswordModal onClose={() => setRecovering(false)} />}
    <Routes>
      {profile.role === 'owner' && (
        <Route path="/owner" element={<OwnerLayout />}>
          <Route index element={<OwnerHome />} />
          <Route path="new" element={<NewClient />} />
          <Route path="tasks" element={<Tasks />} />
        </Route>
      )}
      <Route path="/c/:clientId" element={<ClientLayout />}>
        <Route index element={<Home />} />
        <Route path="designs" element={<Designs />} />
        <Route path="calendar" element={<Calendar />} />
        <Route path="shots" element={<ShotList />} />
        <Route path="photos" element={<Photos />} />
        <Route path="brand" element={<Brand />} />
      </Route>
      <Route path="*" element={<Navigate to={home} replace />} />
    </Routes>
    </>
  );
}

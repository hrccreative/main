import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './lib/auth';
import { isConfigured } from './lib/supabase';
import Login from './pages/Login';
import SetupNeeded from './pages/SetupNeeded';
import Waiting from './pages/Waiting';
import OwnerLayout from './pages/owner/OwnerLayout';
import OwnerHome from './pages/owner/OwnerHome';
import NewClient from './pages/owner/NewClient';
import ClientLayout from './pages/client/ClientLayout';
import Home from './pages/client/Home';
import Designs from './pages/client/Designs';
import Calendar from './pages/client/Calendar';
import Photos from './pages/client/Photos';
import Brand from './pages/client/Brand';
import { PasswordModal } from './components/AccountButton';

function Loading() {
  return (
    <div className="login">
      <p className="muted">Loading…</p>
    </div>
  );
}

export default function App() {
  const { loading, session, profile, recovering, setRecovering } = useAuth();
  if (!isConfigured) return <SetupNeeded />;
  if (loading) return <Loading />;
  if (!session) {
    return (
      <Routes>
        <Route path="*" element={<Login />} />
      </Routes>
    );
  }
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
        </Route>
      )}
      <Route path="/c/:clientId" element={<ClientLayout />}>
        <Route index element={<Home />} />
        <Route path="designs" element={<Designs />} />
        <Route path="calendar" element={<Calendar />} />
        <Route path="photos" element={<Photos />} />
        <Route path="brand" element={<Brand />} />
      </Route>
      <Route path="*" element={<Navigate to={home} replace />} />
    </Routes>
    </>
  );
}

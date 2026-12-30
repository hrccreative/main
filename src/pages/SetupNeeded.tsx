export default function SetupNeeded() {
  return (
    <div className="login">
      <div className="card stack">
        <div className="eyebrow">HRC Creative portal</div>
        <h1 style={{ fontSize: 28 }}>Almost there</h1>
        <p>The app is online, but it isn't connected to its database yet.</p>
        <p className="muted small">
          In Netlify, open your site, then Site configuration › Environment variables, and add <b>VITE_SUPABASE_URL</b> and <b>VITE_SUPABASE_ANON_KEY</b> from Supabase. Then go to Deploys and choose Trigger deploy › Deploy site. The full steps are in SETUP.md in your GitHub repository.
        </p>
      </div>
    </div>
  );
}

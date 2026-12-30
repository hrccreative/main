import { useState } from 'react';
import { useAuth } from '../lib/auth';

export default function AccountProblem() {
  const { problem, session, refreshProfile, signOut } = useAuth();
  const [busy, setBusy] = useState(false);
  if (!problem) return null;
  const email = session?.user.email;

  return (
    <div className="login">
      <div className="card stack" style={{ width: 'min(560px, 100%)' }}>
        <div className="eyebrow">HRC Creative portal</div>
        <h1 style={{ fontSize: 26 }}>You're logged in, but your portal can't open yet</h1>

        {problem.kind === 'no-tables' && (
          <>
            <p>The database is missing its tables, which usually means the setup script didn't finish.</p>
            <ol className="small" style={{ paddingLeft: 20, margin: 0 }}>
              <li>In Supabase, open <b>SQL Editor</b> and start a <b>New query</b>.</li>
              <li>Paste all of <b>supabase/schema.sql</b> from GitHub, put your email in place of YOUR-EMAIL-HERE, and press <b>Run</b>.</li>
              <li>If it shows a red error, copy the error text and send it to Claude.</li>
              <li>Come back here and press <b>Try again</b>.</li>
            </ol>
          </>
        )}

        {problem.kind === 'no-profile' && (
          <>
            <p>
              Your login ({email}) exists, but the portal doesn't have an account record for it. This happens when the login was created before the setup script ran.
            </p>
            <ol className="small" style={{ paddingLeft: 20, margin: 0 }}>
              <li>In Supabase, open <b>SQL Editor</b> and start a <b>New query</b>.</li>
              <li>Paste all of <b>supabase/fix-database-access.sql</b> from GitHub, put your email in place of YOUR-EMAIL-HERE (twice), and press <b>Run</b>.</li>
              <li>Come back here and press <b>Try again</b>.</li>
            </ol>
          </>
        )}

        {problem.kind === 'permissions' && (
          <>
            <p>Your login and settings are fine. The database just hasn't given the app permission to read its tables yet. New Supabase projects start with this locked.</p>
            <ol className="small" style={{ paddingLeft: 20, margin: 0 }}>
              <li>In Supabase, open <b>SQL Editor</b> and start a <b>New query</b>.</li>
              <li>Paste all of <b>supabase/fix-database-access.sql</b> from GitHub, put your email in place of YOUR-EMAIL-HERE (twice), and press <b>Run</b>.</li>
              <li>Come back here and press <b>Try again</b>.</li>
            </ol>
          </>
        )}

        {problem.kind === 'error' && (
          <>
            <p>The portal couldn't get an answer from its database.</p>
            <ol className="small" style={{ paddingLeft: 20, margin: 0 }}>
              <li>In Supabase, check the project isn't <b>paused</b>. If it is, press <b>Restore</b>.</li>
              <li>In Netlify, under <b>Project configuration › Environment variables</b>, check that <b>VITE_SUPABASE_URL</b> is your Project URL and <b>VITE_SUPABASE_ANON_KEY</b> is the publishable (or anon) key, not the secret key. After changing them, go to <b>Deploys › Trigger deploy</b>.</li>
              <li>Press <b>Try again</b>.</li>
            </ol>
          </>
        )}

        <details className="small muted">
          <summary>Details for Claude</summary>
          <code style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{problem.kind}: {problem.detail}</code>
        </details>

        <div className="row">
          <button
            className="btn hrc"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              await refreshProfile();
              setBusy(false);
            }}
          >
            {busy ? 'Checking…' : 'Try again'}
          </button>
          <button className="btn" onClick={() => signOut()}>
            Log out
          </button>
        </div>
      </div>
    </div>
  );
}

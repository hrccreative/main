import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase, isConfigured } from './supabase';
import type { Profile } from './types';

export type ProfileProblem = { kind: 'no-tables' | 'no-profile' | 'permissions' | 'error'; detail: string } | null;

interface AuthState {
  loading: boolean;
  problem: ProfileProblem;
  session: Session | null;
  profile: Profile | null;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
  recovering: boolean;
  setRecovering: (v: boolean) => void;
}

const Ctx = createContext<AuthState>({
  loading: true,
  problem: null,
  session: null,
  profile: null,
  refreshProfile: async () => {},
  signOut: async () => {},
  recovering: false,
  setRecovering: () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(isConfigured);
  const [recovering, setRecovering] = useState(false);

  const [problem, setProblem] = useState<ProfileProblem>(null);
  const latest = useRef(0);

  async function loadProfile(s: Session | null) {
    const run = ++latest.current;
    const current = () => run === latest.current;
    if (!s) {
      setProfile(null);
      setProblem(null);
      return;
    }
    try {
      let { data, error } = await supabase.from('profiles').select('*').eq('id', s.user.id).maybeSingle();
      if (error) throw error;
      if (!data) {
        // The login exists but its profile row doesn't (for example, the login was made
        // before schema.sql ran). Ask the database to create it.
        const fix = await supabase.rpc('ensure_profile');
        if (!fix.error) {
          ({ data, error } = await supabase.from('profiles').select('*').eq('id', s.user.id).maybeSingle());
          if (error) throw error;
        }
      }
      if (!current()) return;
      if (data) {
        setProfile(data as Profile);
        setProblem(null);
      } else {
        setProfile(null);
        setProblem({ kind: 'no-profile', detail: 'No profile row for ' + (s.user.email || 'this login') });
      }
    } catch (e) {
      if (!current()) return;
      const err = e as { message?: string; code?: string };
      const msg = err.message || String(e);
      const noTables = err.code === '42P01' || err.code === 'PGRST205' || /could not find the table|does not exist/i.test(msg);
      setProfile(null);
      const denied = err.code === '42501' || /permission denied/i.test(msg);
      setProblem({ kind: noTables ? 'no-tables' : denied ? 'permissions' : 'error', detail: msg });
    }
  }

  useEffect(() => {
    if (!isConfigured) return;
    // Never sit on "Loading" forever: give up after 15 seconds with a clear message.
    const giveUp = setTimeout(() => {
      setLoading((l) => {
        if (l) setProblem({ kind: 'error', detail: 'Supabase took more than 15 seconds to answer.' });
        return false;
      });
    }, 15000);
    supabase.auth
      .getSession()
      .then(async ({ data }) => {
        setSession(data.session);
        await loadProfile(data.session);
      })
      .catch((e) => setProblem({ kind: 'error', detail: (e as Error).message }))
      .finally(() => {
        clearTimeout(giveUp);
        setLoading(false);
      });
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (event === 'PASSWORD_RECOVERY') setRecovering(true);
      // Only reload the profile when the person changes, not on every token refresh.
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'USER_UPDATED') {
        // Defer so we don't call Supabase inside its own callback.
        setTimeout(() => loadProfile(s), 0);
      }
    });
    return () => {
      clearTimeout(giveUp);
      sub.subscription.unsubscribe();
    };
  }, []);

  return (
    <Ctx.Provider
      value={{
        loading,
        problem,
        session,
        profile,
        recovering,
        setRecovering,
        refreshProfile: () => loadProfile(session),
        signOut: async () => {
          await supabase.auth.signOut();
          setProfile(null);
          setProblem(null);
        },
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useAuth() {
  return useContext(Ctx);
}

export function displayName(p: Profile | null, clientName?: string): string {
  if (!p) return '';
  if (p.full_name) return p.full_name;
  if (p.role === 'owner') return 'HRC Creative';
  return clientName || p.email.split('@')[0];
}

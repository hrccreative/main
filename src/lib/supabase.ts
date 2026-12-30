import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isConfigured = Boolean(url && key);

// When the keys aren't set yet, we still create a client so the app can show
// a friendly "finish setup" screen instead of crashing.
export const supabase = createClient(url || 'https://example.supabase.co', key || 'missing-key');

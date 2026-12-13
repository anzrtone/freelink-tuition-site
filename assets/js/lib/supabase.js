// Live-mode Supabase client (team login, tutor registration, admin). supabase-js is imported lazily so
// mock mode never touches the network. Since ADR-0016 the site no longer reads tuition posts.
import { SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_JS_URL } from '../config.js';
import { isMock } from '../mode.js';

let clientPromise;
export function getClient() {
  if (isMock) throw new Error('Supabase must not be used in mock mode');
  if (!clientPromise) {
    clientPromise = import(SUPABASE_JS_URL).then((m) => m.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }));
  }
  return clientPromise;
}

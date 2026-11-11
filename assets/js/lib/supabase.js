// Live-mode Supabase access. Same project, view, table and payloads as the old index.html.
// supabase-js is imported lazily so mock mode never touches the network.
import { SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_JS_URL, POSTS_VIEW, INTERESTS_TABLE, POSTS_LIMIT } from '../config.js';
import { isMock } from '../mode.js';

let clientPromise;
function getClient() {
  if (isMock) throw new Error('Supabase must not be used in mock mode');
  if (!clientPromise) {
    clientPromise = import(SUPABASE_JS_URL).then((m) => m.createClient(SUPABASE_URL, SUPABASE_ANON_KEY));
  }
  return clientPromise;
}

/** select * from posts_public limit 100 */
export async function fetchPosts() {
  const sb = await getClient();
  const { data, error } = await sb.from(POSTS_VIEW).select('*').limit(POSTS_LIMIT);
  if (error) throw error;
  return data || [];
}

/** insert into post_interests { post_id, tutor_name, tutor_phone } */
export async function insertInterest({ post_id, tutor_name, tutor_phone }) {
  const sb = await getClient();
  const { error } = await sb.from(INTERESTS_TABLE).insert({ post_id, tutor_name, tutor_phone });
  if (error) throw error;
}

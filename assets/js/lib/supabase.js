// Live-mode Supabase access. Same project, view, table and payloads as the old index.html.
// supabase-js is imported lazily so mock mode never touches the network.
import { SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_JS_URL, POSTS_VIEW, INTERESTS_TABLE, POSTS_PAGE_SIZE } from '../config.js';
import { isMock } from '../mode.js';

let clientPromise;
export function getClient() {
  if (isMock) throw new Error('Supabase must not be used in mock mode');
  if (!clientPromise) {
    clientPromise = import(SUPABASE_JS_URL).then((m) => m.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }));
  }
  return clientPromise;
}

/**
 * One page of posts, newest first:
 * select * from posts_public order by created_at desc range(offset, offset+limit-1)
 * Ordering on the server matters: without it, a limit could leave the newest posts out.
 */
export async function fetchPosts({ offset = 0, limit = POSTS_PAGE_SIZE } = {}) {
  const sb = await getClient();
  const { data, error } = await sb.from(POSTS_VIEW).select('*')
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);
  if (error) throw error;
  return data || [];
}

/**
 * One post by its Tuition ID (FLT-052) (if the view has a code column) or by id. Returns null when not found.
 * Used by single-post links (/posts/?id=FLT-150) when the post is not on the first page.
 */
export async function fetchPost(key) {
  const sb = await getClient();
  const isCode = /^FLT-\d+$/i.test(key);
  const { data, error } = await sb.from(POSTS_VIEW).select('*')
    .eq(isCode ? 'code' : 'id', isCode ? key.toUpperCase() : key).limit(1);
  if (error) {
    // The live view may not have a code column yet (planned SQL 0003). Treat as "not found".
    console.warn('single post fetch failed', error);
    return null;
  }
  return (data && data[0]) || null;
}

/** insert into post_interests { post_id, tutor_name, tutor_phone } */
export async function insertInterest({ post_id, tutor_name, tutor_phone, tutor_profile_id }) {
  const sb = await getClient();
  const row = { post_id, tutor_name, tutor_phone };
  if (tutor_profile_id) row.tutor_profile_id = tutor_profile_id; // only once accounts are live (migration 000300)
  const { error } = await sb.from(INTERESTS_TABLE).insert(row);
  if (error) throw error;
}

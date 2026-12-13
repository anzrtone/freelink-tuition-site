-- =============================================================================
-- 03-view-write-check.sql  ·  READ-ONLY  ·  run in Supabase → SQL Editor (role: postgres)
-- Question: can a website visitor (anon key) change or delete board posts THROUGH the
-- posts_public view? The 2026-12-08 snapshot shows anon has INSERT/UPDATE/DELETE grants
-- on the view, the view has no security_invoker option, and a one-table view is
-- automatically writable in Postgres. If its owner skips RLS, writes go straight to posts.
-- Also checks who may upload to the public post-images bucket.
-- Run all of it at once; it returns one row of JSON.
-- =============================================================================
select jsonb_pretty(jsonb_build_object(
  'view_owner', (select pg_get_userbyid(c.relowner) from pg_class c where c.oid = 'public.posts_public'::regclass),
  'view_owner_skips_rls', (select r.rolbypassrls or r.rolsuper from pg_class c join pg_roles r on r.oid = c.relowner
                           where c.oid = 'public.posts_public'::regclass),
  'posts_owner', (select pg_get_userbyid(c.relowner) from pg_class c where c.oid = 'public.posts'::regclass),
  -- 'YES' here plus the anon grants = visitors can write through the view
  'view_is_updatable', (select is_updatable from information_schema.views where table_schema = 'public' and table_name = 'posts_public'),
  'view_is_insertable', (select is_insertable_into from information_schema.views where table_schema = 'public' and table_name = 'posts_public'),
  -- bit mask: 4 = insert, 8 = update, 16 = delete (28 = all three)
  'view_write_mask', pg_relation_is_updatable('public.posts_public'::regclass, false),
  'anon_can_update_view', has_table_privilege('anon', 'public.posts_public', 'UPDATE'),
  'anon_can_delete_view', has_table_privilege('anon', 'public.posts_public', 'DELETE'),
  'anon_can_insert_view', has_table_privilege('anon', 'public.posts_public', 'INSERT'),
  'storage_policies', (select jsonb_agg(jsonb_build_object('name', policyname, 'cmd', cmd, 'roles', roles,
                         'using', qual, 'check', with_check))
                       from pg_policies where schemaname = 'storage' and tablename = 'objects')
));

-- =============================================================================
-- 01-snapshot.sql  ·  READ-ONLY  ·  run in Supabase → SQL Editor (role: postgres)
-- Records how the live database is set up today: tables, views, security rules (RLS),
-- grants, functions, triggers, constraints. It reads settings only, no rows of people's
-- data (just row counts and the last number of each sequence).
-- Result: one cell of JSON. Save it as schema-YYYY-MM-DD.json next to this file.
-- =============================================================================
select jsonb_pretty(jsonb_build_object(
  'taken_at', now(),
  'server', version(),
  'extensions', (select jsonb_agg(extname || ' ' || extversion order by extname) from pg_extension),

  'columns', (select jsonb_agg(jsonb_build_object(
                 't', table_name, 'c', column_name, 'type', data_type,
                 'null', is_nullable, 'default', column_default)
               order by table_name, ordinal_position)
              from information_schema.columns where table_schema = 'public'),

  'views', (select jsonb_object_agg(c.relname, jsonb_build_object(
               'definition', pg_get_viewdef(c.oid, true), 'options', c.reloptions))
            from pg_class c join pg_namespace n on n.oid = c.relnamespace
            where n.nspname = 'public' and c.relkind in ('v', 'm')),

  'rls', (select jsonb_object_agg(c.relname, jsonb_build_object(
             'enabled', c.relrowsecurity, 'forced', c.relforcerowsecurity))
          from pg_class c join pg_namespace n on n.oid = c.relnamespace
          where n.nspname = 'public' and c.relkind in ('r', 'p')),

  'policies', (select jsonb_agg(jsonb_build_object(
                  't', tablename, 'name', policyname, 'cmd', cmd, 'permissive', permissive,
                  'roles', roles, 'using', qual, 'check', with_check) order by tablename, policyname)
               from pg_policies where schemaname = 'public'),

  'table_grants', (select jsonb_agg(jsonb_build_object('who', grantee, 't', table_name, 'what', privilege_type)
                     order by table_name, grantee, privilege_type)
                   from information_schema.role_table_grants
                   where table_schema = 'public' and grantee in ('anon', 'authenticated', 'PUBLIC')),

  'functions', (select jsonb_agg(jsonb_build_object(
                   'name', p.proname, 'args', pg_get_function_identity_arguments(p.oid),
                   'security_definer', p.prosecdef,
                   'anon_can_run', has_function_privilege('anon', p.oid, 'execute'),
                   'authenticated_can_run', has_function_privilege('authenticated', p.oid, 'execute'),
                   'source', p.prosrc) order by p.proname)
                from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                where n.nspname = 'public'),

  'triggers', (select jsonb_agg(jsonb_build_object(
                  't', c.relname, 'name', t.tgname, 'def', pg_get_triggerdef(t.oid)) order by c.relname, t.tgname)
               from pg_trigger t join pg_class c on c.oid = t.tgrelid
               join pg_namespace n on n.oid = c.relnamespace
               where n.nspname = 'public' and not t.tgisinternal),

  'auth_triggers', (select jsonb_agg(jsonb_build_object('name', t.tgname, 'def', pg_get_triggerdef(t.oid)))
                    from pg_trigger t where t.tgrelid = 'auth.users'::regclass and not t.tgisinternal),

  'constraints', (select jsonb_agg(jsonb_build_object(
                     't', c.conrelid::regclass::text, 'name', c.conname, 'def', pg_get_constraintdef(c.oid))
                   order by 1)
                  from pg_constraint c join pg_namespace n on n.oid = c.connamespace
                  where n.nspname = 'public'),

  'indexes', (select jsonb_agg(jsonb_build_object('t', tablename, 'def', indexdef) order by tablename, indexname)
              from pg_indexes where schemaname = 'public'),

  'sequences', (select jsonb_agg(jsonb_build_object('name', sequencename, 'last_value', last_value))
                from pg_sequences where schemaname = 'public'),

  'row_counts', (select jsonb_object_agg(relname, n_live_tup) from pg_stat_user_tables where schemaname = 'public'),

  'storage_buckets', (select jsonb_agg(jsonb_build_object('name', name, 'public', public)) from storage.buckets)
));

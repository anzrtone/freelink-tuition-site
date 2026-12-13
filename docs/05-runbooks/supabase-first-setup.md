Status: Draft (not rehearsed) · 2026-12-02 · Specs: cloudflare-and-security (Parts A, D), SCHEMA-PLAN

# Runbook: first day with Supabase access

**Precondition:** the owner has added the developer to the Supabase organisation (OQ S-1). **Rule:** read-only until step 6. Never insert test rows into the live project (ENVIRONMENT.md rule 2).

## 1. Account safety
1. [ ] Developer and owner both have 2FA on their Supabase accounts.
2. [ ] Record project ref (`aqxxhskxspopyoqudniw`?), region (OQ S-3), plan (OQ S-4) in `docs/04-database/live-snapshot/PROJECT.md`.
   **Verify:** file written. **Rollback:** n/a.

## 2. Backup before anything
1. [ ] Dashboard → Database → Backups: note the latest automatic backup (Free plan: check what is offered; it may be none).
2. [ ] Local dump (no secrets in the repo): `npx supabase db dump --db-url "<connection string from dashboard>" -f backup-YYYYMMDD.sql` stored **outside the repo** (owner's drive). Schema-only copy for the repo: `--schema-only` → `docs/04-database/live-snapshot/schema-YYYYMMDD.sql` (check it contains no data and no passwords before committing).
   **Verify:** both files exist; schema file reviewed. **Rollback:** n/a.

## 3. Record the live schema (answers OQ S-2)
Run in the SQL editor, paste results into `docs/04-database/live-snapshot/`:
```sql
select table_name, column_name, data_type, is_nullable
  from information_schema.columns where table_schema = 'public' order by 1, ordinal_position;
select pg_get_viewdef('public.posts_public', true);
select tablename, rowsecurity from pg_tables where schemaname = 'public';
select tablename, policyname, cmd, roles, qual, with_check from pg_policies where schemaname = 'public';
select grantee, table_name, privilege_type from information_schema.role_table_grants
  where table_schema = 'public' and grantee in ('anon','authenticated');
```
**Verify:** files committed (schema only, no row data).

## 4. Security check of today's exposure (Part A #2, #3)
1. [ ] From the results above: does `anon` have `SELECT` on `post_interests`, or a permissive select policy? If **yes** → this is a live leak of tutor phones. Tell the owner immediately; with owner approval apply only **0003 step A** (after step 2 backup).
2. [ ] Does `posts_public` include any guardian name/phone/address column? If yes → same escalation; fix the view.
3. [ ] Is RLS enabled on every public table? List any without.
   **Verify:** findings written to `docs/04-database/live-snapshot/SECURITY-CHECK-YYYYMMDD.md`, owner informed.

## 5. Local copy for testing
1. [ ] `npx supabase init` in a scratch folder (not the site root), `npx supabase start` (Docker needed).
2. [ ] Apply `schema-YYYYMMDD.sql`, then planned migrations in order.
3. [ ] Run `tests/rls` against local.
   **Verify:** all RLS tests pass locally.

## 6. Apply migrations to live (one per session)
For each migration, in a quiet hour:
1. [ ] Fresh backup (step 2).
2. [ ] Paste into the SQL editor **inside a transaction** (`begin; … commit;`), run.
3. [ ] Run the migration's checks (from its acceptance criteria) read-only.
4. [ ] Change the file header from `NOT APPLIED` to `APPLIED YYYY-MM-DD by NAME` and move a copy to `docs/04-database/applied/`.
   **Rollback:** run the rollback block from the file header; if that fails, restore from the backup.

## 7. Auth settings (Phase 3)

> **Superseded 2026-12-08** by [accounts-go-live.md](accounts-go-live.md) (6-digit code templates, custom SMTP, first-admin SQL). Kept for history.
1. [ ] Auth → Providers → Email: enable, **OTP** (not only links), length 6, expiry 600 s.
2. [ ] Auth → URL configuration: Site URL `https://freelinktuition.com`; redirect URLs: `https://freelinktuition.com/**`, `https://freelink.pages.dev/**`, `http://localhost:8000/**`.
3. [ ] Auth → SMTP: custom SMTP before public launch (built-in email has low limits).
4. [ ] Grant the first admin in the SQL editor (see 0001 footer).
   **Verify:** login works on pages.dev with the owner's email; `select public.is_admin()` as owner returns true.

## 8. Keep the free project awake / monitoring
1. [ ] Decide Free vs Pro (OQ S-4). If Free: a weekly owner check of the board, plus the board's error state.
2. [ ] Dashboard → Reports: note baseline DB size, egress.

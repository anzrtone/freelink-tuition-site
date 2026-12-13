Status: Problems 1, 2, 4 fixed on live; migrations 0050–0500 applied; first admin granted · 2026-12-08 · From 01-snapshot.sql (run by the owner), 02-anon-check.sql, and a public read of posts_public

# Live Supabase security check (2026-12-08)

Project `aqxxhskxspopyoqudniw`, PostgreSQL 17.6. Runbook: [supabase-first-setup](../../05-runbooks/supabase-first-setup.md) steps 3–4. Nothing was changed on live.

## What is there

| Table / view | Rows | RLS | Policies |
|---|---|---|---|
| `posts` | 2 (board shows 2 available) | on | **none** (nobody reads or writes it through the API; the view below reads it) |
| `post_interests` | ~18 | on | anon **insert**, check `true` (no other rules) |
| `registrations` | ~0 | on | authenticated insert and select own row (`jwt email = user_email`) |
| `posts_public` (view) | | n/a | runs as its owner (no `security_invoker`); columns: id, created_at, status, subject, curriculum, grade, institution_name, budget, start_date, notes, interest_count |

- Trigger `on_post_interest_insert` → `increment_post_interest()` (security definer) adds 1 to `posts.interest_count`.
- Storage bucket `post-images` is public (read). It has no upload policies, so only the dashboard / service key can add files.
- No trigger on `auth.users`, no sequences, no `code`/`area`/`fee_tk` columns yet (our migrations add them).
- Extensions: pg_stat_statements, pgcrypto, plpgsql, supabase_vault, uuid-ossp.

## Answers to the runbook's questions

1. **Can visitors read tutors' phones (`post_interests`)?** No. RLS is on and there is no select policy, so a visitor gets 0 rows. (OQ S-2 answered.)
2. **Does the board view show guardian name, phone or address?** No. The view leaves `guardian_*` out.
3. **RLS on every table?** Yes, all three.

## Problems found

| # | Problem | Risk | Status |
|---|---|---|---|
| 1 | Visitors (anon) have INSERT, UPDATE and DELETE grants on the `posts_public` view. A one-table view is writable in Postgres, and this one runs as its owner, so writes may go straight to `posts` without RLS: anyone with the public key could edit, close, delete or add board posts | **Critical, confirmed** (03: owner `postgres` skips RLS, view writable for insert/update/delete, anon has all three grants). Reproduced on a PGlite copy: visitor edit, add and delete all went through | Fix: migration `20261203000050_hotfix_close_view_writes.sql` (blocks all three in the same test). 0300 also revokes them after recreating the view, because Supabase's default privileges would grant them again. **Applied on live 2026-12-08** by the owner. Checked with the public key: the board still reads (2 posts), an update and a delete through the view get `permission denied` |
| 2 | `post_interests` insert check is `true`: no length or phone check, any `post_id` (even closed posts), no limit. Each insert also bumps `interest_count` | Spam, fake counts | **Fixed on live 2026-12-08** (0300: checked insert + spam brake) |
| 3 | anon and authenticated have every table privilege (incl. TRUNCATE, UPDATE, DELETE) on all tables. RLS blocks the API today, but it is one wrong policy away from open | Defence in depth | Partly done: hotfix 0050 removed TRUNCATE/UPDATE/DELETE on the three live tables. New tables (0100–0200) still have Supabase's default grants, limited by RLS |
| 4 | `posts_public` has no status filter (fine today: no pending posts exist) | **Fixed on live 2026-12-08** (0300 view hides pending and deleted posts) |

## Facts that change our migrations

- `posts` has **no policies** and the Apps Script does not need anon access to `posts` or `registrations` (no anon insert policy exists): the commented-out anon insert policies in 0300 stay commented out.
- `registrations` already has two policies (`Users can insert their own registration`, `Users can view their own registration`). 0300 must decide whether to keep or replace them.
- `interest_count` is kept by a trigger. 0300's view counts interests live; the trigger can stay.
- No FL sequence exists; the 2 live posts have no codes. FL codes were never used on Instagram (owner, 2026-12-08), so `post_code_seq` starts at 1.

## Migrations re-tested against the real live schema (2026-12-08)

The test baseline (`20261203000000_baseline_live_schema.sql`) is now an exact copy of live before the hotfix: real view, RLS on, the three live policies, the interest_count trigger, Supabase's default grants. `npm run test:db`: **132 passed**, rollback of every file returns to exactly this state (columns, policies, triggers, RLS and grants compared).

What the real schema caught:

- **0300 would have done nothing for interests.** Live's `"Anyone can express interest"` (check `true`) stayed in place, and permissive policies are OR'ed, so junk phones, closed posts and fake profile claims all still went in. 0300 now drops it.
- 0300 recreating the view would have given visitors write access again (Supabase default privileges). It now revokes them.
- 0300's rollback is concrete now (the real view and policy), not "re-create what you saved".

Security fixes added (all tested):

| Fix | Where |
|---|---|
| Admins can no longer write tables directly: posts, profiles, roles, interests, tutor details are read-only for admins; every change goes through an audited RPC | 0100, 0300 |
| Tutor ID check has its own audited RPC, `admin_set_tutor_checked` | 0500 |
| Suspended users cannot edit their profile, tutor details or roles, or close posts | 0100, 0400 |
| Onboarding cannot change a saved age (a 13–17 account could re-onboard as an 18+ guardian) | 0400 |
| Last-admin rule counts only active admins | 0500 |
| "I'm interested" spam brake: one per phone per post (any spelling of the number), 15 per phone per day, 200 per post | 0300 |
| The board's form explains those refusals in words (English and Bangla) | `assets/js/pages/posts.js` |

Not done here: admin second factor (TOTP, needs an enrol screen), a CSP header and self-hosted supabase-js (need the host and a download), account deletion and email change (need an Edge Function).

## Order to apply on live

Each step in the SQL editor, wrapped in `begin; … commit;`, at a quiet hour. Before step 1, export the three tables as CSV from the Table Editor (2 posts, ~18 interests, 0 registrations) and keep them outside the repo.

| Step | Files | Changes for visitors? |
|---|---|---|
| ✅ 0 | 0050 hotfix | Applied 2026-12-08 |
| ✅ 1 | 0100 + 0200 | Applied 2026-12-08: tables, trigger, RLS made; 4 existing logins got profiles |
| ✅ 2 | 0300 | Applied 2026-12-08: interest checks and spam brake live, board view has the new columns; 31 interests and 2 posts kept (the snapshot's ~18 was a stale estimate) |
| ✅ 3 | 0400 + 0500 | Applied 2026-12-08: 17 functions, visitors cannot call admin functions |
| ◐ 4 | [accounts-go-live.md](../../05-runbooks/accounts-go-live.md): **first admin granted 2026-12-08** (the owner's account, active). Still to do: sign-in settings (A1–A5), then `ACCOUNTS_LIVE = true` with the site upload | Accounts go live |

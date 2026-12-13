Status: Ready · 2026-12-08 · Step 4 of the apply order in [SECURITY-CHECK-2026-12-08](../04-database/live-snapshot/SECURITY-CHECK-2026-12-08.md) · Replaces step 7 of [supabase-first-setup](supabase-first-setup.md)

# Runbook: switching accounts on

The database is ready (migrations 0050–0500 applied 2026-12-08). What is left: Supabase's sign-in settings, the first admin, and the site upload with accounts on.

> **2026-12-10:** the login page works with the default "magic link" email, so A1 (adding `{{ .Token }}`) is now optional. A3 (URL Configuration) is required: without it the link sends people to the Site URL (`http://localhost:3000` on a new project). Template editing needs a custom SMTP sender (A2).

> **Staging (2026-12-09):** a copy of the live structure runs in the owner's own project `freelink-staging` (`gmjwarqxxqmubxgfozhj`). Do part A there first (the owner is Owner of it); `*.vercel.app` uses it once deployed. The live project's part A still needs an Owner/Administrator of the live organization.

Part A can be done any time: the site that is live now (`origin/main`) does not use accounts, so nothing changes for visitors. Part B happens on upload day.

## Part A: before upload day (owner, in the Supabase dashboard)

### A1. Sign in by 6-digit code
The login page asks for a **6-digit code**, not a link.
1. [ ] **Authentication → Sign In / Providers → Email**: enabled. **Email OTP length: 6.** **Email OTP expiration: 600** seconds (10 minutes).
2. [ ] **Authentication → Email Templates**: Supabase's default emails contain a link, not the code. Edit **both** of these so they show `{{ .Token }}`:
   - **Magic Link** (people who already have a login)
   - **Confirm signup** (first login of a new email)

   Suggested text (Bangla first, English below, to match the site):
   ```
   Subject: আপনার FreeLink কোড / Your FreeLink code

   আপনার FreeLink লগইন কোড: {{ .Token }}
   কোডটি 10 মিনিট কাজ করবে। আপনি না চাইলে এই ইমেইলটি উপেক্ষা করুন।

   Your FreeLink login code: {{ .Token }}
   It works for 10 minutes. If you didn't ask for it, ignore this email.
   ```
   **Verify:** the template preview shows the code placeholder and no "Click here" link is needed.

### A2. Sending email (needed before anyone outside the team can log in)
Supabase's built-in email only delivers to the project's own team members and allows very few messages an hour. Real users get no code until a custom sender is set up.
1. [ ] Pick a sender (owner's choice; all have free tiers): e.g. Resend, Brevo or Amazon SES. Use an address on the FreeLink domain, e.g. `login@freelinktuition.com`. The provider will ask you to add DNS records on the domain (this needs domain access, OQ H-1).
2. [ ] **Project Settings → Authentication → SMTP**: enter the provider's host, port, user and password (the password goes only into Supabase, never into the repo or a chat).
3. [ ] **Authentication → Rate Limits**: check "emails per hour" is enough for launch (start around 30; raise later).

**Verify:** "Send me a code" to an outside address (not a team member) arrives within a minute and lands in the inbox, not spam.

### A3. Where people may come back to after signing in
1. [ ] **Authentication → URL Configuration**:
   - **Site URL:** `https://freelinktuition.com`
   - **Redirect URLs:** `https://freelinktuition.com/**`, `https://www.freelinktuition.com/**` and **`https://freelink-demo.vercel.app/**`** (the Vercel site is live since 2026-12-08).
   - Do **not** add `localhost`: it always runs in mock mode and never talks to Supabase.
   - Until freelinktuition.com points at the new site, set **Site URL** to `https://freelink-demo.vercel.app` so emailed links land somewhere that works.

### A4. Google sign-in (optional; skip and the login page still works by code)
1. [ ] Google Cloud Console → APIs & Services → **OAuth consent screen**: app name "FreeLink", support email, the domain, logo.
2. [ ] **Credentials → Create OAuth client ID → Web application.** Authorised redirect URI: `https://aqxxhskxspopyoqudniw.supabase.co/auth/v1/callback`
3. [ ] Supabase **Authentication → Sign In / Providers → Google**: enable, paste the client ID and secret.

### A5. Look at the 4 logins that already exist
The database has 4 logins from before accounts existed (they got profiles on 2026-12-08). **Authentication → Users**: check you recognise them. Delete any you don't (that also deletes their profile).

### A6. The first admin
**Done 2026-12-08:** the owner's account is admin (active), logged in the audit log.

1. [ ] If you don't have a login yet: **Authentication → Users → Add user → Send invitation** with your email.
2. [ ] Open [apply-step4-first-admin.sql](../04-database/live-snapshot/apply-step4-first-admin.sql), put your email on the marked line **in the SQL editor only**, run it.
   **Verify:** one row: your email, `active`, roles include `admin`. Running it again changes nothing.
3. [ ] More admins later: from the admin dashboard (Users → grant), never by SQL, so it is in the audit log.

## Part B: upload day

> **2026-12-08:** the Vercel site (https://freelink-demo.vercel.app) already runs live with `ACCOUNTS_LIVE = true` (owner). Logins there work once A1 and A3 are done; for anyone outside the Supabase team, A2 too. Demo data is only at `?mock=1`, opened from the admin dashboard's "Preview with demo data" button.

1. [ ] Part A done (at least A1, A2, A3, A6).
2. [ ] The `feat/phase-1` site is reviewed and committed (go-live-checklist).
3. [ ] In `assets/js/config.js`: `ACCOUNTS_LIVE = true`.
4. [ ] Upload the site.
5. [ ] **Smoke test on the live domain with your own real account** (not test data):
   - Log in with a code. You land on `/welcome/` the first time: finish onboarding.
   - `/admin/` opens. The Audit tab shows "role.grant" from A6. Overview numbers match the board (2 open posts).
   - `/posts/`: the board loads; "I'm interested" still works logged out.
   - Log out, log in with Google (if A4).
6. [ ] Ask one real tutor and one real parent to sign up and tell you if anything is unclear.

**Rollback:** set `ACCOUNTS_LIVE = false` and upload again. The database stays as it is; logins and profiles are kept for next time. (Undoing migrations is in each file's header and is never needed for this.)

## Still open before a public launch with accounts

| Gap | Why it matters | Needs |
|---|---|---|
| Second factor (authenticator app) for admins | A stolen email inbox is enough to become admin | An enrol screen on `/account/`; then `is_admin()` requires it |
| Cloudflare Access in front of `/admin/` | Second gate for the dashboard | Domain on Cloudflare (OQ H-1) |
| Security headers (CSP) and supabase-js served from our own site | Limits damage from injected scripts; no outside script on login pages | The host, and permission to download supabase-js once |
| Delete my account / change my email | Users can only ask on WhatsApp today | A Supabase Edge Function |
| Admin dashboard: user detail view, sign-up forms inbox, tutor ID check button | Day-to-day admin work | Site work only (the database parts exist) |

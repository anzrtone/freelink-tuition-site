Status: Draft (not rehearsed) · 2026-12-02

# Runbook: rotating keys and secrets

## Inventory (where every key lives)

| Key | Public? | Lives in | Used by |
|---|---|---|---|
| Supabase URL + **anon** key | Public by design | `assets/js/config.js` | Browser |
| Supabase **service role** key | **Secret** | Supabase Edge Function secrets only | Edge Functions |
| Supabase JWT secret | Secret | Supabase | Auth |
| Apps Script web app URL | Semi-public (anyone can POST to it) | `config.js` today; Worker env var after Phase 2 | Forms |
| Turnstile site key | Public | `config.js` | Browser |
| Turnstile secret | **Secret** | Worker secret, Edge Function secret | Verification |
| Cloudflare API token (if wrangler used) | **Secret** | Developer's machine env var only | Deploys |
| Google OAuth client secret (Phase 3b) | **Secret** | Supabase Auth settings | Google login |
| SMTP password | **Secret** | Supabase Auth settings | Emails |

**Rule:** a secret never appears in the repo, a chat, a screenshot, or a doc. If it does, rotate it.

## When to rotate
- Immediately: a secret was committed, pasted, or a team member with access leaves.
- Anon key: only if abused (it's public; rotating breaks every cached page until re-uploaded).
- Otherwise: yearly review (calendar reminder, owner).

## Procedures

### A. Supabase anon key (or JWT secret) rotation
1. [ ] Announce a 10-minute maintenance window (board may show errors).
2. [ ] Dashboard → Settings → API → rotate (rotating the JWT secret regenerates anon + service keys and **logs everyone out**).
3. [ ] Update `SUPABASE_ANON_KEY` in `assets/js/config.js`; deploy; purge cache for `/assets/js/config.js`.
4. [ ] Update service key in Edge Function secrets: `npx supabase secrets set SERVICE_ROLE_KEY=…` (or the dashboard).
   **Verify:** board loads; interest submit works (owner-approved real test or network check); Edge Functions return 200.
   **Rollback:** not possible to un-rotate; fix forward by finishing steps 3–4.

### B. Turnstile secret
1. [ ] Cloudflare → Turnstile → widget → Rotate secret.
2. [ ] `npx wrangler secret put TURNSTILE_SECRET` (Worker) and update the Edge Function secret.
   **Verify:** a form submit succeeds; a tokenless POST gets 403.

### C. Apps Script URL (if spammed directly)
1. [ ] Owner: Apps Script → Deploy → New deployment (new URL); keep the old one active for 1 hour.
2. [ ] Update Worker env var `APPS_SCRIPT_URL` (or `config.js` before Phase 2); deploy.
3. [ ] Owner archives the old deployment.
   **Verify:** test submission arrives by email.

### D. A secret was committed to git
1. [ ] Rotate it first (procedures above). Removing it from history comes second and does **not** make it safe.
2. [ ] If the repo is public, assume it was copied.
3. [ ] Note the incident in `docs/05-runbooks/incidents/YYYY-MM-DD.md`.

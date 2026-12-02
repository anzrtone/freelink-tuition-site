Status: Draft (not rehearsed) · 2026-12-02 · Spec: cloudflare-and-security Part B · Decision: ADR-0005

# Runbook: move freelinktuition.com to Cloudflare (DNS + Pages)

**Who:** owner (registrar + Cloudflare account) with the developer. **Time:** about 2 hours of work spread over 3 days (TTL waits). **Downtime target:** zero.

**Stop rule:** if any verification fails and the fix isn't obvious in 15 minutes, go to Rollback for that stage.

## Stage 0: Discovery (day -3, no changes)

1. [ ] `whois freelinktuition.com` → record registrar, expiry date, nameservers in `docs/06-research/R-005-hosting-discovery.md`.
2. [ ] `nslookup -type=NS freelinktuition.com` → DNS provider.
3. [ ] For `@` and `www`: `nslookup -type=A`, `-type=AAAA`, `-type=CNAME`. Then `-type=MX`, `-type=TXT` for `@`; `-type=TXT _dmarc.freelinktuition.com`.
4. [ ] Export the full zone from the current DNS panel (screenshot or file) → `docs/05-runbooks/dns-backups/YYYY-MM-DD-before.txt`.
5. [ ] `curl -sI https://freelinktuition.com/` and `/posts/` → save headers (server, TLS).
6. [ ] Owner confirms: registrar login works, 2FA on registrar, auto-renew on.
7. [ ] Owner shows how files are uploaded today; note it.
   **Verify:** R-005 filled in; zone export saved. **Rollback:** none needed.

## Stage 1: Prepare (day -2)

1. [ ] At the current DNS provider, set TTL of every record to **300 s** (5 min). Note old TTLs.
2. [ ] Create a Cloudflare account (owner's email, 2FA on). Invite developer.
3. [ ] Pages → Create project → **Direct upload** → name `freelink` → upload the repo root folder.
4. [ ] Confirm `_redirects` contains `/docs/* /404.html 404`, `/prompts/* /404.html 404`, `/tests/* /404.html 404`.
5. [ ] Open `https://freelink.pages.dev/`: click through every page (or run `tests/smoke` against it with `BASE_URL`).
   **Verify:** all pages 200, `/docs/README.md` returns 404, board loads (live mode on pages.dev hits live Supabase read-only: fine, it's what the live site does). **Rollback:** delete the Pages project.

## Stage 2: Add the zone (day -1)

1. [ ] Cloudflare → Add site → `freelinktuition.com` → Free plan → let it scan.
2. [ ] Compare scanned records with the Stage 0 export line by line. Add missing ones. **MX, SPF/DKIM/DMARC TXT, any mail CNAMEs → DNS only (grey cloud).**
3. [ ] Do **not** change web records yet (keep them pointing at the old host, proxied or not).
   **Verify:** record list matches export. **Rollback:** remove the site from Cloudflare (nothing is live yet).

## Stage 3: Switch nameservers (day 0, quiet hour, e.g. 02:00–05:00 BST)

1. [ ] At the registrar, replace nameservers with the two Cloudflare gives.
2. [ ] Wait for Cloudflare "Active" (minutes to hours). Meanwhile test: `nslookup -type=NS freelinktuition.com 1.1.1.1` and `8.8.8.8`.
3. [ ] Test email: send to and from the domain address (if it exists, OQ H-2).
   **Verify:** site still loads from the old host through Cloudflare; email works; `nslookup -type=MX` unchanged vs Stage 0.
   **Rollback:** registrar → nameservers back to the old ones (old zone untouched, TTL 300 → fast).

## Stage 4: Point the domain at Pages (day 0–1)

1. [ ] Pages → `freelink` → Custom domains → add `freelinktuition.com` (Cloudflare edits the DNS record).
2. [ ] Add `www.freelinktuition.com`; Rules → Redirect Rule: `www` → `https://freelinktuition.com${path}` 301 (or the reverse, per OQ H-3).
3. [ ] SSL/TLS → **Full (strict)**; Edge Certificates → Always Use HTTPS **on**; Minimum TLS **1.2**.
4. [ ] HSTS: **max-age 86400**, no includeSubDomains, no preload.
   **Verify:** `curl -sI http://freelinktuition.com/` → 301 to https; `curl -sI https://www.freelinktuition.com/` → 301 to bare; `curl -sI https://freelinktuition.com/` → 200 with `strict-transport-security`; board loads; forms submit (test with a clearly marked test entry only if the owner agrees, else check the network request is sent and stop).
   **Rollback:** remove the custom domain from Pages and restore the old A/CNAME record in Cloudflare DNS (copy from Stage 0 export). HSTS of 1 day means browsers keep forcing HTTPS for at most a day; the old host must serve HTTPS.

## Stage 5: Headers (day 1)

1. [ ] Deploy `_headers` with the headers in the spec; CSP as **`Content-Security-Policy-Report-Only`**.
2. [ ] Purge cache (Caching → Purge Everything).
   **Verify:** `curl -sI` shows the headers; Playwright console check (`tests/smoke`) on all pages shows no CSP violations for 1–2 weeks of normal use; then rename to `Content-Security-Policy`, redeploy, re-verify.
   **Rollback:** remove/rename lines in `_headers`, redeploy.

## Stage 6: Access, Turnstile, Worker, rate limit (days 2–10)

1. [ ] Zero Trust → Access → Application → self-hosted → `freelinktuition.com/admin/*` → policy: emails in OQ A-1 → One-time PIN.
   **Verify:** private window → `/admin/post/` shows the Access login. **Rollback:** delete the Access application.
2. [ ] Turnstile → add widget (managed) → hostnames `freelinktuition.com`, `freelink.pages.dev`, `localhost` → put site key in `assets/js/config.js` (public) → secret into the Worker secret store (`wrangler secret put TURNSTILE_SECRET`). Never in the repo.
3. [ ] Deploy Worker `freelink-api` on route `freelinktuition.com/api/*`. Set `FORMS_ENDPOINT = '/api/forms'` in `config.js`; upload.
   **Verify:** a form submit returns `{ok:true}` and the owner receives the email; a POST without a token returns 403.
   **Rollback:** set `FORMS_ENDPOINT` back to the Apps Script URL in `config.js`, re-upload; remove the route.
4. [ ] Security → WAF → Rate limiting rule: path `/api/*`, method POST, >10 requests / 1 min / IP → Block 1 min.
   **Verify:** 11 quick POSTs from one machine → the 11th blocked. **Rollback:** disable the rule.

## Stage 7: Tidy up (day 14 and day 30)

1. [ ] Day 14: raise HSTS to `max-age=15552000` (6 months) if no issues. Restore DNS TTLs to Auto.
2. [ ] Day 30: owner may cancel the old host (keep a zip of its files in a safe place first).
3. [ ] Export the Cloudflare zone → `dns-backups/YYYY-MM-DD-after.txt`.
4. [ ] Update `docs/00-start-here/STATE-OF-THE-PROJECT.md` and `docs/CHANGELOG.md`.

## Deploying after migration (every release)

1. Pages → `freelink` → Create deployment → upload the folder (or `npx wrangler pages deploy . --project-name freelink`).
2. Purge cache for `/assets/css/*` and `/assets/js/*` (no hashed filenames).
3. Run `tests/smoke` with `BASE_URL=https://freelinktuition.com` (read-only checks).

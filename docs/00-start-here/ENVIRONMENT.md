# Environment (checked 2026-12-02)

Status: Built (describes this machine as it is now)

## Tools found
| Tool | Version |
|---|---|
| git | 2.43.0 |
| Python | 3.13.18 (+ Pillow 12.3.0) |
| Node / npm | v22.23.4 / 10.9.9 |
| Playwright | 1.63.0 (Chromium pre-installed; do not reinstall) |

## Not working yet
- **GitHub CLI (`gh`)**: the `GH_TOKEN` is invalid, so `gh` cannot fork, open PRs or call the API. Git push/fetch to the attached fork works.
- **Supabase**: no project/access yet. All database work is mock-only until it exists.
- **Cloudflare**: no account access recorded yet.
- **Network**: outbound HTTPS goes through a proxy with an allowlist. `freelinktuition.com` was blocked when last tried.

## Repo
- Fork: `anzrtone/freelink-tuition-site` (upstream: `ibrahimonjur/freelink-tuition-site`)
- Working branch: `restructure-and-board` (pushed). `main` is untouched.
- Plain static site, no build step. Run locally: `python3 -m http.server 8000`
- Mock mode is automatic on localhost or `?mock=1`. See `/README.md`.

## Rules for every session
1. Never commit to `main`. Never open a PR unless asked.
2. Never send test data to the live Supabase project or the live Apps Script.
3. All backend settings stay in `assets/js/config.js`.
4. No secrets in the repo (the Supabase anon key is public by design; service keys never).
5. Write decisions and changes into `docs/` as you go.

# Environment

Status: Built (describes the machines as checked) · updated 2026-12-02

## Machine A: Windows development PC (checked 2026-12-02)

| Tool | Version | Notes |
|---|---|---|
| OS | Windows 10 Pro 10.0.19045 | |
| git | 2.56.1.windows.1 | Repo-local `core.autocrlf=false` so files stay LF |
| Python | 3.11.9 as **`python`** | `python3` is not available (opens the Microsoft Store prompt). **Pillow is not installed.** |
| Node / npm | v24.22.3 | |
| Playwright | **Not installed** | `npx playwright` wanted to download 1.65.2. Install inside `tests/` when the test suite is created |
| GitHub CLI (`gh`) | 2.105.0 | Token validity not checked yet |

Run locally: `npm run dev` (dependency-free Node server, `scripts/dev-server.mjs`), or `python -m http.server 8000`.

The working folder `D:\Programming Projects\freelink` was a plain copy of the files (no `.git`). On 2026-12-02 the fork was cloned, its `.git` moved into this folder (file contents were identical apart from line endings), and branch `docs/plan` was created off `restructure-and-board`. Commits from this machine are authored as `Claude <noreply@anthropic.com>` (repo-local config, matching earlier commits).

## Machine B: earlier environment (checked 2026-12-02, before Machine A)

| Tool | Version |
|---|---|
| git | 2.43.0 |
| Python | 3.13.18 (+ Pillow 12.3.0) |
| Node / npm | v22.23.4 / 10.9.9 |
| Playwright | 1.63.0 (Chromium pre-installed) |

Run locally there: `python3 -m http.server 8000`.

## Not working yet (both machines)
- **GitHub CLI (`gh`)**: the `GH_TOKEN` was invalid on Machine B; not re-checked on Machine A. Git push/fetch to the fork works.
- **Supabase**: no project/access yet. All database work is mock-only until it exists.
- **Cloudflare**: no account access recorded yet.
- **Network (Machine B)**: outbound HTTPS went through a proxy with an allowlist; `freelinktuition.com` was blocked.

## Repo
- Fork: `anzrtone/freelink-tuition-site` (upstream: `ibrahimonjur/freelink-tuition-site`)
- Working branch: `restructure-and-board` (pushed). Planning docs on `docs/plan`. `main` is untouched.
- Plain static site, no build step. Mock mode is automatic on localhost or `?mock=1`. See `/README.md`.

## Rules for every session
1. Never commit to `main`. Never open a PR unless asked.
2. Never send test data to the live Supabase project or the live Apps Script.
3. All backend settings stay in `assets/js/config.js`.
4. No secrets in the repo (the Supabase anon key is public by design; service keys never).
5. Write decisions and changes into `docs/` as you go.

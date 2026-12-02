Status: Proposed · 2026-12-02 · Related: cloudflare-and-security SPEC Part C

# ADR-0012 Forms go through a Cloudflare Worker; database writes needing secrets go through Supabase Edge Functions

## Context
Turnstile tokens must be verified server-side with a secret. The site has no server. Forms post to Apps Script with `no-cors` (replies unreadable). Interests are inserted into Supabase with the anon key.

## Options
| Option | Pros | Cons |
|---|---|---|
| Verify Turnstile inside Apps Script (secret in Script Properties) | No new service | Apps Script still unreadable from the browser (`no-cors`); owner must edit script; doesn't help Supabase writes |
| **Worker `/api/forms` (same origin) → Apps Script; Edge Functions for Supabase writes** | Same-origin JSON replies; secrets stay in Cloudflare/Supabase stores; Apps Script payload unchanged; tight CSP | Two small server pieces |
| Everything in one Worker (incl. Supabase service key) | One place | Service key outside Supabase; Worker becomes a bigger attack target |

## Decision
Worker for forms (Phase 2): verifies Turnstile, rate-limits, forwards **byte-identical** payloads to Apps Script, returns a real status. Supabase Edge Functions (Phase 3+) for `submit-interest`, `submit-studio-lead`, headhunting forms and CV uploads; anon insert on `post_interests` is revoked only after the Edge Function is live and tested.

## Consequences
New `config.js` values: `FORMS_ENDPOINT`, `INTEREST_ENDPOINT`, `TURNSTILE_SITE_KEY`. Rollback = point the endpoint back at Apps Script / re-grant anon insert (SQL in 0003 rollback section).

## What we give up
Simplicity of "browser talks straight to Google/Supabase".

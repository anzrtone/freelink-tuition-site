Status: Proposed · 2026-12-02 · Related: cloudflare-and-security SPEC Part D, R-002

# ADR-0002 Authentication: email one-time codes first, Google second, phone OTP later

## Context
No login exists today. Ratings, account pages, admin tools and Headhunting need identity. Users: Bangladeshi guardians (phone-first, often less technical), student tutors (Gmail on Android), a handful of admins. Supabase Auth offers email magic links, email OTP codes, phone OTP via SMS providers, and OAuth.

## Options
| Option | Cost | Fit for our users | Notes |
|---|---|---|---|
| Email magic link | Free | **Poor on phones**: link often opens in a different or in-app browser, losing the session | |
| **Email 6-digit code** | Free | Good: code typed in the same tab | Needs an email address |
| **Google OAuth** | Free | Good for Android users | Google Cloud OAuth client + consent screen |
| Phone OTP (SMS) | ≈USD 0.29–0.46/SMS via built-in international providers; ≈BDT 0.2–0.6 via a local gateway + custom SMS hook (R-002) | Best for guardians | Cost, custom code, delivery delays, enumeration target |
| Passwords | Free | Forgotten passwords, support load | Not considered |

## Decision
1. **Email OTP code** for everyone (Phase 3).
2. **Google sign-in** as a second button (Phase 3b).
3. **Phone OTP deferred**: build only if guardian drop-off at the email step is high (>30% of started logins not completed over 4 weeks), via a local SMS gateway and a Supabase SMS hook. **Verify** hook support on the current Supabase version first.
4. **Admins:** email OTP **plus** Cloudflare Access; optional TOTP MFA later.

## Consequences
- Supabase Auth: email OTP on, 6 digits, 10-minute expiry. Configure custom SMTP before launch (built-in email has low hourly limits: verify current number).
- New `/login/` page (email → code; "Continue with Google") and `/account/`.
- Phone stays a contact field, verified by FreeLink's call.

## What we give up
Guardians without email may struggle. They can still use the existing forms and WhatsApp, which need no login; login is only for ratings/account features.

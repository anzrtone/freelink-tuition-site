Status: Draft · 2026-12-02 · Prices change. Re-check the official pages before any money decision.

# R-002 Pricing and free-tier limits (Supabase, Cloudflare, SMS)

## Supabase

| Item | Free | Pro ($25/month) | Confidence |
|---|---|---|---|
| Database size | 500 MB per project | 8 GB disk per project | Medium (several 2026 guides agree) |
| Monthly active users (Auth) | 50,000 | 100,000 | Medium. One older 2025 article says 10,000, but it predates current pricing. |
| File storage | 1 GB | larger (see page) | Medium |
| Egress | 5 GB | 250 GB | Medium |
| Projects | 2 active | per org | High (stated on the Free card) |
| **Pausing** | **Paused after 1 week of inactivity** | not paused | High |

**Why pausing matters:** the live board depends on Supabase. If the free project pauses, the board breaks. Low traffic weeks (exam season, Eid) could trigger it. Mitigation options are in the SPEC for cloudflare-and-security and in OPEN-QUESTIONS S-4.

Supabase phone OTP needs an SMS provider (Twilio, MessageBird, Vonage, Textlocal by default). A local Bangladeshi gateway would need a custom "Send SMS" auth hook. **Unverified for current versions: check docs before choosing phone OTP.**

Sources: https://supabase.com/pricing · https://www.jetadmin.io/blog/supabase-pricing-2026-guide-to-plans-limits-and-real-world-costs/ · https://dev.to/mahdi_benrhouma_fe1c6005/supabase-free-tier-limits-in-2026-what-you-actually-get-and-when-you-will-hit-them-4mhe

## Cloudflare

| Item | Free plan | Confidence |
|---|---|---|
| DNS, proxy, universal TLS, CDN caching | Included | High |
| WAF | **Free Managed Ruleset only** | High (official WAF availability table) |
| Rate limiting rules | **1 rule**, action Block, period 10 s or 1 min, basic criteria only | Medium (official, partly from legacy docs) |
| Turnstile | Free, 20 widgets per account | Medium (preview-domain copy of docs) |
| Pages | Unlimited sites, requests, bandwidth; 500 builds/month; 25 MiB per asset; `_headers` max **100 rules**; 100 custom domains per project | Medium (some numbers from mirrors) |
| Zero Trust / Access | Free for small teams (seat limit to check) | **Unverified: check before relying on it** |
| Workers | Free daily request quota | **Unverified number: check** |

Sources: https://developers.cloudflare.com/waf/rate-limiting-rules/ · https://blog.cloudflare.com/unmetered-ratelimiting/ · https://developers.cloudflare.com/turnstile/plans · https://developers.cloudflare.com/pages/platform/limits · https://developers.cloudflare.com/waf/

## SMS in Bangladesh (for phone OTP)

| Vendor | Non-masking (numeric sender) | Masking (brand name) | Notes |
|---|---|---|---|
| Alpha SMS (sms.net.bd) | ~BDT 0.31–0.40 | ~BDT 0.56–0.64 | Min recharge BDT 1,500. Its own pages disagree on some tiers. |
| ServerBD | from ~BDT 0.15 | from ~BDT 0.20 | Advertised floor; verify |
| Plivo (international) | ~USD 0.29–0.46 per SMS | n/a | May 2026 |
| BTRC floor price | Tk 0.19 (reported, 2025) | | **Unverified**: conflicts with lower vendor prices |

**Takeaway:** local SMS is cheap per message (well under BDT 1), but international providers that Supabase supports out of the box cost roughly 30–50× more. Phone OTP therefore means either a custom SMS hook to a local gateway or a high per-login cost. This drives ADR-0002.

Sources: https://sms.net.bd/Pricing · https://sms.net.bd/OTP_NonMasking · https://serverbd.net/sms-server-bangladesh · https://www.plivo.com/sms/pricing/bd/ · https://www.sent.dm/resources/bangladesh-sms-pricing · https://www.telerivet.com/blog/bangladesh-sms-compliance-btrc-masking

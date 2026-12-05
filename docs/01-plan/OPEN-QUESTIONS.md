Status: Draft · 2026-12-02 · Kept current: answer inline, then move the item to "Answered" at the bottom with the date.

# Open questions for the owner

Each question says why it matters, what the plan **assumes until answered**, and who must answer. IDs are stable; other docs refer to them (e.g. "OQ B-1").

Who: **O** = owner (founder), **L** = lawyer, **A** = accountant/tax adviser, **D** = developer can find out.

## Top 10 blocking questions (answer these first)

**Owner answered on 2026-12-02.** Short status:

| # | ID | Owner's answer | Status |
|---|---|---|---|
| 1 | H-1 | "Will tell you later" | ⏳ Open. Phase 2 stays blocked |
| 2 | M-1 | "Make general templates and guesses for the best structure; we'll tweak it later" | ✅ Template drafted: [freelink-match SPEC](../02-features/freelink-match/SPEC.md). Its numbers are placeholders |
| 3 | B-1 | "Keep the cream" | ✅ Agreed: cream notebook look, navy `#1B2A63` brand (ADR-0004) |
| 4 | D-1 | "Put them where it should be necessary logically" | ✅ Agreed: NID/address leave the public forms; ID is checked only after a confirmed match, address only when a home tuition is confirmed (ADR-0010) |
| 5 | S-1 | "Soon" | ⏳ Open. No date yet |
| 6 | S-2 | "I don't know yet" | ⏳ Open. Answered from the dashboard on day 1 of access (supabase-first-setup step 3) |
| 7 | L-1 | "Yes" | ✅ A lawyer will review. Drafts stay unpublished until then. Budget still unknown |
| 8 | M-2 | "Not yet" | ✅ Not registered. Studio and Headhunting take no payments until registered. **New risk:** Match may already take money (see M-1 template) |
| 9 | P-1 | "Do both, doesn't matter; they are both our revenue models" | ✅ Equal priority. Both get demand-test pages early; full builds follow (master plan updated) |
| 10 | A-1 | "Not too important yet, will work later" | ⏸ Deferred. Assume the owner + one developer until Access is set up |

Original questions and the assumptions used:

| # | ID | Question | Blocks | Assumption meanwhile |
|---|---|---|---|---|
| 1 | H-1 | Who controls the domain `freelinktuition.com` (registrar login), where is DNS, and where are files uploaded today? | All of Cloudflare (Phase 2) | Unknown host; a discovery runbook is step 1 |
| 2 | M-1 | Is FreeLink Match live and charging parents today? How is money taken (bKash/Nagad/cash) and is there a refund rule? | Truthful wording (ADR-0006), refund policy | Match is a pilot, paid via bKash on WhatsApp, no written refund rule |
| 3 | B-1 | Keep the cream "notebook" look with navy `#1B2A63` as the brand colour, or go navy-heavy (navy page backgrounds)? | Brand colours spec | Keep notebook, navy brand (ADR-0004) |
| 4 | D-1 | May we remove NID/passport number and exact address from the public join forms now, and collect them only after a match is confirmed? | Phase 1 safety fix | Yes (ADR-0010). This is the single biggest risk on the live site today |
| 5 | S-1 | When will Supabase access exist, and will it be the **same** project (`aqxxhskxspopyoqudniw`) or a new one? Who is the org owner? | Phases 3–6 | Same project; the owner adds the developer as a member |
| 6 | S-2 | What is the real table behind the `posts_public` view, what are its columns, and what RLS policies exist today on it and on `post_interests`? | Schema plan, threat model | Base table is `posts`; `post_interests` allows anon insert and possibly anon select (worst case assumed) |
| 7 | L-1 | Will you engage a lawyer to review the privacy policy, terms, refund policy and headhunting contracts before launch? Budget? | About/policies, headhunting launch | Drafts are written as "DRAFT, not legal advice" and stay unpublished until reviewed |
| 8 | M-2 | Is FreeLink a registered business (trade licence / company)? Who receives money? | Studio + headhunting invoicing, Match | Not yet registered; Studio/Headhunting take no payments until it is |
| 9 | P-1 | Order of priority for the new arms: Studio first, Headhunting first, or both after ratings? | Roadmap ordering | Studio (cheap, mostly static) in Phase 5; Headhunting last (Phase 6, legal-heavy) |
| 10 | A-1 | Who is "admin"? Names/emails of everyone who should reach `/admin/*` and the Supabase dashboard. | Cloudflare Access, admin roles | Owner plus one developer; two email addresses |

## Brand

| ID | Question | Why it matters | Assumption | Who |
|---|---|---|---|---|
| B-1 | Notebook look vs fully blue (top 10 #3) | Changes scope from one token file to a redesign | Keep notebook | O |
| B-2 | The logo uses a **bright** blue (≈`#0068F0`) but FreeLink blue is navy `#1B2A63`. Should the logo become navy + black, or keep bright blue as a second brand colour? Can it be re-exported as SVG? Who has the source file? | Logo and site will clash or match; the PNG is 124 KB, an SVG ~2–5 KB | Keep the logo as is for now; re-export to SVG when the source is found | O |
| B-6 | Do you want a warm accent colour (e.g. a yellow) alongside the navy, or keep red + light blue as the only accents? | Navy is very close to the text colour, so the site can feel flat | Red stamp on cream + light blue `#6FA8FF` on navy; no new colour | O |
| B-3 | Is "FreeLink" or "FreeLink Tuition" the master brand for Studio and Headhunting? | Naming, domains, nav | "FreeLink" master brand; "FreeLink Tuition", "FreeLink Studio", "FreeLink Headhunting" as arms | O |
| B-4 | The Instagram card uses Poppins and the site uses Space Grotesk/Inter. Keep Poppins on social? | Font weight on card generator; brand consistency | Keep Poppins on cards (already self-hosted), recolour only | O |
| B-5 | Approve the replacement for "0% commission" taglines (ADR-0006 wording) | Truthfulness | ADR-0006 wording | O |

## Legal (all need a professional)

| ID | Question | Why | Assumption | Who |
|---|---|---|---|---|
| L-1 | Lawyer engagement (top 10 #7) | Policies can't be final without it | Drafts only | O |
| L-2 | Does the Personal Data Protection Ordinance 2025 (or a 2026 Act) apply now, and from what date? | Consent, retention, DPO duties | Design as if in force | L |
| L-3 | Is storing guardian/tutor personal data in Supabase (outside Bangladesh) and Google Sheets lawful? Which data class, if any, must stay in Bangladesh? | Hosting region choice | Allowed for our data classes with consent; pick Singapore region | L |
| L-4 | Do recruitment services need a licence in Bangladesh (e.g. for overseas placement, or generally)? | Headhunting may be illegal to operate without one | Domestic placement only, licence status unknown → Headhunting blocked until answered | L |
| L-5 | Safeguarding duties when adult tutors teach minors at home: any legal requirement for checks? | Tutor vetting, "checked tutor" claim | No legal check exists; we use our own vetting and say exactly what we checked | L |
| L-6 | Consumer-protection rules for the Match fee and refunds | Refund policy | Full refund if no 3 tutors in 24 h | L |
| L-7 | Can we publish reviews that name a tutor, and how do we handle defamation complaints? | Ratings | Only first name + initial public; takedown on complaint pending review | L |
| L-8 | Minimum age to register as a tutor or create an account? Some tutors may be HSC students under 18. What changes for under-18 tutors (guardian consent, no home visits)? | Terms, auth sign-up, safeguarding | Accept 16+ for tutors with a stated age; 18+ for guardians, employers, candidates | O/L |
|  | *Owner 2026-12-05: 13+ for everyone (site, forms, accounts); 13–17 confirm a parent or guardian agrees; guardian and business accounts 18+. Built. Still open for the lawyer: is a tick-box enough parental consent under the PDPO 2025, and are under-18 tutors OK for home visits?* | | | |

## Money

| ID | Question | Why | Assumption | Who |
|---|---|---|---|---|
| M-1 | Match live/charging? (top 10 #2) | Wording | Pilot | O |
| M-2 | Registered business? (top 10 #8) | Invoicing | No | O/A |
| M-3 | Exact Match price: fixed Tk 300, Tk 500, or by class? | Copy, refund page | "Tk 300–500 depending on class", stated before payment | O |
| M-4 | Studio price range you're comfortable quoting publicly | Studio page | "From Tk X" hidden until owner sets X | O |
| M-5 | Headhunting fee preference: % of salary, fixed fee, or month(s) of salary? Replacement guarantee length? | ADR-0007 | Success fee = one month's gross salary, 60-day replacement guarantee (placeholder) | O/A |
| M-6 | Monthly budget for tools (Supabase Pro $25, SMS credit, domain email)? | Cost plan | $0 now; ≤ $30/month after launch | O |
| M-7 | Tax/VAT on Match, Studio and Headhunting income | Pricing | Unknown; prices quoted "excluding VAT if applicable" | A |

## Hosting / Cloudflare

| ID | Question | Why | Assumption | Who |
|---|---|---|---|---|
| H-1 | Domain/DNS/host (top 10 #1) | Phase 2 | Unknown | O |
| H-2 | Is there email on the domain (e.g. hello@freelinktuition.com)? Which provider? MX records must survive a DNS move. | Email routing, DNS migration | None today; Cloudflare Email Routing to the owner's Gmail | O/D |
| H-3 | Should `www.freelinktuition.com` or the bare domain be canonical? | Redirects, SEO | Bare domain canonical; `www` → 301 | O |
| H-4 | OK to move hosting to Cloudflare Pages (free), uploading files the same way (drag-and-drop)? | ADR-0005 | Yes, if the current host has no special features we'd lose | O |
| H-5 | Any analytics today (Google Analytics, Meta Pixel)? | CSP, cookie notice | None found in the repo | D (done: none in code) |

## Supabase

| ID | Question | Why | Assumption | Who |
|---|---|---|---|---|
| S-1 | Access timing / same project (top 10 #5) | Phases 3+ | Same project | O |
| S-2 | Base table + RLS (top 10 #6) | Schema | Worst case | D (once access exists) |
| S-3 | Which Supabase region is the project in? | Latency, legal (L-3) | Unknown; check Settings → General | D |
| S-4 | Is the project on Free? Has it ever paused? | Free projects pause after 1 week inactive; board would break | Free; risk accepted until traffic is steady, then Pro | O |
| S-5 | Who creates posts today, and how (Supabase dashboard row insert)? Is `image_url` a Supabase Storage URL? | Admin tooling, CSP `img-src` | Owner inserts rows in the dashboard; images are external URLs | O |
| S-6 | Is the Apps Script also writing to a Google Sheet? Can we see/export the script code? | Data map, retention, CORS fix | Yes, a Sheet; code to be pasted into `docs/06-research/` | O |

## Data

| ID | Question | Why | Assumption | Who |
|---|---|---|---|---|
| D-1 | Remove NID/address from public forms (top 10 #4) | Safety | Yes | O |
| D-2 | What do you do with the NID numbers you already have (in email/Sheet)? Keep, verify, delete? | Retention, breach risk | Delete after verification, or after 12 months if never matched | O/L |
| D-3 | How long should we keep guardian/tutor registrations that never match? | Retention policy | 12 months, then delete | O/L |
| D-4 | Do you ever collect students' names or school details? | Minors' data | Only class and subject; institution name is optional | O |

## Product

| ID | Question | Why | Assumption | Who |
|---|---|---|---|---|
| P-1 | Studio vs Headhunting priority (top 10 #9) | Roadmap | Studio first | O |
| P-2 | What does "checked tutor" mean today (phone call? NID seen? student ID?) | Ratings, Match claims | Phone call + student ID seen on WhatsApp | O |
| P-3 | Who confirms a match today, and is it recorded anywhere? | Ratings eligibility needs a match record | Owner confirms by phone; recorded only in the Sheet | O |
| P-4 | Should tutors have public profiles (name, university, rating)? | Ratings visibility, privacy | Yes, opt-in, first name + initial | O |
| P-5 | How many posts per month now, and expected in 6 months? | Board pagination, cost | ~30–100 now; 300/month in 6 months | O |
| P-6 | Competitors you watch, and what you like/dislike | Positioning | Caretutors + Facebook tuition pages | O |
| P-7 | Should guardians be able to post a tuition themselves (self-serve), or does FreeLink always post? | Auth, moderation load | FreeLink posts (current model) until auth is live | O |
| P-8 | Does "media revenue" also include paid/sponsored posts on FreeLink's own Instagram/Facebook (e.g. a coaching centre pays to be featured)? | How-we-earn page; labelling; conflict with tutors | Not now; if yes, every such post is labelled "Sponsored" | O |
| P-9 | Can you arrange 3 tutors and 2 guardians for a 10-minute look at the new compact board cards? | Validates the listing-cards layout | Owner arranges in Phase 1 | O |

## Admin

| ID | Question | Why | Assumption | Who |
|---|---|---|---|---|
| A-1 | Admin list (top 10 #10) | Access | 2 people | O |
| A-2 | Do you want admins to log in with Google accounts or email codes? | Cloudflare Access + Supabase Auth method | Email one-time codes for both | O |

## Answered

| Date | ID | Answer | What changed |
|---|---|---|---|
| 2026-12-02 | M-1 | Draft templates and best-guess structure; tweak later | New `docs/02-features/freelink-match/SPEC.md` with pricing, flow, refund rules and message templates (all placeholders) |
| 2026-12-02 | B-1 | Keep the cream | ADR-0004 → Agreed with owner |
| 2026-12-02 | D-1 | Collect only where logically necessary | ADR-0010 → Agreed with owner. ID after match; address only for confirmed home tuition |
| 2026-12-02 | L-1 | Yes, a lawyer will review | Policy drafts stay `noindex`/unpublished until reviewed. Lawyer budget still to confirm |
| 2026-12-02 | M-2 | Not registered yet | No Studio/Headhunting payments; Match money flagged as a risk (R16) |
| 2026-12-02 | P-1 | Both, equal priority | Master plan: Studio and Headhunting demand-test pages pulled into Phase 2; full builds stay in Phases 5–6 |
| 2026-12-02 | A-1 | Later | Deferred |

Still open from the top 10: **H-1** (later), **S-1** (soon), **S-2** (unknown until access).

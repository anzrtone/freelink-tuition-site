Status: Draft · 2026-12-02 · **Not legal advice. Verify with a Bangladeshi lawyer before relying on any of it.**

# R-001 Bangladesh data protection: what we found

## Summary

Bangladesh has a personal data protection law on the books (promulgated as an ordinance in 2025). Its main obligations were reported as **not yet enforceable** at the time of the sources below. FreeLink should design as if they are coming. Sources disagree on later amendments and on whether a 2026 Act replaced the ordinance.

## Findings (with confidence)

| # | Finding | Confidence | Source |
|---|---|---|---|
| 1 | Personal Data Protection Ordinance 2025 (No. 61/2025) approved 9 Oct 2025, gazetted 6 Nov 2025. | Medium (several news/legal sources agree) | Daily Star; Jural Acuity; bd-scl.com |
| 2 | It takes effect about **18 months after promulgation** (so roughly May 2027 if counted from Nov 2025). | Medium. The date arithmetic is ours, not the source's. | Daily Star; bd-scl.com |
| 3 | Applies to anyone processing personal data in Bangladesh and to foreign processors handling Bangladeshi citizens' data. | Medium | Daily Star |
| 4 | Requires **explicit consent** before collection, storage, transfer or use. Extra protection for financial, health, genetic and biometric data. | Medium | Daily Star; bd-scl.com |
| 5 | "Significant data controllers" must appoint a Chief Data Officer (s.23). FreeLink is very unlikely to qualify at its size. | Low/unverified | Daily Star |
| 6 | Cross-border transfer and **localisation** rules exist for "confidential"/"restricted" data; reportedly narrowed in a Feb 2026 amendment. **This matters because Supabase (and Google) store data outside Bangladesh.** | Low (sources conflict) | CCIA paper (Apr 2026); bd-scl.com |
| 7 | Supervisory body: National Data Governance Authority, under the companion National Data Governance Ordinance 2025. | Medium | Daily Star |
| 8 | A "Personal Data Protection Bill, 2026" may have passed on 9 April 2026. | **Unverified** (one source only) | nhimg.org |
| 9 | Government exemption (s.24) for national security etc.; critics call it vague. | Medium | Prothom Alo |

## What this means for FreeLink (our reading, to be checked)

- **NID numbers** are national identity data. Treat them as the most sensitive data we hold (class **S2**, see `docs/04-database/SCHEMA-PLAN.md`). Do not collect them until there is a lawful, consented reason (a confirmed match) and a secure place to keep them.
- **Consent text and a privacy notice are needed on every form**, whatever the enforcement date.
- **Where data is stored** (Supabase region, Google Sheets) may become a legal question. Supabase's Singapore or Mumbai region is the likely choice for latency; whether either is lawful for "restricted" data is an **open question for a lawyer** (OPEN-QUESTIONS L-3).
- **CVs** (headhunting) contain personal data for adults. They are not "sensitive" categories under finding 4, but handle them as S1 anyway (private storage, retention limit, consent).
- **Minors:** students are often minors. We found no specific Bangladeshi children's data rule in these sources. **Unverified.** Design to collect no data about students beyond class/subject.

## Sources

- The Daily Star, "Bangladesh's Personal Data Protection Ordinance 2025: key takeaways": https://www.thedailystar.net/tech-startup/news/bangladeshs-personal-data-protection-ordinance-2025-key-takeaways-4015401
- Prothom Alo, "Personal data protection ordinance: Risk of misuse due to unchecked executive powers": https://en.prothomalo.com/bangladesh/ikh9acxpg5
- CCIA, "Views on Bangladesh's Personal Data Protection Ordinance" (April 2026): https://ccianet.org/wp-content/uploads/2026/04/CCIA-Views-on-Bangladeshs-Personal-Data-Protection-Ordinance.pdf
- bd-scl.com, "The Personal Data Protection Ordinance 2025: What Every Bangladeshi Business Must Do": https://bd-scl.com/insights/personal-data-protection-ordinance-2025-compliance.html
- Jural Acuity, "Personal Data Protection Ordinance 2025": https://juralacuity.com/personal-data-protection-ordinance
- nhimg.org, "South and Southeast Asia emerging data laws guide" (the source for the unverified 2026 Bill claim): https://nhimg.org/south-and-southeast-asia-emerging-data-laws-guide

## Next step

A lawyer reads the current gazetted text and answers OPEN-QUESTIONS L-1 to L-5.

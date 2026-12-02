# FreeLink documentation

Everything about the project lives here. If it is not written down, it does not exist.

| Folder | What goes in it |
|---|---|
| `00-start-here/` | Setup for a new computer, glossary, how to work on this repo |
| `01-plan/` | The master plan and phase plans (output of the planning phase) |
| `02-features/<feature>/` | One folder per feature: spec, user flows, data, risks, acceptance criteria |
| `03-decisions/` | One short file per decision (ADR): context, options, choice, consequences |
| `04-database/` | Schema design. `planned-sql/` holds SQL that is **written but not applied** until Supabase access exists |
| `05-runbooks/` | Step-by-step operations: deploy, Cloudflare, rotating keys, backups, incidents |
| `06-research/` | Notes and sources behind decisions (competitors, law/policy reading, pricing) |

The prompt that starts the planning phase is in `../prompts/`.

Rule: status of every doc is written at the top (`Draft`, `Agreed with owner`, `Built`, `Superseded`).

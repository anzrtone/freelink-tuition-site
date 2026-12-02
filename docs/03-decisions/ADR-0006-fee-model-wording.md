Status: Proposed (owner to approve wording, OQ B-5; facts depend on OQ M-1) · 2026-12-02 · Related: about-and-policies SPEC

# ADR-0006 "0%" and "never pay" are said only about tutors

## Context
The site says "No fee, ever", "Always zero commission", "0% Commission, ever", "Free to join… for guardians and tutors alike", while FreeLink Match charges parents a one-time Tk 300–500. Guardians are told something false.

## Options
| Option | Truthful? | Brand impact |
|---|---|---|
| Drop all "0%" messaging | Yes | Loses the main differentiator |
| Keep absolutes, add a footnote | No: footnotes don't cure a headline claim | Risky |
| **Scope every absolute to tutors; qualify "free" for guardians and show the Match price nearby** | Yes | Keeps the core promise ("tutors keep every taka") |

## Decision
1. "0%", "no commission", "no media fee", "never pay", "keep every taka" are only said **about tutors** ("Tutors pay 0%", "Tutors pay nothing").
2. To guardians: "free to post" / "free to join", and wherever Match is mentioned on the same page, the price and the word "optional".
3. The how-we-earn page lists every revenue line and who pays.
4. A test in the suite fails if banned phrases appear (TEST-PLAN P1-T2). The suite runs before every upload (go-live checklist A2); there is no site build.

## Consequences
20 strings change in one commit (table in about-and-policies SPEC). Header tag becomes "Tutors pay 0%". Instagram card says "TUTORS PAY NOTHING".

## What we give up
The simplest slogan ("0% commission") as a site-wide headline.

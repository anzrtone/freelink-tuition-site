Status: Agreed with owner · 2026-12-06 · Native-speaker review: owner's call (not required by the plan)

# Bangla on FreeLink: style rules and glossary

## Why this exists

Bangla is the first language for every visitor (owner, 2026-12-05). This file decides **how** we write it, so every page sounds like the same person and the same word is never translated three ways. Anyone writing or reviewing Bangla copy follows it. When a new word comes up, add it here first.

## The one-line rule

**Everyday Bangla sentences. English only where Bangladeshi parents already use English.**

Not full formal Bangla (it reads like a government form), and not Banglish ("আপনার child-এর জন্য tutor find করুন" looks careless).

| Style | Example | Use? |
|---|---|---|
| Full formal Bangla | আপনার সন্তানের জন্য গৃহশিক্ষক খুঁজুন। | No |
| **Our style** | **আপনার সন্তানের জন্য টিউটর খুঁজুন।** | **Yes** |
| Banglish | আপনার child-এর জন্য tutor find করুন। | No |

## Style rules

1. **Always আপনি**, never তুমি or তুই. Verbs to match: করুন, দিন, দেখুন, খুঁজুন.
2. **চলিত ভাষা only**, never সাধু (করিতেছি, হইবে).
3. **Short sentences.** One idea per sentence. If an English sentence has a comma and "and", it can usually become two Bangla sentences.
4. **Write it the way you'd say it to a parent on the phone.** Avoid Sanskrit-heavy words nobody says out loud (গৃহশিক্ষক, পরিষেবা, অনুগ্রহপূর্বক). "দয়া করে" is fine but use it rarely.
5. **No Banglish verbs.** Never "find করুন", "submit করুন", "apply করুন". Use the Bangla verb (খুঁজুন, পাঠান, আবেদন করুন) or a loanword noun with a Bangla verb (পোস্ট করুন, লগইন করুন).
6. **Loanwords are written in Bangla script inside sentences** (টিউটর, টিউশন, পোস্ট), and in Latin only when they're names, codes or the exact label a parent picks (see the lists below).
7. **Punctuation:** Bangla sentences end with দাঁড়ি ( । ). Question mark and comma as normal. Avoid exclamation marks.
8. **Don't translate word for word.** Translate what the sentence is for. "It's free." → "এটি ফ্রি।" is fine, but "Free to post. You pay the tutor directly." reads better as "পোস্ট করা ফ্রি। টিউটরের বেতন আপনি সরাসরি টিউটরকে দেন।"
9. **Same English, same Bangla.** If a phrase is in the glossary, use that wording, even if another would also be correct.

## Numbers, money, dates

- **Digits:** English digits (0–9) inside Bangla text, e.g. "সপ্তাহে 3 দিন". This is what the owner agreed in the earlier Bangla work (feat/bangla, ADR draft), it matches phone keyboards and it keeps phone numbers readable. **Forms must still accept Bangla digits** (০১৭…) and turn them into English digits before checking or sending.
- **Money:** "৳5,000" in short spots (cards, prices, buttons). "5,000 টাকা" inside sentences. Per month: "৳5,000/মাস" on cards, "মাসে 5,000 টাকা" in sentences.
- **Phone numbers:** always English digits, written as 01963774455.
- **Dates:** "5 ডিসেম্বর", "ডিসেম্বর 2026". Days: শনিবার, রবিবার, সোমবার, মঙ্গলবার, বুধবার, বৃহস্পতিবার, শুক্রবার.
- **Time ago:** "এইমাত্র", "5 মিনিট আগে", "2 ঘণ্টা আগে", "3 দিন আগে".
- **Ranges:** "1–2 দিন", "৳300–500".

## Keep in English (Latin script)

These are names, codes or the exact labels parents already write in English. Keep them as they are, inside Bangla sentences: "আমার সন্তান Class 9-এ পড়ে।"

| Kind | Keep as |
|---|---|
| Our names | FreeLink, FreeLink Tuition, FreeLink Match, FreeLink Studio, FreeLink Headhunting |
| Other brands | WhatsApp, Facebook, Instagram, TikTok, bKash, Nagad, Google |
| Class labels in the class dropdown | Play group, Class 1 … Class 10, SSC candidate, HSC 1st year, HSC 2nd year |
| Exams and qualifications | SSC, HSC, O Level, AS Level, A2 Level, A Level, IELTS, CELTA, BCS |
| Medium labels in the dropdown | English medium, English version (see Bangla medium and Madrasah below) |
| Post codes | FL-1234 |
| University short names | DU, BUET, NSU, BRAC, IUT (as people write them) |
| Messages people type to us | MATCH, JOB, URGENT (keywords for WhatsApp) |

What we **send** stays English too: dropdown values, form field names, WhatsApp briefs to the team and anything going to the Sheet or Supabase. Only the label the visitor reads is Bangla. (Exception: a WhatsApp message a parent or tutor reads, like the student's "send this to a parent" message, follows the page language.)

## Write in Bangla script (loanwords people say every day)

| English | Bangla | Note |
|---|---|---|
| tutor | টিউটর | Not গৃহশিক্ষক |
| tuition | টিউশন | "টিউশন পোস্ট", "হোম টিউশন" |
| post (noun / verb) | পোস্ট / পোস্ট করুন | |
| class (in a sentence) | ক্লাস | "প্রথম ক্লাসের আগে" |
| account | অ্যাকাউন্ট | |
| log in / log out | লগইন / লগআউট | "লগইন করুন" |
| fee | ফি | "আমাদের ফি" |
| budget | বাজেট | |
| online | অনলাইন | |
| home tuition | হোম টিউশন | |
| ID (student or university ID) | স্টুডেন্ট আইডি / ইউনিভার্সিটি আইডি | |
| shortlist | শর্টলিস্ট | |
| CV | সিভি | |
| reel / video / design | রিল / ভিডিও / ডিজাইন | |
| media (tuition media) | মিডিয়া | "টিউশন মিডিয়া" |
| medium / curriculum (Bangla medium, which medium?) | মিডিয়াম | Not মাধ্যম, which sounds unnatural (owner, 2026-12-06). "কোন মিডিয়াম?" |
| link | লিংক | |
| Bangla medium | বাংলা মিডিয়াম | Label in the dropdown; the value sent stays "Bangla medium" |
| Madrasah | মাদ্রাসা | Same: label Bangla, value English |
| free | ফ্রি | One word everywhere. Not বিনামূল্যে, except in policies |

## Write in Bangla (proper Bangla words)

| English | Bangla | Note |
|---|---|---|
| parent / guardian | অভিভাবক | The word tuition ads use. "মা-বাবা" only in warm, informal lines |
| child | সন্তান | |
| student | শিক্ষার্থী | Not ছাত্র/ছাত্রী (gendered) |
| teacher | শিক্ষক | For school teachers (Headhunting). Our tutors are টিউটর |
| subject | বিষয় | |
| area | এলাকা | |
| days per week | সপ্তাহে কত দিন | Label. Value shows as "সপ্তাহে 3 দিন" |
| tutor's pay / salary | বেতন | Not সম্মানী |
| request | অনুরোধ | "আপনার অনুরোধ" |
| safety | নিরাপত্তা | |
| business | ব্যবসা | "ব্যবসার জন্য" |
| organisation | প্রতিষ্ঠান | |
| reference (job) | রেফারেন্স | Loanword is clearer here |
| check / checked | যাচাই / যাচাই করা | "আইডি যাচাই করা" |
| privacy | গোপনীয়তা | |
| terms | শর্তাবলি | |
| complaint | অভিযোগ | |
| help | সাহায্য | |
| phone number | ফোন নম্বর | |
| name | নাম | |
| start date | কবে থেকে শুরু | |
| anything else | আর কিছু | |
| female / male tutor | মহিলা টিউটর / পুরুষ টিউটর | "যেকোনো" for any |

## Buttons, menu and labels (fixed wording)

| English | Bangla |
|---|---|
| I need a tutor | আমার টিউটর দরকার |
| I want to teach | আমি পড়াতে চাই |
| Find a tutor for your child. | আপনার সন্তানের জন্য টিউটর খুঁজুন। |
| Post a tuition | টিউশন পোস্ট করুন |
| Post it | পোস্ট করুন |
| Next: your name and number | এরপর: আপনার নাম ও নম্বর |
| I'm interested | আমি আগ্রহী |
| Send | পাঠান |
| Log in | লগইন |
| Menu / Close | মেনু / বন্ধ |
| How it works | কীভাবে কাজ করে |
| Posts | টিউশন পোস্ট |
| Match | Match |
| Safety | নিরাপত্তা |
| For businesses | ব্যবসার জন্য |
| About | আমাদের সম্পর্কে |
| Contact / Follow (footer) | যোগাযোগ / ফলো করুন |
| Search | খুঁজুন |
| Filters | ফিল্টার |
| Load more tuitions | আরও টিউশন দেখুন |
| Share link | লিংক শেয়ার করুন |
| Start over | নতুন করে শুরু করুন |
| We kept what you typed last time. | আগেরবার যা লিখেছিলেন তা রেখে দিয়েছি। |
| Your request is in. | আপনার অনুরোধ পেয়েছি। |
| Send a correction on WhatsApp | WhatsApp-এ সংশোধন পাঠান |
| English (the language button) | English |
| বাংলা (the language button, on the English site) | বাংলা |

## Board card wording

| English | Bangla | Note |
|---|---|---|
| Available | খালি আছে | Status pill |
| Matched | ম্যাচ হয়েছে | Status pill (owner, 2026-12-06) |
| Unavailable | বন্ধ | Status pill |
| 3 interested | 3 জন আগ্রহী | |
| Be the first | প্রথম আগ্রহী হোন | |
| 3 days | সপ্তাহে 3 দিন | Card line |
| Home | হোম টিউশন | Card line |
| Tk 5,000/mo | ৳5,000/মাস | |
| Posted 2 days ago | 2 দিন আগে পোস্ট | |
| Tutors pay nothing | টিউটরদের কোনো ফি নেই | Card footer |

## Words to avoid

| Avoid | Use instead | Why |
|---|---|---|
| গৃহশিক্ষক | টিউটর | Nobody says it |
| মাধ্যম (for medium / curriculum) | মিডিয়াম | Unnatural; parents say মিডিয়াম |
| পরিষেবা | সেবা | Too formal |
| বিনামূল্যে (outside policies) | ফ্রি | One word everywhere |
| ছাত্র / ছাত্রী | শিক্ষার্থী | Not gendered |
| সম্মানী | বেতন | Tuition ads say বেতন |
| find করুন, submit করুন, apply করুন | খুঁজুন, পাঠান, আবেদন করুন | No Banglish verbs |
| তুমি | আপনি | Always polite |

## What is never translated

- What people type: post subjects, areas, names, notes. Shown exactly as typed.
- The admin pages (always English).
- Values sent to the Sheet, Supabase or the team's WhatsApp (see "Keep in English").

## Owner's answers (2026-12-06)

1. **Digits:** English digits (0–9).
2. **"Matched" pill:** ম্যাচ হয়েছে.
3. **Class dropdown:** "Class 9" stays in English.
4. **Policies:** stay English until the lawyer has reviewed them.
5. **Reviewer:** no separate review step planned.

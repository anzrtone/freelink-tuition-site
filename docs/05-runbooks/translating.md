Status: Built (every public page; policies wait for the lawyer) · 2026-12-06 · Related: [ADR-0015 Bangla first](../03-decisions/ADR-0015-bangla-first.md), [glossary](../02-features/bangla/GLOSSARY.md)

# Translating: adding or changing Bangla text

## Where the words live
- `assets/i18n/bn/common.json`: header, footer, menu and anything used on several pages.
- One file per page, named from its path with `/` → `-`: `home.json`, `about.json`, `about-how-we-earn.json`, `join-tutor.json`, `posts.json`, `account.json`… The 404 page is `404.json`.
- A page's file wins over `common.json` when both have the same English line.

## The key is the English, exactly as the page shows it
- Inline tags keep their name but lose attributes: `Read our <a>privacy notice</a>.` The Bangla must keep the same tags in the same order so links and styles survive.
- Icons, inputs and buttons inside a line become `{0}`, `{1}`: `"{0} Continue with Google": "{0} Google দিয়ে চালিয়ে যান"`.
- Text built by scripts with names or numbers uses wildcards `{a}`, `{b}`: `"{a} interested": "{a} জন আগ্রহী"`. A more specific pattern must come **before** a general one in the file (`"Posted {a}h ago"` before `"{a}h ago"`).
- Use English digits (0–9).

## Finding what's missing
1. Run the site locally and open a page (Bangla is the default; `?lang=en` switches back).
2. In the browser console: `__i18nReport()`. It returns every English line on the page with no Bangla yet. Copy it into the page's JSON and fill in the values.
3. Names, emails, post subjects and areas should not show up there. If they do, wrap them in `class="notranslate"` (see below) rather than adding them to a dictionary.

## Text that scripts build around what people typed
Dictionaries can't handle a line that mixes our words with typed text ("Mirpur 10 · 3 days · Home"). Those scripts write their own Bangla and put the typed parts in `class="notranslate"`:
- `assets/js/board/card.js`: the post card (status pills, days, pay, "interested", time ago, the detail labels).
- `assets/js/lib/request-done.js`: the "what happens now" screen after a parent posts.
- `assets/js/lib/safety.js`: the safety checklist (`SAFETY_BN`, kept in step with `SAFETY`).
- `assets/js/lib/registration-form.js`: "Please fill in", phone and send errors, the account line.
- `assets/js/pages/posts.js`: the count line, the "I'm interested" dialog's summary and result, share text, toasts.
- `assets/js/pages/account.js`: status pills, role labels, request lines ("sent 6h ago", "2 tutors interested"), the student and business cards.

Each reads `document.documentElement.dataset.lang === 'bn'` and picks with `L(english, bangla)`. WhatsApp texts that go **to the team** stay English. Text already in Bangla is skipped by the translator, so it is never reported as missing.

## Style
Follow [docs/02-features/bangla/GLOSSARY.md](../02-features/bangla/GLOSSARY.md): everyday Bangla, English only where parents already use it, always আপনি, and the fixed wording for buttons, menu and cards. Add a new word there before using it.

## Business figures
Prices and times on Studio and Headhunting come from `assets/js/business-facts.js`. Their Bangla is in `common.json` (e.g. `"[7] days": "[7] দিন"`), and the sentences around them use `{a}`: `"Finished files on WhatsApp within <span>{a}</span> of the shoot."`. **When you change a figure, add its Bangla to `common.json`** or that one figure shows in English.

## Pages without their own address
`404.html` is served at any missing path, so it names its dictionary with `<meta name="i18n-page" content="404">`. Any page can do the same.

## A gotcha
An element with no loose text of its own (only tags inside), or one holding a `.notranslate` part, is translated piece by piece, not as one line. The footer's `<p><b>FreeLink Tuition</b><span>Tutors keep…</span></p>` needs two keys, `FreeLink Tuition` and `Tutors keep their whole salary.`, not one.

## Don'ts
- Don't translate form `value`s or `data-q` labels: the team and the database read English.
- Don't add Bangla to policy pages until the lawyer has reviewed the English.

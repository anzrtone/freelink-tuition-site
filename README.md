# FreeLink Tuition site

A plain static site: HTML, CSS and ES modules. **No build step.** Deploy by uploading the files, exactly as before.

## Folder map

```
index.html                    Home: hero, how it works, why FreeLink, posts teaser, join call to action
posts/index.html              The board (reads posts_public; mock data in mock mode), filters, "I'm interested"
join/guardian/index.html      Guardian registration form
join/tutor/index.html         Tutor registration form
match/index.html              FreeLink Match landing page (placeholder, no payment code)
admin/post/index.html         "Post once" generator: Instagram card + captions. Team only, noindex, not in nav
admin/inbox/index.html        Interest inbox. Team only, noindex, not in nav. Mock data only for now
404.html                      Not-found page

assets/css/tokens.css         Fonts (@font-face), colours, spacing
assets/css/base.css           Reset, layout helpers, ruled-paper texture
assets/css/components.css     Nav, buttons, cards, forms, dialog, toast, footer
assets/css/pages/*.css        One file per page
assets/js/config.js           ALL backend settings (Supabase URL + public key, Apps Script URL, table names, WhatsApp number)
assets/js/mode.js             Mock vs live switch
assets/js/lib/supabase.js     Live Supabase calls (lazy ES-module import, live mode only)
assets/js/lib/apps-script.js  POST to the Google Apps Script (logs instead in mock mode)
assets/js/lib/mock-store.js   localStorage-backed mock data, seeded from assets/data/mock-posts.json
assets/js/lib/posts.js        Turns live rows or mock rows into what the board renders
assets/js/lib/interests.js    "I'm interested" submit (insert + form=interest)
assets/js/lib/registration-form.js  Guardian/tutor form submit with success and WhatsApp-fallback error
assets/js/lib/format.js, toast.js, reveal.js   Small helpers
assets/js/components/site-header.js, site-footer.js   Custom elements: the nav and footer live here once
assets/js/pages/*.js          One entry module per page
assets/js/board/filters.js    URL-driven filters
assets/js/board/card-canvas.js  1080x1350 Instagram card
assets/js/board/captions.js   Instagram and Facebook captions
assets/fonts/                 Self-hosted .woff2 fonts (see assets/fonts/README.txt)
assets/img/freelink-logo.png  Logo
assets/data/mock-posts.json   Mock listings FL-0141 to FL-0150 and their interests
```

Pages use root-absolute paths (`/posts/`, `/assets/...`), so the site must be served from the **root of a domain** (as freelinktuition.com is). Clean URLs work because each page is `folder/index.html`.

## Run it locally

```bash
npm run dev
```

Open <http://localhost:8000/> (if 8000 is busy it picks 8001, 8002, …; or `npm run dev -- --port 3000`). Needs Node 18+ and **nothing to install**: there are no dependencies, `npm` just runs `scripts/dev-server.mjs`. It serves `folder/index.html` for clean URLs, shows `404.html` for unknown paths, and turns caching off so edits show on reload.

No Node? `python -m http.server 8000` works too (`python3` on macOS/Linux). Opening the files with `file://` does not work.

`package.json` and `scripts/` are only for local development. You don't need to upload them (they are harmless if you do).

## Mock mode vs live mode

| | Mock mode | Live mode |
|---|---|---|
| On when | host is `localhost` / `127.0.0.1`, **or** the URL has `?mock=1` | everything else (the real domain) |
| Board data | `assets/data/mock-posts.json` (kept in this browser's localStorage) | `posts_public` view in Supabase |
| "I'm interested" | logged to the console, saved only in the mock store | `post_interests` insert + Apps Script `form=interest` |
| Registration forms | payload logged to the console, nothing sent | POSTed to the Apps Script |
| Inbox | reads the mock store | shows a notice, makes no request |
| Marker | dark "Mock mode" bar at the top with a **Reset mock data** button | none |

`?mock=1` is kept on internal links, so the mode survives page changes. Nothing in mock mode contacts Supabase or Google, and supabase-js is not even downloaded.

`mock-posts.json` uses the real `posts_public` / `post_interests` column names, plus extra optional fields the live view may not have (`code`, `area`, `days_per_week`, `fee_tk`, `tutor_gender`, `mode`, `matched_with`). The board hides any filter whose field is missing from the data, so it works with the live view as it is today.

## Where config lives

Only `assets/js/config.js`. Change the Supabase URL/key or the Apps Script URL there, nowhere else. The Supabase `anon` key is public by design; protection comes from Row Level Security in Supabase.

## Open TODOs

- **Auth for `/admin/*`** (Supabase Auth + row-level security) before `/admin/post/` ever publishes to Supabase or `/admin/inbox/` reads `post_interests`. Both are currently client-side or mock-only.
- **NID/passport and exact address** are still collected in the public guardian and tutor forms. Move them out once the owner agrees (TODO comments in `join/*/index.html`).
- **FreeLink Match** has no payment code; the call to action is a WhatsApp "MATCH" message.
- **Apps Script response:** the forms now show "Thanks!" only after the request is sent, but `no-cors` cannot read the script's reply (see `assets/js/lib/apps-script.js`). Make the script return CORS headers + JSON to also catch script-side errors.
- Confirm the live `posts_public` columns (the board expects the ones in `assets/data/mock-posts.json` without the "extra" fields).

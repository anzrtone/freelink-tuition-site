// ONE place for every backend setting. Nothing else in the site hardcodes these.
// Values are copied unchanged from the previous single-file index.html.
//
// The Supabase anon key is a *public* key by design: it ships to every browser.
// What protects the data is Row Level Security on the Supabase side, not this file.

export const SUPABASE_URL = 'https://aqxxhskxspopyoqudniw.supabase.co';
export const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFxeHhoc2t4c3BvcHlvcXVkbml3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ3NDUzNDksImV4cCI6MjEwMDMyMTM0OX0.FpdLE95boHpS4ujGAVkm8d-mWb-gYuJCV_j2EC63iw4';

// Google Apps Script web app that receives the guardian / tutor / interest submissions.
export const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbxQMyeqhErZ4hwABj4x_aTUUJq0LSzQXeHpv9CtuSLw1DTo609WglekyIo3VnLOdgHgyQ/exec';

// supabase-js is loaded on demand, and only in live mode (never in mock mode).
// Pinned to an exact version (was the floating @2, which resolved to 2.120.0 on 2026-12-02) so a
// new release can't change the live site without us knowing. Upgrade deliberately: change the
// version here, test in live-like mode, upload. Planned next step: self-host this file (threat T12).
export const SUPABASE_JS_URL = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/+esm';

// Table / view names (unchanged)
export const POSTS_VIEW = 'posts_public';
export const INTERESTS_TABLE = 'post_interests';
// The board fetches newest first, this many at a time ("Load more" fetches the next batch).
export const POSTS_PAGE_SIZE = 30;

// Contact (used for WhatsApp fallbacks and the FreeLink Match call to action)
export const WHATSAPP_LOCAL = '01963774455';
export const WHATSAPP_INTL = '8801963774455';

// Accounts (login, onboarding, /account/, /admin/). Mock mode always has them, using fake logins and
// mock data. Live stays OFF until supabase/migrations are applied and tested (supabase/README.md);
// while it is off, live visitors see no Log in link and the account pages say "coming soon".
export const ACCOUNTS_LIVE = false;
// Version of the terms people accept during onboarding (stored on profiles.terms_version).
export const TERMS_VERSION = '2026-12-03';

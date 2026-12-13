// ONE place for every backend setting. Nothing else in the site hardcodes these.
// Values are copied unchanged from the previous single-file index.html.
//
// The Supabase anon key is a *public* key by design: it ships to every browser.
// What protects the data is Row Level Security on the Supabase side, not this file.

// Staging (owner 2026-12-09): the Vercel site (*.vercel.app) can use a separate copy of the
// database, built with docs/04-database/live-snapshot/staging-setup.sql, so work can be tried
// without touching live. Fill in the staging project's address and its PUBLIC anon key
// (Project Settings → API). Left empty, Vercel uses the live project as before.
// On staging the Google Sheet / Apps Script is never sent anything (lib/apps-script.js).
const STAGING = {   // project freelink-staging (gmjwarqxxqmubxgfozhj), Singapore, created 2026-12-09
  url: 'https://gmjwarqxxqmubxgfozhj.supabase.co',
  anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdtandhcnF4eHFtdWJ4Z2ZvemhqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY3OTA4NjYsImV4cCI6MjExMjM2Njg2Nn0.Jkyv7Q8_xCKjZoOIt6xtrum2NFY6bwMvQI1KVHEYV80',
};
export const IS_STAGING = !!STAGING.url && typeof location !== 'undefined' && location.hostname.endsWith('.vercel.app');

const LIVE_URL = 'https://aqxxhskxspopyoqudniw.supabase.co';
const LIVE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFxeHhoc2t4c3BvcHlvcXVkbml3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ3NDUzNDksImV4cCI6MjEwMDMyMTM0OX0.FpdLE95boHpS4ujGAVkm8d-mWb-gYuJCV_j2EC63iw4';

export const SUPABASE_URL = IS_STAGING ? STAGING.url : LIVE_URL;
export const SUPABASE_ANON_KEY = IS_STAGING ? STAGING.anonKey : LIVE_ANON_KEY;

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
// mock data. Live ON since 2026-12-08 (migrations 0050–0500 applied, first admin granted; owner).
// Logins need the Supabase sign-in settings in docs/05-runbooks/accounts-go-live.md (part A).
// Set to false to hide Log in and show "coming soon" on the account pages again.
export const ACCOUNTS_LIVE = true;

// "Continue with Google" on the login page. Turn on only after Google is enabled in the
// Supabase project the site uses (Authentication → Sign In / Providers → Google, with a Google
// Cloud OAuth client); otherwise the button leads to a raw "provider is not enabled" error.
// Mock mode (localhost, ?mock=1) always shows it.
export const GOOGLE_LOGIN = false;
// Version of the terms people accept during onboarding (stored on profiles.terms_version).
export const TERMS_VERSION = '2026-12-03';

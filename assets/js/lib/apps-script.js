// Posts form-style fields to the Google Apps Script web app.
// Same URL, same field names and same URL-encoded body the old <form method="POST"> sent.
//
// The old code posted into a hidden iframe, which made the response unreadable, so the
// "Thanks!" message appeared after a fixed 700ms no matter what. fetch() with mode
// 'no-cors' still can't read the script's reply (Apps Script sends no CORS headers we can
// rely on), but it does reject on a network failure or a timeout, so the site now only says
// thanks after the request actually left the browser, and shows an error otherwise.
// TODO(owner): if the script is changed to answer with CORS headers and JSON, switch to
// mode 'cors' and check response.ok to also catch script-side errors.
import { APPS_SCRIPT_URL, IS_STAGING } from '../config.js';
import { isMock } from '../mode.js';

const TIMEOUT_MS = 15000;

/** @param {URLSearchParams|[string,string][]|Record<string,string>} fields */
export async function sendToAppsScript(fields) {
  const body = fields instanceof URLSearchParams ? fields : new URLSearchParams(fields);

  if (isMock || IS_STAGING) {   // staging must never write to the real Sheet
    console.info(IS_STAGING ? '[staging] Apps Script POST NOT sent' : '[mock] Apps Script POST NOT sent', {
      url: APPS_SCRIPT_URL,
      encoding: 'application/x-www-form-urlencoded',
      fields: Array.from(body.entries()),
    });
    return { ok: true, mock: true };
  }

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    await fetch(APPS_SCRIPT_URL, { method: 'POST', body, mode: 'no-cors', signal: ctrl.signal });
    return { ok: true };
  } finally {
    clearTimeout(timer);
  }
}

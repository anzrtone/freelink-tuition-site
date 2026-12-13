// Messenger and Instagram are FreeLink's front door (owner 2026-12-13, ADR-0016; no WhatsApp for now).
// Neither m.me nor ig.me can reliably carry a ready-made message, so "Send" buttons copy the message
// first, open the app in a new tab, and say "paste it and press Send".
import { MESSENGER_URL, INSTAGRAM_DM_URL } from '../config.js';
import { isMock } from '../mode.js';

const BN = () => document.documentElement.getAttribute('data-lang') === 'bn';
export const APPS = {
  messenger: { url: MESSENGER_URL, name: 'Messenger', icon: 'msg' },
  instagram: { url: INSTAGRAM_DM_URL, name: 'Instagram', icon: 'ig' },
};

export async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(text); return true; }
  } catch (e) { /* fall through */ }
  const ta = document.createElement('textarea');
  ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;opacity:0;top:0';
  document.body.appendChild(ta); ta.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
  ta.remove();
  return ok;
}

/** Copy the message, open Messenger or Instagram, and write what to do next into `status`. */
export async function copyAndOpen(text, app, status) {
  const a = APPS[app] || APPS.messenger;
  const copied = text ? await copyText(text) : false;
  if (!isMock) window.open(a.url, '_blank', 'noopener');
  else console.info('[mock] would open', a.url, '\n' + text);
  if (!status) return copied;
  status.hidden = false;
  status.replaceChildren();
  const p = document.createElement('p');
  p.textContent = isMock
    ? `Mock mode: ${a.name} was not opened${text ? '. The message it would carry:' : '.'}`
    : text && copied
    ? (BN() ? `মেসেজটি কপি হয়েছে। ${a.name}-এ পেস্ট করে Send চাপুন।` : `Your message is copied. Paste it in ${a.name} and press Send.`)
    : text
      ? (BN() ? `${a.name} খুলেছে। নিচের মেসেজটি কপি করে পাঠান:` : `${a.name} is open. Copy this message and send it:`)
      : (BN() ? `${a.name} খুলেছে।` : `${a.name} is open.`);
  status.append(p);
  if (text && (!copied || isMock)) {
    const pre = document.createElement('pre');
    pre.textContent = text;
    status.append(pre);
  }
  return copied;
}

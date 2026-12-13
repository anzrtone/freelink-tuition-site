// Which side of FreeLink someone is on, so they land on their own page (owner 2026-12-05):
//   parents and students -> "/" (find a tutor), tutors -> "/posts/" (the board), businesses -> "/business/".
// Accounts: the role on the profile decides. Guests: the last "I need a tutor / I want to teach" tap
// (or the last join form they sent) is remembered in this browser. No screen is put in front of guests.
const KEY = 'freelink-side';
export const SIDE_HOME = { parent: '/', tutor: '/posts/', business: '/business/' };

export function sideOf(s) {
  const a = s?.profile?.primary_audience;
  if (a === 'tutor') return 'tutor';
  if (a === 'business') return 'business';
  if (a === 'guardian' || a === 'student') return 'parent';
  return null;
}

export function rememberedSide() {
  try { const v = localStorage.getItem(KEY); return SIDE_HOME[v] ? v : null; } catch (e) { return null; }
}
export function rememberSide(side) {
  try { if (SIDE_HOME[side]) localStorage.setItem(KEY, side); } catch (e) { /* storage off */ }
}

/** The page this person should land on: their account's side, else what this browser remembers, else home. */
export const homeFor = (s) => SIDE_HOME[sideOf(s) || rememberedSide()] || '/';

/** True when this visit came from outside the site (typed, bookmarked, a WhatsApp link), not a click here. */
export function arrivedFromOutside() {
  try { return !document.referrer || new URL(document.referrer).origin !== location.origin; } catch (e) { return true; }
}

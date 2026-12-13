// Prices, times and promises shown on /studio/ and /headhunting/ (business walk-through, owner 2026-12-05).
// Change a figure here and every place it appears on both pages follows (services.js fills each
// <span data-fact="key">). The HTML holds the same text as a fallback, so keep the two in step when
// you change one; services.js warns in the console if they differ.
//
// TODO(owner): anything still in [square brackets] is a placeholder, not a real figure. In mock mode
// (?mock=1 or localhost) placeholders are highlighted in yellow so they are easy to find.
export const FACTS = {
  // ---- Studio ----
  studioReelPrice: 'Tk [X,XXX]',               // typical price of one finished reel
  studioStarter: '[4] reels for Tk [XX,XXX]',  // a typical first project
  studioIdeasTime: '[2] days',                 // from the brief to first ideas and scripts
  studioDelivery: '[7] days',                  // from shoot day to finished reels
  studioRevisions: '[2] rounds',               // rounds of changes included
  studioQuoteTime: '24 hours',                 // how fast we send a quote

  // ---- Headhunting ----
  hhFee: '[one month’s salary] of the person hired',  // the success fee, paid only when the hire starts
  hhShortlistTime: '[2–3] weeks',                     // from the brief to the shortlist
  hhReplacement: '[60] days',                         // free new search if the hire leaves within this
  hhReferences: '[two] references',                   // reference checks per candidate
  hhCallback: 'one working day',                      // call back after a brief
};

export const isPlaceholder = (v) => /\[[^\]]*\]/.test(v);

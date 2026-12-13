// Free safety checklist for parents meeting a tutor (guardian walk-through #3, owner 2026-12-05).
// One source for the /safety/ page, the "what happens now" screen and the account page.
// Keep it in line with policies/safeguarding (what we check, under-12 adult rule, URGENT reports).
import { WHATSAPP_INTL, WHATSAPP_LOCAL } from '../config.js';

export const SAFETY = [
  {
    h: 'Before the first class',
    items: [
      ['Phone first.', 'Ask which university and department they’re in, which classes they’ve taught, and roughly where they live. Someone genuine answers easily.'],
      ['See their student or university ID', 'when you meet, and check the name and photo match.'],
      ['Meet before the first class,', 'at home with a parent there, or do a trial class while an adult is in the house.'],
      ['Agree the fee, days, time and start date in writing.', 'A WhatsApp message is enough.'],
    ],
  },
  {
    h: 'Once classes start',
    items: [
      ['Keep an adult at home', 'during classes for children under 12.'],
      ['Pay at the end of each month', 'for classes already taken. Don’t pay months in advance.'],
      ['Posting on the board is free.', 'If anyone asks you for a fee in FreeLink’s name, tell us.'],
      ['Ask your child how classes are going,', 'and take what they say seriously.'],
    ],
  },
  {
    h: 'If something feels wrong',
    items: [
      ['Stop the classes.', 'You don’t owe anyone an explanation.'],
      ['WhatsApp us, starting with URGENT.', 'We take the tutor off the board straight away while we look into it.'],
      ['If a child is in danger, call 999 first.', 'Child Helpline: 1098.'],
    ],
  },
];

// Same checklist in Bangla (GLOSSARY.md). Keep the two in step.
export const SAFETY_BN = [
  {
    h: 'প্রথম ক্লাসের আগে',
    items: [
      ['আগে ফোনে কথা বলুন।', 'জিজ্ঞেস করুন কোন ইউনিভার্সিটি ও কোন বিভাগে পড়েন, আগে কোন ক্লাস পড়িয়েছেন, আর মোটামুটি কোথায় থাকেন। সত্যিকারের টিউটর সহজেই উত্তর দেবেন।'],
      ['দেখা হলে স্টুডেন্ট বা ইউনিভার্সিটি আইডি দেখুন,', 'নাম আর ছবি মিলিয়ে নিন।'],
      ['প্রথম ক্লাসের আগে দেখা করুন,', 'বাসায় অভিভাবক থাকা অবস্থায়। অথবা বাসায় কোনো বড় মানুষ থাকার সময় একটি ট্রায়াল ক্লাস নিন।'],
      ['বেতন, দিন, সময় আর শুরুর তারিখ লিখিতভাবে ঠিক করুন।', 'একটি WhatsApp মেসেজই যথেষ্ট।'],
    ],
  },
  {
    h: 'ক্লাস শুরু হওয়ার পর',
    items: [
      ['সন্তানের বয়স 12-এর কম হলে', 'ক্লাসের সময় বাসায় একজন বড় মানুষ রাখুন।'],
      ['প্রতি মাসের শেষে বেতন দিন,', 'যে ক্লাসগুলো হয়ে গেছে সেগুলোর জন্য। কয়েক মাসের বেতন আগে দেবেন না।'],
      ['বোর্ডে পোস্ট করা ফ্রি।', 'কেউ FreeLink-এর নামে আপনার কাছে ফি চাইলে আমাদের জানান।'],
      ['সন্তানকে জিজ্ঞেস করুন ক্লাস কেমন চলছে,', 'আর সে যা বলে তা গুরুত্ব দিয়ে শুনুন।'],
    ],
  },
  {
    h: 'কিছু ঠিক না লাগলে',
    items: [
      ['ক্লাস বন্ধ করে দিন।', 'কাউকে কোনো ব্যাখ্যা দিতে হবে না।'],
      ['আমাদের WhatsApp করুন, শুরুতে লিখুন URGENT।', 'আমরা খোঁজ নেওয়ার সময় টিউটরকে সঙ্গে সঙ্গে বোর্ড থেকে সরিয়ে দিই।'],
      ['কোনো শিশু বিপদে থাকলে আগে 999-এ কল করুন।', 'চাইল্ড হেল্পলাইন: 1098।'],
    ],
  },
];
const BN = document.documentElement.getAttribute('data-lang') === 'bn';

const li = ([b, rest]) => `<li><span data-i="check"></span><span><b>${b}</b> ${rest}</span></li>`;

/** Full checklist, or { short: true } for the first group only with a link to the rest. */
export function safetyHtml({ short = false } = {}) {
  const all = BN ? SAFETY_BN : SAFETY;
  const groups = short ? all.slice(0, 1) : all;
  return `<div class="safety">
    ${groups.map((g) => `<div class="safety-g"><h3>${g.h}</h3><ul>${g.items.map(li).join('')}</ul></div>`).join('')}
    ${short
      ? (BN ? '<p class="safety-more"><a href="/safety/">পুরো চেকলিস্ট</a>: ক্লাস শুরু হওয়ার পর কী করবেন, আর কিছু ঠিক না লাগলে কী করবেন।</p>'
        : '<p class="safety-more"><a href="/safety/">The full checklist</a>: once classes start, and what to do if something feels wrong.</p>')
      : `<p class="safety-more"><span data-i="wa"></span><span>${BN ? 'কোনো দুশ্চিন্তা?' : 'Worried about anything?'} <a href="https://wa.me/${WHATSAPP_INTL}?text=${encodeURIComponent('URGENT: ')}" target="_blank" rel="noopener">WhatsApp ${WHATSAPP_LOCAL}</a>${BN ? '। একজন মানুষ উত্তর দেন, সাধারণত সেদিনই।' : '. A person replies, usually the same day.'}</span></p>`}
  </div>`;
}
